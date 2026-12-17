import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import { hashPassword } from "@iconic/db/auth";
import { serializeUser, paginated } from "@iconic/db/serialize";
import { normalizeScopes, defaultScopes } from "@iconic/db/permissions";
import { guard, badRequest, pageParam } from "../../_lib/helpers";

const PAGE_SIZE = 100;
const STAFF_ROLES = ["admin", "moderator"];

export async function GET(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;

  const page = pageParam(req);
  // The super admin (full-access owner accounts) is never listed: only the
  // scoped admins it manages appear in Admin Management.
  const where = { role: { in: STAFF_ROLES }, scopes: { not: null } };
  const [count, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { id: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return NextResponse.json(
    paginated(users.map(serializeUser), count, page, PAGE_SIZE)
  );
}

export async function POST(req: Request) {
  const { user, deny } = await guard(req, "owner");
  if (!user) return deny;

  const payload = (await req.json().catch(() => null)) as {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string | null;
    password?: string;
    scopes?: unknown;
  } | null;
  if (!payload) return badRequest({ detail: "Invalid request body." });

  const errors: Record<string, string[]> = {};
  if (!payload.first_name) errors.first_name = ["This field is required."];
  if (!payload.last_name) errors.last_name = ["This field is required."];
  if (!payload.email) errors.email = ["This field is required."];
  if (!payload.password) errors.password = ["This field is required."];
  if (Object.keys(errors).length) return badRequest(errors);

  const email = payload.email!.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return badRequest({ email: ["A user with this email already exists."] });
  }

  // New accounts are always Admins limited to the chosen scopes
  // (Read + Write on every topic unless specified).
  const scopes = payload.scopes ? normalizeScopes(payload.scopes) : defaultScopes();

  const created = await prisma.user.create({
    data: {
      firstName: payload.first_name!,
      lastName: payload.last_name!,
      email,
      phone: payload.phone || null,
      passwordHash: await hashPassword(payload.password!),
      role: "admin",
      scopes: JSON.stringify(scopes),
    },
  });
  return NextResponse.json(serializeUser(created), { status: 201 });
}
