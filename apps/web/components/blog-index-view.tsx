"use client";

import { motion } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import type { BlogCardData } from "@/lib/blog";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

const BlogIndexView = ({ blogs }: { blogs: BlogCardData[] }) => {
  return (
    <div className="min-h-screen bg-background text-[#2A2118] flex flex-col">
        <Navbar />
      {/* Hero Section */}
      <section className="relative h-40 sm:h-44 md:h-52 w-full overflow-hidden mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <p className="eyebrow mb-3">The journal</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-foreground mb-4 leading-[1.1]">
              Travel <span className="italic text-brand">Journal</span>
            </h1>
            <div aria-hidden="true" className="gold-rule w-28 mx-auto mb-4" />
            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Ticket tips, itinerary ideas, and local insights to help you
              explore Italy smoothly—without wasting time in long lines.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Blog Grid */}
      <section className="pb-20 ">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {blogs.length === 0 && (
            <p className="text-center text-muted-foreground py-12">
              New stories are on their way — check back soon.
            </p>
          )}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {blogs.map((blog) => (
              <motion.article
                key={blog.slug}
                variants={itemVariants}
                className="group bg-card rounded-2xl overflow-hidden border border-gold/20 shadow-warm hover:shadow-warm-lg hover:border-gold/40 hover:-translate-y-1 transition-all duration-300"
              >
                {/* Image */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={blog.image}
                    alt={blog.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-espresso/10 via-40% to-transparent" />
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-espresso/85 border border-gold/50 text-white text-[11px] font-semibold uppercase tracking-[0.12em] rounded-full backdrop-blur">
                      {blog.category}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-[0.15em] mb-3">
                    <Calendar className="w-3.5 h-3.5 text-gold" />
                    <span>{blog.date}</span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold leading-snug text-foreground mb-3 group-hover:text-brand transition-colors duration-300">
                    {blog.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-4 line-clamp-3">
                    {blog.excerpt}
                  </p>
                  <Link
                    href={`/blog/${blog.slug}`}
                    className="inline-flex items-center gap-2 text-brand font-medium text-sm hover:gap-3 transition-all duration-300"
                  >
                    Read More <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default BlogIndexView;