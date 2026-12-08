// Audit trail for booking and contact request status changes.
import { prisma, type Prisma } from "./index";

type Db = Prisma.TransactionClient | typeof prisma;

export type StatusEntity = "booking" | "contact";

export interface StatusActor {
  type: "admin" | "customer";
  id?: number | null;
  name: string;
}

export const actorName = (u: { firstName: string; lastName: string; email: string }) =>
  `${u.firstName} ${u.lastName}`.trim() || u.email;

export async function logStatusChange(
  db: Db,
  entry: {
    entityType: StatusEntity;
    entityId: number;
    fromStatus: string | null;
    toStatus: string;
    reason?: string | null;
    actor: StatusActor;
  }
) {
  await db.statusLog.create({
    data: {
      entityType: entry.entityType,
      entityId: entry.entityId,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      reason: entry.reason?.trim() || null,
      actorType: entry.actor.type,
      actorId: entry.actor.id ?? null,
      actorName: entry.actor.name,
    },
  });
}

export function statusLogsFor(entityType: StatusEntity, entityId: number) {
  return prisma.statusLog.findMany({
    where: { entityType, entityId },
    orderBy: { id: "desc" },
  });
}
