import { NextResponse } from "next/server";
import { prisma, type Prisma } from "@iconic/db";
import { serializeBooking, serializeStatusLog } from "@iconic/db/serialize";
import { logStatusChange, statusLogsFor, actorName } from "@iconic/db/status-log";
import { guard,
  badRequest,
  notFound,
  bookingInclude,
  itemPrice,
} from "../../../_lib/helpers";
import { takeSeats } from "@iconic/db/inventory";

type Ctx = { params: Promise<{ id: string }> };
type Tx = Prisma.TransactionClient;

const slotAdjust = (
  counts: {
    numAdults: number;
    numChildren: number;
    numInfants: number;
    numYouth: number;
    numStudentEu: number;
  },
  direction: 1 | -1
) => ({
  availableAdults: { increment: direction * counts.numAdults },
  availableChildren: { increment: direction * counts.numChildren },
  availableInfants: { increment: direction * counts.numInfants },
  availableYouth: { increment: direction * counts.numYouth },
  availableStudentEu: { increment: direction * counts.numStudentEu },
});

async function adjustAllSlots(tx: Tx, bookingId: number, direction: 1 | -1) {
  // Items the customer already cancelled gave their seats back at that point.
  const items = await tx.bookingItem.findMany({
    where: { bookingId, status: { not: "cancelled" } },
  });
  for (const item of items) {
    await tx.timeSlot.update({
      where: { id: item.timeSlotId },
      data: slotAdjust(item, direction),
    });
  }
}

export async function GET(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "bookings");
  if (!user) return deny;

  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: Number(id) },
    include: bookingInclude,
  });
  if (!booking) return notFound();
  const logs = await statusLogsFor("booking", booking.id);
  return NextResponse.json({
    ...serializeBooking(booking),
    status_logs: logs.map(serializeStatusLog),
  });
}

interface ItemPatch {
  id?: number;
  time_slot?: number | { id?: number };
  num_adults?: number;
  num_children?: number;
  num_infants?: number;
  num_youth?: number;
  num_student_eu?: number;
}

const BOOKING_STATUSES = ["processing", "confirmed", "completed", "cancelled"] as const;
const isActiveItem = (i: { status: string }) => i.status !== "cancelled";

class BookingError extends Error {}

export async function PATCH(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "bookings");
  if (!user) return deny;

  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: Number(id) },
    include: { items: { include: { tour: true } } },
  });
  if (!booking) return notFound();

  const payload = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) return badRequest({ detail: "Invalid request body." });

  const data: Record<string, unknown> = {};
  if (typeof payload.status === "string") {
    if (!(BOOKING_STATUSES as readonly string[]).includes(payload.status)) {
      return badRequest({ status: [`Status must be one of: ${BOOKING_STATUSES.join(", ")}.`] });
    }
    data.status = payload.status;
  }
  const statusChanged = typeof payload.status === "string" && payload.status !== booking.status;
  const reason =
    typeof payload.cancelled_reason === "string" ? payload.cancelled_reason.trim() : "";
  if (statusChanged && payload.status === "cancelled" && !reason) {
    return badRequest({ cancelled_reason: ["A cancellation reason is required."] });
  }
  if ("cancelled_reason" in payload || statusChanged) {
    const stillCancelled = (payload.status ?? booking.status) === "cancelled";
    data.cancelledReason = stillCancelled ? reason || booking.cancelledReason : null;
  }
  if (Array.isArray(payload.traveler_details)) {
    data.travelerDetails = JSON.stringify(payload.traveler_details);
  }
  if (typeof payload.full_name === "string") data.fullName = payload.full_name;
  if (typeof payload.email === "string") data.email = payload.email;
  if (typeof payload.country === "string") data.country = payload.country;
  if (typeof payload.phone === "string") data.phone = payload.phone;

  const newStatus = typeof payload.status === "string" ? payload.status : booking.status;
  const holdsSeats = booking.status !== "cancelled";
  const becameCancelled = holdsSeats && newStatus === "cancelled";
  const becameActive = !holdsSeats && newStatus !== "cancelled";

  const itemPatches: ItemPatch[] = Array.isArray(payload.items)
    ? (payload.items as ItemPatch[])
    : [];
  const deleteIds = new Set<number>(
    Array.isArray(payload.deleted_item_ids)
      ? (payload.deleted_item_ids as unknown[]).map(Number).filter((n) => Number.isFinite(n))
      : []
  );

  try {
    const updated = await prisma.$transaction(async (tx) => {
      // 1. Items removed from the reservation give their seats back.
      for (const itemId of deleteIds) {
        const item = booking.items.find((i) => i.id === itemId);
        if (!item) continue;
        if (holdsSeats && isActiveItem(item)) await tx.timeSlot.update({ where: { id: item.timeSlotId }, data: slotAdjust(item, 1) });
        await tx.bookingItem.delete({ where: { id: item.id } });
      }

      // 2. Count changes (e.g. a traveler deducted) and time slot moves.
      for (const patch of itemPatches) {
        if (!patch.id || deleteIds.has(Number(patch.id))) continue;
        const item = booking.items.find((i) => i.id === Number(patch.id));
        // Items the customer cancelled are history: they can no longer be edited.
        if (!item || !isActiveItem(item)) continue;

        const n = (v: unknown, cur: number) => (v !== undefined ? Math.max(0, Number(v) || 0) : cur);
        const newCounts = {
          numAdults: n(patch.num_adults, item.numAdults),
          numChildren: n(patch.num_children, item.numChildren),
          numInfants: n(patch.num_infants, item.numInfants),
          numYouth: n(patch.num_youth, item.numYouth),
          numStudentEu: n(patch.num_student_eu, item.numStudentEu),
        };
        const rawSlot = patch.time_slot;
        const newSlotId =
          typeof rawSlot === "number"
            ? rawSlot
            : typeof rawSlot === "object" && rawSlot?.id
              ? Number(rawSlot.id)
              : item.timeSlotId;

        const total = Object.values(newCounts).reduce((a, b) => a + b, 0);
        if (total === 0) {
          // Last ticket deducted: the item goes away entirely.
          if (holdsSeats) await tx.timeSlot.update({ where: { id: item.timeSlotId }, data: slotAdjust(item, 1) });
          await tx.bookingItem.delete({ where: { id: item.id } });
          continue;
        }

        const changedSlot = newSlotId !== item.timeSlotId;
        const changedCounts =
          newCounts.numAdults !== item.numAdults ||
          newCounts.numChildren !== item.numChildren ||
          newCounts.numInfants !== item.numInfants ||
          newCounts.numYouth !== item.numYouth ||
          newCounts.numStudentEu !== item.numStudentEu;
        if (!changedSlot && !changedCounts) continue;

        // Only adjust availability while the booking actually holds seats.
        if (holdsSeats) {
          await tx.timeSlot.update({ where: { id: item.timeSlotId }, data: slotAdjust(item, 1) });
          if (!(await takeSeats(tx, newSlotId, newCounts))) {
            throw new BookingError(`Not enough tickets left for "${item.tour.title}".`);
          }
        }

        await tx.bookingItem.update({
          where: { id: item.id },
          data: {
            ...newCounts,
            timeSlotId: newSlotId,
            itemPrice: itemPrice(item.tour, newCounts),
          },
        });
      }

      const allItems = await tx.bookingItem.findMany({ where: { bookingId: booking.id } });
      if (allItems.length === 0) {
        throw new BookingError("A booking needs at least one item. Cancel the booking instead.");
      }
      let items = allItems.filter(isActiveItem);
      if (!holdsSeats && items.length === 0 && becameActive) {
        // Every item was cancelled (e.g. by the customer); reopening the
        // booking brings all of them back.
        await tx.bookingItem.updateMany({
          where: { bookingId: booking.id },
          data: { status: "active", cancelledReason: null, cancelledAt: null },
        });
        items = allItems;
      } else if (holdsSeats && items.length === 0) {
        throw new BookingError("A booking needs at least one item. Cancel the booking instead.");
      }
      if (itemPatches.length || deleteIds.size || becameActive) {
        data.totalPrice = items.reduce((sum, i) => sum + i.itemPrice, 0);
      }

      // 3. Status changes release or re-take the seats of what's left.
      if (becameCancelled) await adjustAllSlots(tx, booking.id, 1);
      if (becameActive) {
        for (const item of items) {
          if (!(await takeSeats(tx, item.timeSlotId, item))) {
            throw new BookingError("Not enough tickets left to reactivate this booking.");
          }
        }
      }

      if (statusChanged) {
        await logStatusChange(tx, {
          entityType: "booking",
          entityId: booking.id,
          fromStatus: booking.status,
          toStatus: newStatus,
          reason: newStatus === "cancelled" ? reason : null,
          actor: { type: "admin", id: user.id, name: actorName(user) },
        });
      }

      return tx.booking.update({
        where: { id: booking.id },
        data,
        include: bookingInclude,
      });
    });

    return NextResponse.json(serializeBooking(updated));
  } catch (e) {
    if (e instanceof BookingError) return badRequest({ non_field_errors: [e.message] });
    throw e;
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "bookings");
  if (!user) return deny;

  const { id } = await params;
  const booking = await prisma.booking.findUnique({ where: { id: Number(id) } });
  if (!booking) return notFound();

  await prisma.$transaction(async (tx) => {
    // Deleting an active booking releases its seats.
    if (booking.status !== "cancelled") {
      await adjustAllSlots(tx, booking.id, 1);
    }
    await tx.statusLog.deleteMany({ where: { entityType: "booking", entityId: booking.id } });
    await tx.booking.delete({ where: { id: booking.id } });
  });

  return new NextResponse(null, { status: 204 });
}
