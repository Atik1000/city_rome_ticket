import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import { serializeTourDate } from "@iconic/db/serialize";
import { guard, notFound, badRequest } from "../../../../../_lib/helpers";

/** Pause (is_active: false) or resume a date. A paused date takes no bookings. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ tourId: string; dateId: string }> }
) {
  const { user, deny } = await guard(req, "tours");
  if (!user) return deny;

  const { tourId, dateId } = await params;
  const date = await prisma.tourDate.findUnique({ where: { id: Number(dateId) } });
  if (!date || date.tourId !== Number(tourId)) return notFound();

  const payload = (await req.json().catch(() => null)) as { is_active?: unknown } | null;
  if (!payload || typeof payload.is_active !== "boolean") {
    return badRequest({ is_active: ["This field is required."] });
  }
  const updated = await prisma.tourDate.update({
    where: { id: date.id },
    data: { isActive: payload.is_active },
  });
  return NextResponse.json(serializeTourDate(updated));
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ tourId: string; dateId: string }> }
) {
  const { user, deny } = await guard(req, "tours", { readAlso: "bookings" });
  if (!user) return deny;

  const { tourId, dateId } = await params;
  const date = await prisma.tourDate.findUnique({ where: { id: Number(dateId) } });
  if (!date || date.tourId !== Number(tourId)) return notFound();

  try {
    await prisma.tourDate.delete({ where: { id: date.id } });
  } catch {
    return badRequest({
      detail: "This date cannot be deleted because bookings reference its time slots.",
    });
  }
  return new NextResponse(null, { status: 204 });
}
