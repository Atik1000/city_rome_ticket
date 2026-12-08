import { prisma } from "@iconic/db";
import { serializeTimeSlot, paginated } from "@iconic/db/serialize";
import { refreshCartHolds } from "@iconic/db/inventory";
import { json } from "../../../../../_lib/helpers";

const ALL = 1000;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ dateId: string }> }
) {
  const { dateId } = await params;
  const id = Number(dateId);
  // Lapsed cart holds go back on sale before anyone sees the numbers.
  await refreshCartHolds();

  const slots = await prisma.timeSlot.findMany({
    // Paused slots (and every slot of a paused date) are hidden; sold-out ones
    // are still listed so the page can show them as sold out.
    where: {
      tourDateId: Number.isFinite(id) ? id : -1,
      isActive: true,
      tourDate: { isActive: true },
    },
    orderBy: { startTime: "asc" },
    take: ALL,
  });

  return json(paginated(slots.map(serializeTimeSlot), slots.length, 1, ALL));
}
