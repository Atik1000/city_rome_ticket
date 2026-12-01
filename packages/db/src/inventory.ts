// Time-slot ticket inventory: carts hold seats for CART_HOLD_MINUTES, bookings
// keep them. Everything that takes or returns seats goes through here so the
// numbers the admin sees on a time slot are always "still sellable".
import { prisma, type Prisma } from "./index";

export const CART_HOLD_MINUTES = 30;
export const CART_HOLD_MS = CART_HOLD_MINUTES * 60 * 1000;
/** Most tickets one selection may hold in any single category. */
export const MAX_TICKETS_PER_CATEGORY = 5;

type Tx = Prisma.TransactionClient;

export interface SeatCounts {
  numAdults: number;
  numChildren: number;
  numInfants: number;
  numYouth: number;
  numStudentEu: number;
}

export const holdExpiry = (from = new Date()) => new Date(from.getTime() + CART_HOLD_MS);

const delta = (c: SeatCounts, sign: 1 | -1) => ({
  availableAdults: { increment: sign * c.numAdults },
  availableChildren: { increment: sign * c.numChildren },
  availableInfants: { increment: sign * c.numInfants },
  availableYouth: { increment: sign * c.numYouth },
  availableStudentEu: { increment: sign * c.numStudentEu },
});

/**
 * Take seats out of a slot. Only succeeds while every category still covers
 * the request, so two buyers can never oversell the last tickets.
 */
export async function takeSeats(tx: Tx, timeSlotId: number, c: SeatCounts): Promise<boolean> {
  const res = await tx.timeSlot.updateMany({
    where: {
      id: timeSlotId,
      availableAdults: { gte: c.numAdults },
      availableChildren: { gte: c.numChildren },
      availableInfants: { gte: c.numInfants },
      availableYouth: { gte: c.numYouth },
      availableStudentEu: { gte: c.numStudentEu },
    },
    data: delta(c, -1),
  });
  return res.count > 0;
}

export async function returnSeats(tx: Tx, timeSlotId: number, c: SeatCounts) {
  await tx.timeSlot.updateMany({ where: { id: timeSlotId }, data: delta(c, 1) });
}

/** Delete cart items and give back the seats the ones that held seats took. */
export async function releaseCartItems(tx: Tx, ids: number[]) {
  if (ids.length === 0) return 0;
  const items = await tx.cartItem.findMany({ where: { id: { in: ids } } });
  let released = 0;
  for (const item of items) {
    // Delete first and only return seats if this call actually removed the row,
    // so a sweeper and a user racing on the same item can't refund it twice.
    const gone = await tx.cartItem.deleteMany({ where: { id: item.id } });
    if (gone.count === 0) continue;
    released++;
    if (item.seatsHeld) await returnSeats(tx, item.timeSlotId, item);
    cancelCartExpiry(item.id);
  }
  return released;
}

const expiredWhere = (now: Date): Prisma.CartItemWhereInput => ({
  OR: [
    { expiresAt: { lte: now } },
    // Rows from before holds existed have no expiry; age them out the same way.
    { expiresAt: null, createdAt: { lte: new Date(now.getTime() - CART_HOLD_MS) } },
  ],
});

/** Reset every cart item whose 30 minutes are up. Safe to call from anywhere, any time. */
export async function sweepExpiredCartItems(now = new Date()): Promise<number> {
  const expired = await prisma.cartItem.findMany({
    where: expiredWhere(now),
    select: { id: true },
  });
  if (expired.length === 0) return 0;
  return prisma.$transaction((tx) => releaseCartItems(tx, expired.map((e) => e.id)));
}

// ---- background timers ---------------------------------------------------

const g = globalThis as unknown as {
  __cartTimers?: Map<number, ReturnType<typeof setTimeout>>;
  __cartSweeper?: ReturnType<typeof setInterval>;
};
const timers = (g.__cartTimers ??= new Map());

/** Arm the per-item reset that fires when this cart item's hold runs out. */
export function scheduleCartExpiry(id: number, expiresAt: Date) {
  clearTimeout(timers.get(id));
  const wait = Math.max(0, expiresAt.getTime() - Date.now()) + 1000;
  const t = setTimeout(() => {
    timers.delete(id);
    sweepExpiredCartItems().catch((e) => console.error("[cart-expiry]", e));
  }, wait);
  t.unref?.();
  timers.set(id, t);
}

export function cancelCartExpiry(id: number) {
  clearTimeout(timers.get(id));
  timers.delete(id);
}

/**
 * Process-wide safety net: sweeps every minute so holds still lapse after a
 * restart wiped the in-memory per-item timers. Started by refreshCartHolds().
 */
export function startCartSweeper(intervalMs = 60_000) {
  if (g.__cartSweeper) return;
  const run = () => sweepExpiredCartItems().catch((e) => console.error("[cart-sweeper]", e));
  g.__cartSweeper = setInterval(run, intervalMs);
  g.__cartSweeper.unref?.();
}

/**
 * Call before reading or changing inventory: starts the once-a-minute
 * background sweeper in this server process (if not running yet) and resets
 * any cart items whose 30 minutes are already up, so the numbers are current.
 */
export async function refreshCartHolds() {
  startCartSweeper();
  await sweepExpiredCartItems();
}
