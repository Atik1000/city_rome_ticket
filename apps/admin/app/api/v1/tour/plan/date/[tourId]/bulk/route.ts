import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import { guard, badRequest, notFound } from "../../../../../_lib/helpers";

type Ctx = { params: Promise<{ tourId: string }> };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_DAYS = 366;
const MAX_TIMES = 48;

/** Every "YYYY-MM-DD" from `from` to `to` inclusive, in UTC so DST never skips a day. */
function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

/**
 * Bulk upload: creates every date in a range, the chosen start times on each
 * date, and gives every time slot the same ticket inventory.
 *   { date_from, date_to, weekdays?: number[] (0 = Sunday), times: ["09:00", ...],
 *     available_adults, available_children, available_infants, available_youth,
 *     overwrite?: boolean }
 * Existing dates are reused. An existing time slot is left untouched unless
 * `overwrite` is true, in which case its inventory is reset to the new numbers.
 */
export async function POST(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "tours");
  if (!user) return deny;

  const { tourId } = await params;
  const tour = await prisma.tour.findUnique({ where: { id: Number(tourId) } });
  if (!tour) return notFound("Tour not found.");

  const p = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return badRequest({ detail: "Invalid request body." });

  const errors: Record<string, string[]> = {};
  const from = String(p.date_from || "").trim();
  const to = String(p.date_to || "").trim();
  const validDay = (d: string) => DATE_RE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
  if (!validDay(from)) errors.date_from = ["Choose a start date."];
  if (!validDay(to)) errors.date_to = ["Choose an end date."];
  if (!errors.date_from && !errors.date_to && from > to) {
    errors.date_to = ["The end date cannot be before the start date."];
  }

  const times = Array.from(
    new Set(
      (Array.isArray(p.times) ? p.times : []).map((t) => String(t).trim().slice(0, 5))
    )
  ).sort();
  if (times.length === 0) errors.times = ["Add at least one time."];
  else if (times.some((t) => !TIME_RE.test(t))) errors.times = ["Times must be in HH:MM format."];
  else if (times.length > MAX_TIMES) errors.times = [`Add at most ${MAX_TIMES} times.`];

  const weekdays = Array.isArray(p.weekdays)
    ? p.weekdays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    : null;
  if (weekdays && weekdays.length === 0) errors.weekdays = ["Choose at least one weekday."];

  if (Object.keys(errors).length) return badRequest(errors);

  let days = eachDay(from, to);
  if (days.length > MAX_DAYS) {
    return badRequest({ date_to: [`A bulk upload can cover at most ${MAX_DAYS} days.`] });
  }
  if (weekdays) {
    days = days.filter((d) => weekdays.includes(new Date(`${d}T00:00:00Z`).getUTCDay()));
  }
  if (days.length === 0) {
    return badRequest({ weekdays: ["No dates in this range match the chosen weekdays."] });
  }

  const int = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
  };
  const inventory = {
    availableAdults: int(p.available_adults),
    availableChildren: int(p.available_children),
    availableInfants: int(p.available_infants),
    availableYouth: int(p.available_youth),
    availableStudentEu: 0, // Student EU tickets are no longer sold
  };
  const overwrite = p.overwrite === true;

  const result = await prisma.$transaction(
    async (tx) => {
      const existingDates = await tx.tourDate.findMany({
        where: { tourId: tour.id, date: { in: days } },
        include: { timeSlots: true },
      });
      const byDate = new Map(existingDates.map((d) => [d.date, d]));
      let datesCreated = 0;
      let timesCreated = 0;
      let timesUpdated = 0;
      let timesSkipped = 0;

      for (const day of days) {
        let date = byDate.get(day);
        if (!date) {
          const created = await tx.tourDate.create({ data: { tourId: tour.id, date: day } });
          date = { ...created, timeSlots: [] };
          datesCreated++;
        }
        const slotByTime = new Map(date.timeSlots.map((s) => [s.startTime.slice(0, 5), s]));
        const toCreate: string[] = [];
        for (const time of times) {
          const slot = slotByTime.get(time);
          if (!slot) toCreate.push(time);
          else if (overwrite) {
            await tx.timeSlot.update({ where: { id: slot.id }, data: inventory });
            timesUpdated++;
          } else timesSkipped++;
        }
        if (toCreate.length) {
          await tx.timeSlot.createMany({
            data: toCreate.map((startTime) => ({ tourDateId: date!.id, startTime, ...inventory })),
          });
          timesCreated += toCreate.length;
        }
      }
      return { datesCreated, timesCreated, timesUpdated, timesSkipped };
    },
    { timeout: 60_000 }
  );

  return NextResponse.json(
    {
      dates_total: days.length,
      dates_created: result.datesCreated,
      times_created: result.timesCreated,
      times_updated: result.timesUpdated,
      times_skipped: result.timesSkipped,
    },
    { status: 201 }
  );
}
