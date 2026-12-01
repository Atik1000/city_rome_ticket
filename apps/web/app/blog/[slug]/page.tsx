import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogPostView from "@/components/blog-post-view";
import BlogMarkdown from "@/components/blog-markdown";
import { getPublishedBlog, formatBlogDate, readingMinutes } from "@/lib/blog";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const blog = await getPublishedBlog((await params).slug);
  if (!blog) return {};
  return {
    title: `${blog.title} | Iconic Rome Tickets`,
    description: blog.excerpt || undefined,
    alternates: { canonical: `/blog/${blog.slug}` },
    openGraph: {
      title: blog.title,
      description: blog.excerpt || undefined,
      type: "article",
      images: blog.coverImage ? [blog.coverImage] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const blog = await getPublishedBlog((await params).slug);
  if (!blog) notFound();

  return (
    <BlogPostView
      title={blog.title}
      image={blog.coverImage}
      author={blog.author}
      date={formatBlogDate(blog.publishedAt)}
      minutes={readingMinutes(blog.content)}
    >
      <BlogMarkdown content={blog.content} />
    </BlogPostView>
  );
}
