"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Calendar, FileText, ImageIcon, Sparkles } from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import {
  useLiveBlogs,
  useLiveCopy,
} from "@/components/providers/LiveDataProvider";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";
import { cn } from "@/lib/utils/format";
import type { BlogPost } from "@/types/database";

function formatBlogDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "2026";
  }
}

export function BlogsShowcase({ initialBlogs }: { initialBlogs: BlogPost[] }) {
  const blogs = useLiveBlogs(initialBlogs);
  const copy = useLiveCopy();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(blogs.map((b) => b.category.trim()).filter(Boolean))
    );
    return ["All", ...unique];
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    if (selectedCategory === "All") return blogs;
    return blogs.filter((b) => b.category === selectedCategory);
  }, [blogs, selectedCategory]);

  const leadBlog = useMemo(() => {
    if (filteredBlogs.length === 0) return null;
    return filteredBlogs.find((b) => b.is_featured) ?? filteredBlogs[0];
  }, [filteredBlogs]);

  const restBlogs = useMemo(() => {
    if (!leadBlog) return [];
    return filteredBlogs.filter((b) => b.id !== leadBlog.id);
  }, [filteredBlogs, leadBlog]);

  return (
    <div className="pt-24 sm:pt-32 lg:pt-36 pb-12 sm:pb-16">
      {/* Editorial Hero Header */}
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal immediate>
            <span className="vv-tag inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#0284C7]" />
              {copy.blogs_tag}
            </span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={`${copy.blogs_title_line1}\n${copy.blogs_title_line2}`}
              highlightWords={["Builder", "Perspectives"]}
              className="text-[38px] sm:text-[54px] lg:text-[66px] font-medium leading-[1.05] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.18}>
              <p className="mt-5 text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
                {copy.blogs_subtitle}
              </p>
            </ScrollReveal>
          </div>
        </div>

        {/* Animated Category Pills */}
        {categories.length > 1 && (
          <div className="mt-10 flex flex-wrap items-center gap-2.5 pb-6 border-b border-[#E2E8F0]">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "relative px-4 py-2 rounded-full text-sm font-medium transition-colors",
                    active
                      ? "text-[#090D12]"
                      : "text-[#737373] hover:text-[#111111] bg-[#F4F7FA]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="blog-cat-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#38BDF8] -z-10"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Empty State */}
      {filteredBlogs.length === 0 ? (
        <section className="vv-wrap mt-12">
          <div className="rounded-[28px] border border-[#E2E8F0] bg-[#F4F7FA] p-12 text-center space-y-3">
            <FileText className="h-9 w-9 text-[#0284C7] mx-auto" />
            <h2 className="text-2xl font-medium text-[#111111]">
              {copy.blogs_empty_title}
            </h2>
            <p className="text-sm text-[#737373] max-w-md mx-auto">
              {copy.blogs_empty_subtitle}
            </p>
            <div className="pt-2">
              <Link
                href="/properties"
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors"
              >
                Explore Our Properties
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Lead Editorial Feature Card */}
          {leadBlog && (
            <section className="vv-wrap mt-10">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  href={`/blogs/${leadBlog.slug}`}
                  className={cn(
                    "group block rounded-[32px] overflow-hidden border transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(9,13,18,0.1)]",
                    leadBlog.images.length > 0
                      ? "bg-[#090D12] text-white border-[#090D12]"
                      : "bg-gradient-to-br from-[#090D12] via-[#111827] to-[#0c2238] text-white border-[#1E293B]"
                  )}
                >
                  <div
                    className={cn(
                      "grid gap-0 items-stretch",
                      leadBlog.images.length > 0
                        ? "grid-cols-1 lg:grid-cols-[1.15fr_1fr]"
                        : "grid-cols-1"
                    )}
                  >
                    {leadBlog.images.length > 0 && (
                      <div className="relative min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] overflow-hidden">
                        <Image
                          src={leadBlog.images[0]}
                          alt={leadBlog.title}
                          fill
                          priority
                          unoptimized={shouldBypassImageOptimizer(
                            leadBlog.images[0]
                          )}
                          sizes="(max-width: 1024px) 100vw, 55vw"
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#090D12]/40 hidden lg:block" />
                        {leadBlog.images.length > 1 && (
                          <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md text-white px-3 py-1 text-xs font-medium">
                            <ImageIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
                            {leadBlog.images.length} Photos
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-7 sm:p-10 lg:p-14 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-medium uppercase tracking-[0.14em] text-[#38BDF8]">
                          <span>Featured Story</span>
                          <span className="text-white/30">·</span>
                          <span className="text-white/75">{leadBlog.category}</span>
                        </div>
                        <h2 className="mt-5 text-[28px] sm:text-[36px] lg:text-[42px] font-medium leading-[1.1] tracking-[-0.025em] text-white group-hover:text-[#38BDF8] transition-colors">
                          {leadBlog.title}
                        </h2>
                        <p className="mt-4 text-[16px] leading-[1.7] text-white/75 line-clamp-4">
                          {leadBlog.excerpt}
                        </p>
                      </div>

                      <div className="mt-8 pt-6 border-t border-white/15 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-xs text-white/65">
                          <Calendar className="h-3.5 w-3.5 text-[#38BDF8]" />
                          <span>
                            {formatBlogDate(
                              leadBlog.published_at || leadBlog.created_at
                            )}
                          </span>
                          <span className="text-white/30">·</span>
                          <span>{leadBlog.author_name}</span>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-2 text-xs font-semibold transition-transform duration-300 group-hover:translate-x-1">
                          Read Article
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            </section>
          )}

          {/* Editorial Asymmetric Articles Grid */}
          {restBlogs.length > 0 && (
            <section className="vv-wrap mt-12">
              <AnimatePresence mode="popLayout">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {restBlogs.map((blog, idx) => {
                    const hasPhoto = blog.images.length > 0;
                    return (
                      <motion.div
                        key={blog.id}
                        layout
                        initial={{ opacity: 0, y: 28 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{
                          duration: 0.5,
                          delay: Math.min(idx * 0.07, 0.35),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <Link
                          href={`/blogs/${blog.slug}`}
                          className="group h-full flex flex-col justify-between rounded-[28px] border border-[#E2E8F0] bg-white overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#38BDF8] hover:shadow-[0_20px_50px_rgba(9,13,18,0.08)]"
                        >
                          {hasPhoto ? (
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F7FA]">
                              <Image
                                src={blog.images[0]}
                                alt={blog.title}
                                fill
                                unoptimized={shouldBypassImageOptimizer(
                                  blog.images[0]
                                )}
                                sizes="(max-width: 768px) 100vw, 33vw"
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                              {blog.images.length > 1 && (
                                <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md text-white px-2.5 py-1 text-[11px] font-medium">
                                  <ImageIcon className="h-3 w-3 text-[#38BDF8]" />
                                  {blog.images.length}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="px-7 pt-7 pb-0">
                              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4 text-xs font-medium uppercase tracking-[0.14em] text-[#0284C7]">
                                <span>Editorial Note</span>
                                <span>{String(idx + 2).padStart(2, "0")}.</span>
                              </div>
                            </div>
                          )}

                          <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#0284C7]">
                                <span>{blog.category}</span>
                              </div>
                              <h3 className="mt-3 text-[22px] font-medium leading-[1.2] tracking-[-0.02em] text-[#111111] group-hover:text-[#0284C7] transition-colors">
                                {blog.title}
                              </h3>
                              <p className="mt-3 text-[15px] leading-[1.65] text-[#737373] line-clamp-3">
                                {blog.excerpt}
                              </p>
                            </div>

                            <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#737373]">
                              <span>
                                {formatBlogDate(blog.published_at || blog.created_at)}
                              </span>
                              <span className="inline-flex items-center gap-1 font-medium text-[#111111] group-hover:text-[#0284C7] transition-colors">
                                Read more
                                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:rotate-45" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </AnimatePresence>
            </section>
          )}
        </>
      )}
    </div>
  );
}
