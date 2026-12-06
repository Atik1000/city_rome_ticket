import type { Metadata } from "next";
import BlogIndexView from "@/components/blog-index-view";
import { getPublishedBlogs, toBlogCard } from "@/lib/blog";

// Posts are managed in the admin panel and read from the database at request time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rome Travel Blog: Tips, Guides & Itineraries | Iconic Rome Tours",
  description:
    "Ticket tips, itinerary ideas, and local insights to help you explore Rome and Italy without wasting time in long lines.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndex() {
  const blogs = await getPublishedBlogs();
  return <BlogIndexView blogs={blogs.map(toBlogCard)} />;
}
