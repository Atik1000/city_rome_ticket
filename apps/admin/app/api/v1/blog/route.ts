import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import type { Prisma } from "@iconic/db";
import { serializeBlog, paginated, PAGE_SIZE } from "@iconic/db/serialize";
import {
  admin,
  unauthorized,
  badRequest,
  pageParam,
  searchParam,
} from "../_lib/helpers";
import { blogDataFromPayload, slugify, uniqueSlug } from "../_lib/blog";

export async function GET(req: Request) {
  const user = await admin(req);
  if (!user) return unauthorized();

  const page = pageParam(req);
  const search = searchParam(req);
  const status = new URL(req.url).searchParams.get("status");

  const where: Prisma.BlogWhereInput = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search } },
            { slug: { contains: search } },
            { category: { contains: search } },
            { author: { contains: search } },
          ],
        }
      : {}),
  };

  const [count, blogs] = await Promise.all([
    prisma.blog.count({ where }),
    prisma.blog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return NextResponse.json(
    paginated(blogs.map(serializeBlog), count, page, PAGE_SIZE)
  );
}

export async function POST(req: Request) {
  const user = await admin(req);
  if (!user) return unauthorized();

  const payload = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) return badRequest({ detail: "Invalid request body." });

  const { data, errors } = blogDataFromPayload(payload);
  if (!data.title && !errors.title) errors.title = ["This field is required."];

  const requested = typeof payload.slug === "string" ? slugify(payload.slug) : "";
  if (requested && (await prisma.blog.findUnique({ where: { slug: requested } }))) {
    errors.slug = ["blog with this slug already exists."];
  }
  if (Object.keys(errors).length) return badRequest(errors);

  const title = data.title as string;
  const blog = await prisma.blog.create({
    data: {
      ...(data as Prisma.BlogCreateInput),
      title,
      slug: requested || (await uniqueSlug(slugify(title))),
      publishedAt: data.status === "published" ? new Date() : null,
    },
  });
  return NextResponse.json(serializeBlog(blog), { status: 201 });
}
