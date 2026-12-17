import { NextResponse } from "next/server";
import { requireAdmin } from "@iconic/db/auth";
import { prisma, type User, type Prisma } from "@iconic/db";
import { can, hasFullAccess, type ScopeTopic, type ScopeAction } from "@iconic/db/permissions";

export function unauthorized() {
  return NextResponse.json(
    { detail: "Authentication credentials were not provided." },
    { status: 401 }
  );
}

export function notFound(detail = "Not found.") {
  return NextResponse.json({ detail }, { status: 404 });
}

export function badRequest(body: Record<string, unknown>) {
  return NextResponse.json(body, { status: 400 });
}

export function forbidden(detail = "You do not have permission to perform this action.") {
  return NextResponse.json({ detail }, { status: 403 });
}

type Guard = { user: User; deny: null } | { user: null; deny: NextResponse };

const METHOD_ACTION: Record<string, ScopeAction> = {
  GET: "read",
  HEAD: "read",
  POST: "write",
  PUT: "write",
  PATCH: "write",
  DELETE: "delete",
};

/**
 * Authenticates the admin and checks their scopes. The action comes from the
 * HTTP method (GET = read, POST/PATCH/PUT = write, DELETE = delete).
 *   guard(req)            any signed-in admin
 *   guard(req, "owner")   full-access accounts only (users, company settings)
 *   guard(req, "tours")   needs the matching Tours scope
 * `readAlso` lets admins of another topic read this one (e.g. booking admins
 * need the tour list and its dates to create a booking).
 */
export async function guard(
  req: Request,
  topic?: ScopeTopic | "owner",
  opts: { readAlso?: ScopeTopic } = {}
): Promise<Guard> {
  const user = await requireAdmin(req);
  if (!user) return { user: null, deny: unauthorized() };
  if (!topic) return { user, deny: null };
  if (topic === "owner") {
    return hasFullAccess(user) ? { user, deny: null } : { user: null, deny: forbidden() };
  }
  const action = METHOD_ACTION[req.method] ?? "write";
  const allowed =
    can(user, topic, action) ||
    (action === "read" && !!opts.readAlso && can(user, opts.readAlso, "read"));
  return allowed ? { user, deny: null } : { user: null, deny: forbidden() };
}

export function pageParam(req: Request): number {
  const page = Number(new URL(req.url).searchParams.get("page") || "1");
  return Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
}

export function searchParam(req: Request): string {
  return (new URL(req.url).searchParams.get("search") || "").trim();
}

const num = (v: unknown): number | undefined => {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const int = (v: unknown): number | undefined => {
  const n = num(v);
  return n === undefined ? undefined : Math.trunc(n);
};

const arr = (v: unknown): string | undefined =>
  Array.isArray(v) ? JSON.stringify(v) : undefined;

/**
 * Maps the snake_case TourPlan payload the dashboard sends onto Prisma's
 * Tour fields. Only keys present in the payload are included, so the same
 * mapping serves POST (with defaults) and PATCH (partial update).
 */
export function tourDataFromPayload(p: Record<string, unknown>) {
  const data: Prisma.TourUpdateInput = {};
  const set = <K extends keyof Prisma.TourUpdateInput>(
    key: K,
    value: Prisma.TourUpdateInput[K] | undefined
  ) => {
    if (value !== undefined) data[key] = value;
  };

  if (typeof p.title === "string") set("title", p.title);
  if (typeof p.description === "string") set("description", p.description);
  if ("full_description" in p)
    set("fullDescription", (p.full_description as string | null) ?? null);

  set("maxAdults", int(p.max_adults));
  set("priceAdult", num(p.price_adult));
  set("adultAgeMin", int(p.adult_age_min));
  set("adultAgeMax", int(p.adult_age_max));
  set("maxChildren", int(p.max_children));
  set("priceChild", num(p.price_child));
  set("childAgeMin", int(p.child_age_min));
  set("childAgeMax", int(p.child_age_max));
  set("maxInfants", int(p.max_infants));
  set("priceInfant", num(p.price_infant));
  set("infantAgeMin", int(p.infant_age_min));
  set("infantAgeMax", int(p.infant_age_max));
  set("maxYouth", int(p.max_youth));
  set("priceYouth", num(p.price_youth));
  set("youthAgeMin", int(p.youth_age_min));
  set("youthAgeMax", int(p.youth_age_max));
  set("maxStudentEu", int(p.max_student_eu));
  set("priceStudentEu", num(p.price_student_eu));
  set("studentEuAgeMin", int(p.student_eu_age_min));
  set("studentEuAgeMax", int(p.student_eu_age_max));

  if (typeof p.skip_the_line === "boolean") set("skipTheLine", p.skip_the_line);
  if (typeof p.free_cancellation === "boolean")
    set("freeCancellation", p.free_cancellation);
  if (typeof p.pickup_included === "boolean")
    set("pickupIncluded", p.pickup_included);
  if (p.guide_type === "live" || p.guide_type === "audio") set("guideType", p.guide_type);

  set("highlights", arr(p.highlights));
  set("includes", arr(p.includes));
  set("excludes", arr(p.excludes));
  set("notSuitableFor", arr(p.not_suitable_for));
  set("notAllowed", arr(p.not_allowed));
  set("knowBeforeYouGo", arr(p.know_before_you_go));

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : undefined);
  set("meetingLocationLine", str(p.meeting_location_line));
  set("meetingLocationDescription", str(p.meeting_location_description));
  set("contactName", str(p.contact_name));
  set("contactWhatsapp", str(p.contact_whatsapp));
  set("contactEmail", str(p.contact_email)?.toLowerCase());

  // Duration in hours as a min-max range; an empty value clears it.
  if ("duration_hours_min" in p) set("durationHoursMin", num(p.duration_hours_min) ?? null);
  if ("duration_hours_max" in p) set("durationHoursMax", num(p.duration_hours_max) ?? null);
  if (typeof p.status === "string") set("status", p.status);
  if (typeof p.is_active === "boolean") set("isActive", p.is_active);

  return data;
}

export const tourInclude = {
  images: { orderBy: { sortOrder: "asc" } },
  locations: true,
} as const;

/** Image ids from a tour payload, in the order the admin arranged them. */
export function imageIdsFromPayload(p: Record<string, unknown>): number[] | null {
  if (!Array.isArray(p.image_ids)) return null;
  return [...new Set(p.image_ids.map(Number).filter(Number.isFinite))];
}

/** Store the admin's image order; the first image is the primary picture. */
export async function saveImageOrder(tourId: number, imageIds: number[]) {
  await prisma.$transaction(
    imageIds.map((id, index) =>
      prisma.tourImage.updateMany({ where: { id, tourId }, data: { sortOrder: index } })
    )
  );
}

export const bookingInclude = {
  items: {
    orderBy: { id: "asc" },
    include: {
      tour: { include: tourInclude },
      timeSlot: { include: { tourDate: true } },
    },
  },
} as const;

/** Price of one booking item from the tour's per-person prices. */
export function itemPrice(
  tour: {
    priceAdult: number;
    priceChild: number;
    priceInfant: number;
    priceYouth: number;
    priceStudentEu: number;
  },
  counts: {
    numAdults: number;
    numChildren: number;
    numInfants: number;
    numYouth: number;
    numStudentEu: number;
  }
): number {
  return (
    tour.priceAdult * counts.numAdults +
    tour.priceChild * counts.numChildren +
    tour.priceInfant * counts.numInfants +
    tour.priceYouth * counts.numYouth +
    tour.priceStudentEu * counts.numStudentEu
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;

/**
 * Field errors for a tour payload. On create everything required must be
 * present; on update only the keys being sent are checked.
 */
export function tourPayloadErrors(p: Record<string, unknown>, creating: boolean) {
  const errors: Record<string, string[]> = {};
  const has = (k: string) => k in p;
  const text = (k: string) => (typeof p[k] === "string" ? (p[k] as string).trim() : "");
  const need = (k: string, label: string) => {
    if ((creating || has(k)) && !text(k)) errors[k] = [`${label} is required.`];
  };
  need("title", "Title");
  // The contact person is optional; what is given must still be valid.
  if (text("contact_email") && !EMAIL_RE.test(text("contact_email"))) {
    errors.contact_email = ["Enter a valid email address."];
  }
  if (text("contact_whatsapp") && !PHONE_RE.test(text("contact_whatsapp"))) {
    errors.contact_whatsapp = ["Enter a valid WhatsApp number, including country code."];
  }
  // Duration (hours) is optional, but what is given must be a sensible range.
  const hours = (k: string): number | null => {
    const v = p[k];
    if (v === undefined || v === null || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0 || n > 240) {
      errors[k] = ["Enter a duration between 1 minute and 240 hours."];
      return null;
    }
    return n;
  };
  const hoursMin = hours("duration_hours_min");
  const hoursMax = hours("duration_hours_max");
  if (hoursMin !== null && hoursMax !== null && hoursMin > hoursMax) {
    errors.duration_hours_max = ["Maximum duration cannot be less than the minimum."];
  }
  // Only the adult price is mandatory; the other age groups are optional.
  if (creating || has("price_adult")) {
    const v = p.price_adult;
    if (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) || Number(v) < 0) {
      errors.price_adult = ["Adult price is required."];
    }
  }
  return errors;
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/**
 * The first slot on the same date whose time overlaps [start, end). A slot
 * without an end time is a single start time; it clashes with a slot that
 * starts at the same time or runs through it.
 */
export async function findOverlappingSlot(
  tourDateId: number,
  startTime: string,
  endTime: string | null,
  excludeId?: number
) {
  const slots = await prisma.timeSlot.findMany({
    where: { tourDateId, ...(excludeId ? { id: { not: excludeId } } : {}) },
  });
  const aStart = toMinutes(startTime);
  const aEnd = endTime ? toMinutes(endTime) : aStart;
  return (
    slots.find((s) => {
      const bStart = toMinutes(s.startTime);
      const bEnd = s.endTime ? toMinutes(s.endTime) : bStart;
      if (aStart === bStart) return true;
      return aStart < Math.max(bEnd, bStart + 1) && bStart < Math.max(aEnd, aStart + 1);
    }) ?? null
  );
}

/** Field errors for a slot's times, or null when they are valid. */
export function slotTimeErrors(startTime: string, endTime: string | null) {
  if (endTime && !/^\d{2}:\d{2}$/.test(endTime)) {
    return { end_time: ["Enter a valid time in HH:MM format."] };
  }
  if (endTime && toMinutes(endTime) <= toMinutes(startTime)) {
    return { end_time: ["End time must be after the start time."] };
  }
  return null;
}

export function overlapMessage(slot: { startTime: string; endTime: string | null }) {
  const range = slot.endTime ? `${slot.startTime}–${slot.endTime}` : slot.startTime;
  return { detail: `This time overlaps the existing ${range} slot on this date.` };
}
