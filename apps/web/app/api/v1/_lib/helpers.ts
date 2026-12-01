import { NextResponse } from "next/server";
import type { Tour } from "@iconic/db";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function notFound(detail = "Not found.") {
  return json({ detail }, 404);
}

export interface PartyCounts {
  num_adults?: number;
  num_children?: number;
  num_infants?: number;
  num_youth?: number;
  num_student_eu?: number;
}

export const toInt = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
};

/** Server-side price: per-category tour prices x traveler counts. */
export function computeItemPrice(tour: Tour, counts: PartyCounts): number {
  return (
    tour.priceAdult * toInt(counts.num_adults) +
    tour.priceChild * toInt(counts.num_children) +
    tour.priceInfant * toInt(counts.num_infants) +
    tour.priceYouth * toInt(counts.num_youth) +
    tour.priceStudentEu * toInt(counts.num_student_eu)
  );
}

export function pageParam(url: URL): number {
  const p = parseInt(url.searchParams.get("page") || "1", 10);
  return Number.isFinite(p) && p > 0 ? p : 1;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(v: unknown): v is string {
  return typeof v === "string" && v.length <= 254 && EMAIL_RE.test(v.trim());
}

/**
 * Normalise a WhatsApp/phone number to "+<digits>" (or bare digits when no "+" was typed).
 * Returns null unless it has 7-15 digits, the E.164 range.
 */
export function normalizePhone(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const raw = v.trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return (raw.startsWith("+") ? "+" : "") + digits;
}

export const MAX_PER_CATEGORY = 5;

/**
 * Traveler counts from a request body. Student EU is no longer sold, so it is
 * always 0. Returns an error message when a category is over the limit.
 */
export function partyFromBody(
  src: Record<string, unknown>,
  current?: Required<PartyCounts>
): { counts: Required<PartyCounts>; error?: string } {
  const pick = (key: keyof PartyCounts) =>
    src[key] !== undefined ? toInt(src[key]) : current?.[key] ?? 0;
  const counts = {
    num_adults: pick("num_adults"),
    num_children: pick("num_children"),
    num_infants: pick("num_infants"),
    num_youth: pick("num_youth"),
    num_student_eu: 0,
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total === 0) return { counts, error: "Select at least one traveler." };
  if (Object.values(counts).some((n) => n > MAX_PER_CATEGORY)) {
    return { counts, error: `You can select up to ${MAX_PER_CATEGORY} tickets per category.` };
  }
  return { counts };
}

export const toSeats = (c: Required<PartyCounts>) => ({
  numAdults: c.num_adults,
  numChildren: c.num_children,
  numInfants: c.num_infants,
  numYouth: c.num_youth,
  numStudentEu: c.num_student_eu,
});
