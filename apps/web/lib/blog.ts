import { cache } from "react";
import { prisma } from "@iconic/db";
import type { Blog } from "@iconic/db";

/** Card fields for the blog listings, serializable for client components. */
export interface BlogCardData {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  date: string;
}

export function formatBlogDate(date: Date | null): string {
  if (!date) return "";
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function readingMinutes(markdown: string): number {
  const words = markdown.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function toBlogCard(b: Blog): BlogCardData {
  return {
    slug: b.slug,
    title: b.title,
    excerpt: b.excerpt,
    image: b.coverImage,
    category: b.category,
    date: formatBlogDate(b.publishedAt),
  };
}

export async function getPublishedBlogs(take?: number): Promise<Blog[]> {
  return prisma.blog.findMany({
    where: { status: "published" },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take,
  });
}

// Cached per request so generateMetadata and the page share one query.
export const getPublishedBlog = cache(async (slug: string): Promise<Blog | null> => {
  const blog = await prisma.blog.findUnique({ where: { slug } });
  return blog?.status === "published" ? blog : null;
});
