import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import { serializeTour } from "@iconic/db/serialize";
import { guard,
  badRequest,
  notFound,
  tourDataFromPayload,
  tourPayloadErrors,
  tourInclude,
  imageIdsFromPayload,
  saveImageOrder,
} from "../../../_lib/helpers";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "tours", { readAlso: "bookings" });
  if (!user) return deny;

  const { id } = await params;
  const tour = await prisma.tour.findUnique({
    where: { id: Number(id) },
    include: tourInclude,
  });
  if (!tour) return notFound();
  return NextResponse.json(serializeTour(tour));
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "tours", { readAlso: "bookings" });
  if (!user) return deny;

  const { id } = await params;
  const existing = await prisma.tour.findUnique({ where: { id: Number(id) } });
  if (!existing) return notFound();

  const payload = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) return badRequest({ detail: "Invalid request body." });

  const errors = tourPayloadErrors(payload, false);
  if (Object.keys(errors).length) return badRequest(errors);

  const data = tourDataFromPayload(payload);
  const imageIds = imageIdsFromPayload(payload);
  if (imageIds) data.images = { set: imageIds.map((imgId) => ({ id: imgId })) };
  if (Array.isArray(payload.location_ids)) {
    data.locations = {
      set: (payload.location_ids as number[])
        .map(Number)
        .filter(Number.isFinite)
        .map((locId) => ({ id: locId })),
    };
  }

  await prisma.tour.update({ where: { id: existing.id }, data });
  if (imageIds) await saveImageOrder(existing.id, imageIds);
  const tour = await prisma.tour.findUniqueOrThrow({
    where: { id: existing.id },
    include: tourInclude,
  });
  return NextResponse.json(serializeTour(tour));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "tours", { readAlso: "bookings" });
  if (!user) return deny;

  const { id } = await params;
  const existing = await prisma.tour.findUnique({ where: { id: Number(id) } });
  if (!existing) return notFound();

  try {
    await prisma.tour.delete({ where: { id: existing.id } });
  } catch {
    return badRequest({
      detail: "This tour cannot be deleted because bookings reference it.",
    });
  }
  return new NextResponse(null, { status: 204 });
}
