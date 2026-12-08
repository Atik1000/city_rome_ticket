import { prisma } from "@iconic/db";
import { getAuthUser } from "@iconic/db/auth";
import { serializeBooking, paginated } from "@iconic/db/serialize";
import { after } from "next/server";
import {
  json,
  computeItemPrice,
  partyFromBody,
  toSeats,
  isValidEmail,
  normalizePhone,
  type PartyCounts,
} from "../../_lib/helpers";
import { sendBookingNotification } from "@/lib/booking-email";
import { takeSeats, refreshCartHolds, cancelCartExpiry } from "@iconic/db/inventory";

interface PendingItem extends Required<PartyCounts> {
  tourId: number;
  timeSlotId: number;
  cartItemId?: number;
  /** Seats already taken out of the slot by the cart hold. */
  seatsHeld?: boolean;
}

const bookingInclude = {
  items: {
    orderBy: { id: "asc" as const },
    include: {
      tour: { include: { images: { orderBy: { sortOrder: "asc" as const } }, locations: true } },
      timeSlot: { include: { tourDate: true } },
    },
  },
};

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return json({ detail: "Authentication credentials were not provided." }, 401);
  }
  const bookings = await prisma.booking.findMany({
    where: { userId: user.id },
    include: bookingInclude,
    orderBy: { id: "desc" },
  });
  return json(paginated(bookings.map(serializeBooking), bookings.length, 1, Math.max(bookings.length, 1)));
}

export async function POST(req: Request) {
  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return json({ detail: "Invalid JSON body." }, 400);
  }

  const user = await getAuthUser(req);

  // Every booking must carry an email and a WhatsApp number. Guests send both;
  // signed-in customers fall back to their profile.
  const bodyStr = (key: string) => (typeof body[key] === "string" ? body[key].trim() : "");
  const contactErrors: Record<string, string[]> = {};
  const contactEmail = (bodyStr("email") || user?.email || "").toLowerCase();
  if (!contactEmail) contactErrors.email = ["Email is required."];
  else if (!isValidEmail(contactEmail)) contactErrors.email = ["Enter a valid email address."];
  const rawPhone = bodyStr("phone") || user?.phone || "";
  const contactPhone = normalizePhone(rawPhone);
  if (!rawPhone) contactErrors.phone = ["WhatsApp number is required."];
  else if (!contactPhone) contactErrors.phone = ["Enter a valid WhatsApp number, including country code."];
  if (Object.keys(contactErrors).length > 0) return json(contactErrors, 400);
  const contactName =
    bodyStr("full_name") || (user ? `${user.firstName} ${user.lastName}`.trim() : "") || null;

  const pending: PendingItem[] = [];

  if (body.book_now === "true" || body.book_now === true) {
    const single = body.single_item;
    if (!single || typeof single !== "object") {
      return json({ single_item: ["This field is required when book_now is true."] }, 400);
    }
    const { counts, error } = partyFromBody(single);
    if (error) return json({ non_field_errors: [error] }, 400);
    pending.push({
      tourId: Number(single.tour_plan),
      timeSlotId: Number(single.time_slot),
      ...counts,
    });
  } else {
    const ids: number[] = Array.isArray(body.cart_item_ids)
      ? body.cart_item_ids.map((n: unknown) => Number(n)).filter((n: number) => Number.isFinite(n))
      : [];
    if (ids.length === 0) {
      return json({ non_field_errors: ["Provide cart_item_ids or book_now with single_item."] }, 400);
    }
    await refreshCartHolds();
    const cartItems = await prisma.cartItem.findMany({ where: { id: { in: ids } }, orderBy: { id: "asc" } });
    if (cartItems.length !== ids.length) {
      return json(
        {
          non_field_errors: [
            "Your cart was reset because 30 minutes passed. Please add your tours again.",
          ],
        },
        400
      );
    }
    for (const c of cartItems) {
      pending.push({
        tourId: c.tourId,
        timeSlotId: c.timeSlotId,
        num_adults: c.numAdults,
        num_children: c.numChildren,
        num_infants: c.numInfants,
        num_youth: c.numYouth,
        num_student_eu: c.numStudentEu,
        cartItemId: c.id,
        seatsHeld: c.seatsHeld,
      });
    }
  }

  for (const p of pending) {
    const total = p.num_adults + p.num_children + p.num_infants + p.num_youth + p.num_student_eu;
    if (!Number.isFinite(p.tourId) || !Number.isFinite(p.timeSlotId) || total === 0) {
      return json({ non_field_errors: ["Invalid booking item."] }, 400);
    }
  }

  const travelerDetails = Array.isArray(body.traveler_details) ? body.traveler_details : [];

  try {
    const booking = await prisma.$transaction(async (tx) => {
      let totalPrice = 0;
      const itemsData: {
        tourId: number;
        timeSlotId: number;
        numAdults: number;
        numChildren: number;
        numInfants: number;
        numYouth: number;
        numStudentEu: number;
        itemPrice: number;
      }[] = [];

      for (const p of pending) {
        const tour = await tx.tour.findFirst({
          where: { id: p.tourId, status: "published", isActive: true },
        });
        if (!tour) throw new Error("Invalid tour.");

        const slot = await tx.timeSlot.findFirst({
          where: { id: p.timeSlotId },
          include: { tourDate: true },
        });
        if (!slot || slot.tourDate.tourId !== tour.id) {
          throw new Error("Invalid time slot.");
        }
        // Paused dates, and paused or sold-out times, take no new bookings.
        if (!slot.isActive || slot.soldOut || !slot.tourDate.isActive) {
          throw new Error(`"${tour.title}" at ${slot.startTime} is no longer available.`);
        }
        if (p.cartItemId !== undefined) {
          // Claim the cart row inside the transaction; if the sweeper got it
          // first the hold has lapsed and its seats are already back on sale.
          const claimed = await tx.cartItem.deleteMany({ where: { id: p.cartItemId } });
          if (claimed.count === 0) {
            throw new Error("Your cart was reset because 30 minutes passed. Please add your tours again.");
          }
        }
        // Cart items already hold their seats; everything else takes them now.
        if (!p.seatsHeld && !(await takeSeats(tx, slot.id, toSeats(p)))) {
          throw new Error(`Not enough availability for "${tour.title}" at ${slot.startTime}.`);
        }

        const itemPrice = computeItemPrice(tour, p);
        totalPrice += itemPrice;
        itemsData.push({
          tourId: tour.id,
          timeSlotId: slot.id,
          numAdults: p.num_adults,
          numChildren: p.num_children,
          numInfants: p.num_infants,
          numYouth: p.num_youth,
          numStudentEu: p.num_student_eu,
          itemPrice,
        });
      }

      const created = await tx.booking.create({
        data: {
          userType: user ? "registered" : "guest",
          userId: user?.id ?? null,
          totalPrice,
          travelerDetails: JSON.stringify(travelerDetails),
          status: "processing",
          fullName: contactName,
          email: contactEmail,
          country: bodyStr("country") || null,
          phone: contactPhone,
          items: { create: itemsData },
        },
      });

      // Accounts created before the number became mandatory: keep what they just gave us.
      if (user && !user.phone && contactPhone) {
        await tx.user.update({ where: { id: user.id }, data: { phone: contactPhone } });
      }

      return tx.booking.findUniqueOrThrow({
        where: { id: created.id },
        include: bookingInclude,
      });
    });

    for (const p of pending) if (p.cartItemId !== undefined) cancelCartExpiry(p.cartItemId);

    // Notify the owner once the response is out, so SMTP latency never slows checkout.
    after(() =>
      sendBookingNotification({
        id: booking.id,
        status: booking.status,
        userType: booking.userType,
        totalPrice: booking.totalPrice,
        createdAt: booking.createdAt,
        fullName: booking.fullName,
        email: booking.email,
        phone: booking.phone,
        country: booking.country,
        travelerNames: travelerDetails
          .map((t: any) => (typeof t?.name === "string" ? t.name.trim() : ""))
          .filter(Boolean),
        items: booking.items.map((i) => ({
          tourTitle: i.tour.title,
          date: i.timeSlot.tourDate.date,
          startTime: i.timeSlot.startTime,
          endTime: i.timeSlot.endTime,
          numAdults: i.numAdults,
          numChildren: i.numChildren,
          numInfants: i.numInfants,
          numYouth: i.numYouth,
          numStudentEu: i.numStudentEu,
          itemPrice: i.itemPrice,
        })),
      })
    );

    return json(serializeBooking(booking), 201);
  } catch (e: any) {
    return json({ non_field_errors: [e?.message || "Failed to create booking."] }, 400);
  }
}
