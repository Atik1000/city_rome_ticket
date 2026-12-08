import { prisma } from "@iconic/db";
import { serializeCartItem } from "@iconic/db/serialize";
import {
  takeSeats,
  returnSeats,
  releaseCartItems,
  holdExpiry,
  scheduleCartExpiry,
  refreshCartHolds,
} from "@iconic/db/inventory";
import { json, notFound, computeItemPrice, partyFromBody, toSeats } from "../../../_lib/helpers";

async function findItem(idStr: string) {
  const id = Number(idStr);
  if (!Number.isFinite(id)) return null;
  await refreshCartHolds();
  return prisma.cartItem.findUnique({ where: { id } });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const item = await findItem((await params).id);
  if (!item) return notFound();
  return json(serializeCartItem(item));
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const item = await findItem((await params).id);
  if (!item) return notFound("This cart item has expired.");

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ detail: "Invalid JSON body." }, 400);
  }

  const { counts, error } = partyFromBody(body, {
    num_adults: item.numAdults,
    num_children: item.numChildren,
    num_infants: item.numInfants,
    num_youth: item.numYouth,
    num_student_eu: 0,
  });
  if (error) return json({ non_field_errors: [error] }, 400);

  let timeSlotId = item.timeSlotId;
  if (body.time_slot !== undefined) {
    const slot = await prisma.timeSlot.findFirst({
      where: { id: Number(body.time_slot), isActive: true, soldOut: false, tourDate: { isActive: true } },
      include: { tourDate: true },
    });
    if (!slot || slot.tourDate.tourId !== item.tourId) {
      return json({ time_slot: ["Invalid time slot."] }, 400);
    }
    timeSlotId = slot.id;
  }

  const tour = await prisma.tour.findUnique({ where: { id: item.tourId } });
  if (!tour) return notFound();

  const expiresAt = item.expiresAt ?? holdExpiry();
  try {
    const updated = await prisma.$transaction(async (tx) => {
      // Swap the held seats for the new selection; roll back if it doesn't fit.
      if (item.seatsHeld) await returnSeats(tx, item.timeSlotId, item);
      if (!(await takeSeats(tx, timeSlotId, toSeats(counts)))) {
        throw new Error("Not enough tickets left for this time slot.");
      }
      return tx.cartItem.update({
        where: { id: item.id },
        data: {
          ...toSeats(counts),
          itemPrice: computeItemPrice(tour, counts),
          timeSlotId,
          seatsHeld: true,
          expiresAt,
        },
      });
    });
    scheduleCartExpiry(updated.id, expiresAt);
    return json(serializeCartItem(updated));
  } catch (e: any) {
    return json({ non_field_errors: [e?.message || "Could not update cart item."] }, 400);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const item = await findItem((await params).id);
  if (!item) return notFound();
  // Removing from the cart puts the tickets back on sale.
  await prisma.$transaction((tx) => releaseCartItems(tx, [item.id]));
  return new Response(null, { status: 204 });
}
