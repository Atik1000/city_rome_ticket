import { prisma } from "@iconic/db";
import type { Prisma } from "@iconic/db";

export const BLOG_STATUSES = ["draft", "published"] as const;

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** `base`, or `base-2`, `base-3`… — the first slug no other blog uses. */
export async function uniqueSlug(base: string, excludeId?: number): Promise<string> {
  const root = base || "post";
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    const clash = await prisma.blog.findUnique({ where: { slug: candidate } });
    if (!clash || clash.id === excludeId) return candidate;
  }
}

/**
 * Maps the snake_case payload onto Prisma's Blog fields and collects field
 * errors. Only keys present in the payload are included, so it serves both
 * POST and PATCH. Slug and publishedAt are resolved by the caller.
 */
export function blogDataFromPayload(p: Record<string, unknown>) {
  const data: Prisma.BlogUpdateInput = {};
  const errors: Record<string, string[]> = {};

  if ("title" in p) {
    if (typeof p.title !== "string" || !p.title.trim()) {
      errors.title = ["This field may not be blank."];
    } else {
      data.title = p.title.trim();
    }
  }
  for (const [key, field] of [
    ["excerpt", "excerpt"],
    ["content", "content"],
    ["cover_image", "coverImage"],
    ["author", "author"],
    ["category", "category"],
  ] as const) {
    if (!(key in p)) continue;
    const v = p[key] ?? "";
    if (typeof v !== "string") errors[key] = ["Not a valid string."];
    else data[field] = key === "content" ? v : v.trim();
  }
  if ("status" in p) {
    if (!BLOG_STATUSES.includes(p.status as (typeof BLOG_STATUSES)[number])) {
      errors.status = [`"${String(p.status)}" is not a valid choice.`];
    } else {
      data.status = p.status as string;
    }
  }

  return { data, errors };
}
