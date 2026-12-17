import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { uploadsDir } from "@iconic/db";
import { guard, badRequest } from "../../../_lib/helpers";

const ALLOWED_EXT = [".png", ".jpg", ".jpeg", ".webp"];
const MAX_BYTES = 8 * 1024 * 1024;

/** Upload a hero/CTA image; returns its path, which PUT /settings/site-images then saves. */
export async function POST(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") {
    return badRequest({ file: ["No file was submitted."] });
  }

  const original = path.basename(file.name || "upload");
  const ext = path.extname(original).toLowerCase();
  if (!ALLOWED_EXT.includes(ext) || (file.type && !file.type.startsWith("image/"))) {
    return badRequest({ file: ["Upload a PNG, JPG or WEBP image."] });
  }
  if (file.size > MAX_BYTES) {
    return badRequest({ file: ["Image must be 8MB or smaller."] });
  }

  const base = path
    .basename(original, path.extname(original))
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 60);
  const name = `site-${base}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  fs.writeFileSync(path.join(uploadsDir(), name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ file: `/api/v1/files/${name}` }, { status: 201 });
}
