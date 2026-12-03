import { prisma } from "@iconic/db";
import { serializeTour, paginated, PAGE_SIZE } from "@iconic/db/serialize";
import { json, pageParam } from "../../_lib/helpers";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const page = pageParam(url);
  const search = url.searchParams.get("search");
  const num = (key: string) => {
    const raw = url.searchParams.get(key);
    if (raw === null || raw === "") return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  const where: Record<string, unknown> = {
    status: "published",
    isActive: true,
  };
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
    ];
  }
  // Duration filter in hours: a tour matches when its min-max range overlaps the
  // requested one (a tour with a single value counts as that exact duration).
  const durMin = num("duration_hours_min");
  const durMax = num("duration_hours_max");
  const durationFilters: Record<string, unknown>[] = [];
  if (durMin !== undefined) {
    durationFilters.push({
      OR: [
        { durationHoursMax: { gte: durMin } },
        { durationHoursMax: null, durationHoursMin: { gte: durMin } },
      ],
    });
  }
  if (durMax !== undefined) {
    durationFilters.push({
      OR: [
        { durationHoursMin: { lte: durMax } },
        { durationHoursMin: null, durationHoursMax: { lte: durMax } },
      ],
    });
  }
  if (durationFilters.length > 0) where.AND = durationFilters;
  const priceMin = num("price_adult_min");
  const priceMax = num("price_adult_max");
  if (priceMin !== undefined || priceMax !== undefined) {
    where.priceAdult = {
      ...(priceMin !== undefined ? { gte: priceMin } : {}),
      ...(priceMax !== undefined ? { lte: priceMax } : {}),
    };
  }

  const [count, tours] = await Promise.all([
    prisma.tour.count({ where }),
    prisma.tour.findMany({
      where,
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        locations: true,
      },
      orderBy: { id: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return json(paginated(tours.map(serializeTour), count, page, PAGE_SIZE));
}
