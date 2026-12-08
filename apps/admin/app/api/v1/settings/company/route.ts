import { NextResponse } from "next/server";
import { COMPANY_FIELDS, getCompanyInfo, saveCompanyInfo, type CompanyInfo } from "@iconic/db/company";
import { guard, badRequest } from "../../_lib/helpers";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;
const SOCIAL_FIELDS = ["facebook", "instagram", "tiktok"] as const;
const SOCIAL_LABELS = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" };

/** Accepts "instagram.com/name" as well as a full URL; returns null when it isn't a web link. */
function normalizeUrl(raw: string): string | null {
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;
  return NextResponse.json(await getCompanyInfo());
}

export async function PUT(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;
  // The Settings page is admin-only; moderators cannot change company details.
  if (user.role !== "admin") {
    return NextResponse.json(
      { detail: "Only admins can change company info." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return badRequest({ detail: "Invalid JSON body." });

  // Every field is optional: an empty string clears it.
  const values: Partial<CompanyInfo> = {};
  for (const f of COMPANY_FIELDS) {
    if (typeof body[f] === "string") values[f] = (body[f] as string).trim();
  }

  const errors: Record<string, string[]> = {};
  if (values.email) {
    values.email = values.email.toLowerCase();
    if (values.email.length > 254 || !EMAIL_RE.test(values.email)) {
      errors.email = ["Enter a valid email address."];
    }
  }
  if (values.phone && !PHONE_RE.test(values.phone)) {
    errors.phone = ["Enter a valid phone number, including country code."];
  }
  for (const f of SOCIAL_FIELDS) {
    if (!values[f]) continue;
    const url = normalizeUrl(values[f]!);
    if (!url || url.length > 500) errors[f] = [`Enter a valid ${SOCIAL_LABELS[f]} link.`];
    else values[f] = url;
  }
  if (Object.keys(errors).length > 0) return badRequest(errors);

  return NextResponse.json(await saveCompanyInfo(values));
}
