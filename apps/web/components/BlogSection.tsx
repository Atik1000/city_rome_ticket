import BlogSectionView from "@/components/blog-section-view";
import { getPublishedBlogs, toBlogCard } from "@/lib/blog";

const BlogSection = async () => {
  const blogs = await getPublishedBlogs(3);
  if (blogs.length === 0) return null;
  return <BlogSectionView blogs={blogs.map(toBlogCard)} />;
};

export default BlogSection;
