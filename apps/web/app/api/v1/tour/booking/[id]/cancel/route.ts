import { prisma } from "@iconic/db";
import { getAuthUser } from "@iconic/db/auth";
import { serializeBooking } from "@iconic/db/serialize";
import { returnSeats } from "@iconic/db/inventory";
import { logStatusChange, actorName } from "@iconic/db/status-log";
import { after } from "next/server";
import { json, notFound } from "../../../../_lib/helpers";
import { sendCancellationNotification } from "@/lib/booking-email";
import { tourHasStarted } from "@/lib/cancellation";

const include = {
  items: {
    orderBy: { id: "asc" as const },
    include: {
      tour: { include: { images: { orderBy: { sortOrder: "asc" as const } }, locations: true } },
      timeSlot: { include: { tourDate: true } },
    },
  },
};

class CancelError extends Error {}

/**
 * A signed-in customer cancels one tour of their own booking.
 * Body: { item_id: number, reason: string }. Only tours with free cancellation
 * can be cancelled, and a reason is mandatory.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user) return json({ detail: "Authentication credentials were not provided." }, 401);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ detail: "Invalid JSON body." }, 400);

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!reason) return json({ reason: ["Please tell us why you are cancelling."] }, 400);
  if (reason.length > 1000) return json({ reason: ["Please keep the reason under 1000 characters."] }, 400);

  const { id } = await params;
  const booking = await prisma.booking.findFirst({
    where: { id: Number(id) || -1, userId: user.id },
    include,
  });
  if (!booking) return notFound();

  const item = booking.items.find((i) => i.id === Number(body.item_id));
  if (!item) return json({ item_id: ["Choose the tour to cancel."] }, 400);

  const refuse = (msg: string) => json({ non_field_errors: [msg] }, 400);
  if (booking.status === "cancelled" || item.status === "cancelled") {
    return refuse("This tour is already cancelled.");
  }
  if (booking.status === "completed") return refuse("A completed booking can no longer be cancelled.");
  if (!item.tour.freeCancellation) return refuse("This tour does not offer free cancellation.");
  if (tourHasStarted(item.timeSlot.tourDate.date, item.timeSlot.startTime)) {
    return refuse("This tour has already started and can no longer be cancelled.");
  }

  try {
    const { updated, bookingCancelled } = await prisma.$transaction(async (tx) => {
      // Flip the item only if it is still active, so a double click (or a race
      // with an admin) can never return the same seats twice.
      const flipped = await tx.bookingItem.updateMany({
        where: { id: item.id, status: "active" },
        data: { status: "cancelled", cancelledReason: reason, cancelledAt: new Date() },
      });
      const current = await tx.booking.findUniqueOrThrow({ where: { id: booking.id } });
      if (flipped.count === 0 || current.status === "cancelled") {
        throw new CancelError("This tour is already cancelled.");
      }
      await returnSeats(tx, item.timeSlotId, item);

      const remaining = await tx.bookingItem.findMany({
        where: { bookingId: booking.id, status: "active" },
      });
      const bookingCancelled = remaining.length === 0;
      const actor = { type: "customer" as const, id: user.id, name: actorName(user) };
      if (bookingCancelled) {
        await logStatusChange(tx, {
          entityType: "booking",
          entityId: booking.id,
          fromStatus: current.status,
          toStatus: "cancelled",
          reason,
          actor,
        });
      } else {
        // The booking stays open for its other tours; still record who cancelled what.
        await logStatusChange(tx, {
          entityType: "booking",
          entityId: booking.id,
          fromStatus: current.status,
          toStatus: current.status,
          reason: `Cancelled "${item.tour.title}": ${reason}`,
          actor,
        });
      }
      const updated = await tx.booking.update({
        where: { id: booking.id },
        data: bookingCancelled
          ? { status: "cancelled", cancelledReason: reason }
          : { totalPrice: remaining.reduce((sum, i) => sum + i.itemPrice, 0) },
        include,
      });
      return { updated, bookingCancelled };
    });

    after(() =>
      sendCancellationNotification({
        bookingId: booking.id,
        customerName: booking.fullName || actorName(user),
        customerEmail: booking.email || user.email,
        tourTitle: item.tour.title,
        date: item.timeSlot.tourDate.date,
        startTime: item.timeSlot.startTime,
        reason,
        bookingCancelled,
      })
    );

    return json(serializeBooking(updated));
  } catch (e) {
    if (e instanceof CancelError) return refuse(e.message);
    throw e;
  }
}
