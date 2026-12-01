// app/sitemap.ts
import type { MetadataRoute } from "next";
import { API_BASE_URL } from "@/services/authService";
import { getPublishedBlogs } from "@/lib/blog";

const baseUrl = "https://iconicrometours.com";

// Rendered per request: blog posts come from the database, which only exists at
// runtime. The tour API response is still cached for an hour.
export const dynamic = "force-dynamic";
const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];
type ChangeFrequency = Entry["changeFrequency"];

const staticPages: { path: string; priority: number; changeFrequency: ChangeFrequency }[] = [
  { path: "", priority: 1.0, changeFrequency: "daily" },
  { path: "/tour", priority: 0.9, changeFrequency: "daily" },
  { path: "/about-us", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms-and-conditions", priority: 0.3, changeFrequency: "yearly" },
  { path: "/legal-notice", priority: 0.3, changeFrequency: "yearly" },
];

/**
 * Walk the paginated tour API so every live tour detail page is listed.
 * A failure here must not break the build, so it degrades to the static pages.
 */
async function getTourEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  try {
    // Hard page cap so a misbehaving `next` link can't spin forever.
    for (let page = 1; page <= 50; page++) {
      const response = await fetch(`${API_BASE_URL}/tour/plan/?page=${page}`, {
        headers: { "Content-Type": "application/json" },
        next: { revalidate },
      });
      if (!response.ok) break;

      const data = await response.json();
      const results = Array.isArray(data?.results) ? data.results : [];

      for (const tour of results) {
        if (tour?.id == null) continue;
        if (tour.is_active === false) continue;

        entries.push({
          url: `${baseUrl}/tour/${tour.id}`,
          lastModified: tour.updated_at ? new Date(tour.updated_at) : new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }

      if (!data?.next || results.length === 0) break;
    }
  } catch (error) {
    console.error("sitemap: could not load tours, falling back to static pages", error);
  }

  return entries;
}

/** Published blog posts; a database failure must not break the sitemap. */
async function getBlogEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const blogs = await getPublishedBlogs();
    return blogs.map((blog) => ({
      url: `${baseUrl}/blog/${blog.slug}`,
      lastModified: blog.updatedAt,
      changeFrequency: "monthly",
      priority: 0.6,
    }));
  } catch (error) {
    console.error("sitemap: could not load blog posts", error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = staticPages.map((page) => ({
    url: `${baseUrl}${page.path}`,
    lastModified: now,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  return [...staticEntries, ...(await getBlogEntries()), ...(await getTourEntries())];
}
