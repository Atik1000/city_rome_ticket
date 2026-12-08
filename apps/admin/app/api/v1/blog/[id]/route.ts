import { NextResponse } from "next/server";
import { prisma } from "@iconic/db";
import { serializeBlog } from "@iconic/db/serialize";
import { guard, badRequest, notFound } from "../../_lib/helpers";
import { blogDataFromPayload, slugify } from "../../_lib/blog";

type Ctx = { params: Promise<{ id: string }> };

async function findBlog(id: string) {
  const n = Number(id);
  if (!Number.isInteger(n)) return null;
  return prisma.blog.findUnique({ where: { id: n } });
}

export async function GET(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "blogs");
  if (!user) return deny;

  const blog = await findBlog((await params).id);
  if (!blog) return notFound();
  return NextResponse.json(serializeBlog(blog));
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "blogs");
  if (!user) return deny;

  const existing = await findBlog((await params).id);
  if (!existing) return notFound();

  const payload = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) return badRequest({ detail: "Invalid request body." });

  const { data, errors } = blogDataFromPayload(payload);

  if ("slug" in payload) {
    const slug = typeof payload.slug === "string" ? slugify(payload.slug) : "";
    if (!slug) {
      errors.slug = ["This field may not be blank."];
    } else if (slug !== existing.slug) {
      const clash = await prisma.blog.findUnique({ where: { slug } });
      if (clash) errors.slug = ["blog with this slug already exists."];
      else data.slug = slug;
    }
  }
  if (Object.keys(errors).length) return badRequest(errors);

  // publishedAt records the first publish; later edits or unpublishing keep it.
  if (data.status === "published" && !existing.publishedAt) {
    data.publishedAt = new Date();
  }

  const blog = await prisma.blog.update({ where: { id: existing.id }, data });
  return NextResponse.json(serializeBlog(blog));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { user, deny } = await guard(req, "blogs");
  if (!user) return deny;

  const existing = await findBlog((await params).id);
  if (!existing) return notFound();

  await prisma.blog.delete({ where: { id: existing.id } });
  return new NextResponse(null, { status: 204 });
}
