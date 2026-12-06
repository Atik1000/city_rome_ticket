import { cache } from "react"
import { prisma } from "@iconic/db"

/** Title and description of a live tour, for the page's SEO tags. */
export const getTourSeo = cache(async (id: string) => {
  const tourId = Number(id)
  if (!Number.isInteger(tourId)) return null
  try {
    return await prisma.tour.findFirst({
      where: { id: tourId, status: "published", isActive: true },
      select: { id: true, title: true, description: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    })
  } catch (error) {
    // SEO tags must never take the page down; fall back to the section defaults.
    console.error("tour-seo: could not load tour", error)
    return null
  }
})

/** Collapse whitespace and trim to a search-snippet length. */
export function metaDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim()
  if (clean.length <= max) return clean
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…"
}
