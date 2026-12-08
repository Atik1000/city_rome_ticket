import { prisma } from "@iconic/db";
import { getAuthUser } from "@iconic/db/auth";
import { serializeCartItem, paginated } from "@iconic/db/serialize";
import { takeSeats, holdExpiry, scheduleCartExpiry, refreshCartHolds } from "@iconic/db/inventory";
import { json, computeItemPrice, partyFromBody, toSeats } from "../../_lib/helpers";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const idsParam = url.searchParams.get("cart_ids") || "";
  const ids = idsParam
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n));

  if (ids.length === 0) return json(paginated([], 0, 1, 100));

  // Lapsed holds disappear here even if the background timer hasn't fired yet.
  await refreshCartHolds();
  const items = await prisma.cartItem.findMany({
    where: { id: { in: ids } },
    orderBy: { id: "asc" },
  });
  return json(paginated(items.map(serializeCartItem), items.length, 1, 100));
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ detail: "Invalid JSON body." }, 400);
  }

  const tourId = Number(body.tour_plan);
  const timeSlotId = Number(body.time_slot);
  if (!Number.isFinite(tourId)) return json({ tour_plan: ["This field is required."] }, 400);
  if (!Number.isFinite(timeSlotId)) return json({ time_slot: ["This field is required."] }, 400);

  const [tour, slot] = await Promise.all([
    prisma.tour.findFirst({ where: { id: tourId, status: "published", isActive: true } }),
    // Paused and sold-out slots, and slots on a paused date, take no bookings.
    prisma.timeSlot.findFirst({
      where: { id: timeSlotId, isActive: true, soldOut: false, tourDate: { isActive: true } },
    }),
  ]);
  if (!tour) return json({ tour_plan: ["Invalid tour."] }, 400);
  if (!slot) return json({ time_slot: ["This time is no longer available."] }, 400);
  const tourDate = await prisma.tourDate.findUnique({ where: { id: slot.tourDateId } });
  if (!tourDate || tourDate.tourId !== tour.id) {
    return json({ time_slot: ["Time slot does not belong to this tour."] }, 400);
  }

  const { counts, error } = partyFromBody(body);
  if (error) return json({ non_field_errors: [error] }, 400);

  await refreshCartHolds();

  const user = await getAuthUser(req);
  const expiresAt = holdExpiry();
  // Adding to the cart takes the tickets out of the slot for 30 minutes.
  const item = await prisma.$transaction(async (tx) => {
    if (!(await takeSeats(tx, slot.id, toSeats(counts)))) return null;
    return tx.cartItem.create({
      data: {
        ...toSeats(counts),
        // Price is always computed server-side; any client value is ignored.
        itemPrice: computeItemPrice(tour, counts),
        tourId: tour.id,
        timeSlotId: slot.id,
        userId: user?.id ?? null,
        seatsHeld: true,
        expiresAt,
      },
    });
  });
  if (!item) {
    return json({ non_field_errors: ["Not enough tickets left for this time slot."] }, 400);
  }
  scheduleCartExpiry(item.id, expiresAt);

  return json(serializeCartItem(item), 201);
}
