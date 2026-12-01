"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";

interface BlogPostViewProps {
  title: string;
  image: string;
  author: string;
  date: string;
  minutes: number;
  /** The rendered Markdown body. */
  children: ReactNode;
}

const BlogPostView = ({ title, image, author, date, minutes, children }: BlogPostViewProps) => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        {/* Hero */}
        {image && (
          <section className="relative h-[50vh] md:h-[60vh] overflow-hidden">
            <img src={image} alt={title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-espresso/30 via-transparent to-espresso/70" />
            <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
          </section>
        )}

        {/* Content */}
        <section className={`py-10 bg-background ${image ? "" : "mt-20"}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">

              {/* Main */}
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-8"
              >
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] leading-[1.12] font-semibold mb-4">
                  {title}
                </h1>

                <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
                  {author && (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gold" />
                      <span>{author}</span>
                    </div>
                  )}
                  {date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gold" />
                      <span>{date}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gold" />
                    <span>{minutes} min read</span>
                  </div>
                </div>

                <div className="max-w-none mt-10">{children}</div>

                {/* Back */}
                <div className="mt-12 pt-8 border-t border-gold/25">
                  <Link href="/blog">
                    <Button variant="outline" className="gap-2">
                      <ArrowLeft className="w-4 h-4" />
                      Back to Journal
                    </Button>
                  </Link>
                </div>
              </motion.article>

              {/* Sidebar */}
              <motion.aside
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="lg:col-span-4"
              >
                <div className="lg:sticky lg:top-28 space-y-8">

                  {author && (
                    <div className="bg-card rounded-2xl p-6 border border-gold/20 shadow-warm">
                      <h3 className="text-lg font-semibold mb-4">About the Author</h3>
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-cream ring-1 ring-gold/30 rounded-full flex items-center justify-center">
                          <User className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-semibold">{author}</p>
                          <p className="text-sm text-muted-foreground">Rome Travel Experts</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-espresso border border-gold/30 rounded-2xl p-6 text-center shadow-warm-lg">
                    <h3 className="text-xl font-semibold text-white mb-3">
                      Plan Your Rome Trip
                    </h3>
                    <p className="text-white/70 text-sm mb-4">
                      Book tickets and tours to skip the lines and save time.
                    </p>
                    <Link href="/tour">
                      <Button variant="secondary" className="w-full">
                        Browse Tickets
                      </Button>
                    </Link>
                  </div>

                </div>
              </motion.aside>

            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default BlogPostView;
