import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import { serializeContact, serializeStatusLog } from "@iconic/db/serialize";
import { logStatusChange, statusLogsFor, actorName } from "@iconic/db/status-log";
import { guard, badRequest, notFound } from "../../../_lib/helpers";

type Ctx = { params: Promise<{ id: string }> };

const CONTACT_STATUSES = ["pending", "open", "in_review", "completed", "cancelled"];

export async function GET(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "contacts");
  if (!user) return deny;

  const { id } = await params;
  const contact = await prisma.contactRequest.findUnique({ where: { id: Number(id) } });
  if (!contact) return notFound();
  const logs = await statusLogsFor("contact", contact.id);
  return NextResponse.json({
    ...serializeContact(contact),
    status_logs: logs.map(serializeStatusLog),
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "contacts");
  if (!user) return deny;

  const { id } = await params;
  const existing = await prisma.contactRequest.findUnique({
    where: { id: Number(id) },
  });
  if (!existing) return notFound();

  const payload = (await req.json().catch(() => null)) as {
    status?: string;
    cancelled_reason?: string | null;
  } | null;
  if (!payload) return badRequest({ detail: "Invalid request body." });

  const status = typeof payload.status === "string" ? payload.status : existing.status;
  if (!CONTACT_STATUSES.includes(status)) {
    return badRequest({ status: [`Status must be one of: ${CONTACT_STATUSES.join(", ")}.`] });
  }
  const statusChanged = status !== existing.status;
  const reason =
    typeof payload.cancelled_reason === "string" ? payload.cancelled_reason.trim() : "";
  if (statusChanged && status === "cancelled" && !reason) {
    return badRequest({ cancelled_reason: ["A cancellation reason is required."] });
  }

  const contact = await prisma.$transaction(async (tx) => {
    if (statusChanged) {
      await logStatusChange(tx, {
        entityType: "contact",
        entityId: existing.id,
        fromStatus: existing.status,
        toStatus: status,
        reason: status === "cancelled" ? reason : null,
        actor: { type: "admin", id: user.id, name: actorName(user) },
      });
    }
    return tx.contactRequest.update({
      where: { id: existing.id },
      data: {
        status,
        cancelledReason:
          status === "cancelled" ? reason || existing.cancelledReason : null,
      },
    });
  });
  return NextResponse.json(serializeContact(contact));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "contacts");
  if (!user) return deny;

  const { id } = await params;
  const existing = await prisma.contactRequest.findUnique({ where: { id: Number(id) } });
  if (!existing) return notFound();

  await prisma.$transaction([
    prisma.statusLog.deleteMany({ where: { entityType: "contact", entityId: existing.id } }),
    prisma.contactRequest.delete({ where: { id: existing.id } }),
  ]);
  return new NextResponse(null, { status: 204 });
}
