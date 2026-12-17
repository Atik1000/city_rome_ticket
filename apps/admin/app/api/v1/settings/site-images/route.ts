import { NextResponse } from "next/server";
import {
  SITE_IMAGE_FIELDS,
  getSiteImages,
  saveSiteImages,
  isSiteImagePath,
  type SiteImages,
} from "@iconic/db/site-images";
import { guard, badRequest } from "../../_lib/helpers";

export async function GET(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;
  return NextResponse.json(await getSiteImages());
}

/** Set or clear ("") the hero and CTA images. Values must be uploaded files. */
export async function PUT(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return badRequest({ detail: "Invalid JSON body." });

  const values: Partial<SiteImages> = {};
  const errors: Record<string, string[]> = {};
  for (const f of SITE_IMAGE_FIELDS) {
    if (typeof body[f] !== "string") continue;
    const v = (body[f] as string).trim();
    if (v && !isSiteImagePath(v)) errors[f] = ["Upload the image again."];
    else values[f] = v;
  }
  if (Object.keys(errors).length) return badRequest(errors);

  return NextResponse.json(await saveSiteImages(values));
}
