import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { uploadsDir } from "@iconic/db";
import { admin, unauthorized, badRequest } from "../../_lib/helpers";

const ALLOWED_EXT = [".png", ".jpg", ".jpeg", ".webp", ".gif"];
const MAX_BYTES = 5 * 1024 * 1024;

/** Blog cover upload: stores the file like tour images, without a TourImage row. */
export async function POST(req: Request) {
  const user = await admin(req);
  if (!user) return unauthorized();

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") {
    return badRequest({ file: ["No file was submitted."] });
  }

  const original = path.basename(file.name || "upload");
  const ext = path.extname(original).toLowerCase();
  if (!ALLOWED_EXT.includes(ext) || (file.type && !file.type.startsWith("image/"))) {
    return badRequest({ file: ["Upload a PNG, JPG, WEBP or GIF image."] });
  }
  if (file.size > MAX_BYTES) {
    return badRequest({ file: ["Image must be 5MB or smaller."] });
  }

  const base = path
    .basename(original, path.extname(original))
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 60);
  const name = `${base}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(uploadsDir(), name), buffer);

  return NextResponse.json({ file: `/api/v1/files/${name}` }, { status: 201 });
}
