"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  User2,
} from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { useLiveBlogs } from "@/components/providers/LiveDataProvider";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";
import type { BlogPost } from "@/types/database";

function formatLongDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "2026";
  }
}

export function BlogDetailView({
  initialBlog,
  initialAllBlogs,
}: {
  initialBlog: BlogPost;
  initialAllBlogs: BlogPost[];
}) {
  const allBlogs = useLiveBlogs(initialAllBlogs);
  const blog =
    allBlogs.find(
      (b) => b.id === initialBlog.id || b.slug === initialBlog.slug
    ) ?? initialBlog;

  const images = (blog.images ?? []).filter(Boolean).slice(0, 5);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const safeImgIdx = images.length > 0 ? activeImgIdx % images.length : 0;

  const related = allBlogs.filter((b) => b.id !== blog.id).slice(0, 3);
  const paragraphs = blog.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="pt-28 sm:pt-36 pb-20">
      <div className="vv-wrap max-w-5xl">
        {/* Back Breadcrumb */}
        <Link
          href="/blogs"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#737373] hover:text-[#0284C7] transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Developer Journal</span>
        </Link>

        {/* Article Header */}
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium uppercase tracking-[0.14em]">
            <span className="rounded-full bg-[#E0F2FE] text-[#0284C7] px-3.5 py-1.5">
              {blog.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#737373]">
              <Calendar className="h-3.5 w-3.5 text-[#0284C7]" />
              {formatLongDate(blog.published_at || blog.created_at)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#737373]">
              <User2 className="h-3.5 w-3.5 text-[#0284C7]" />
              {blog.author_name}
            </span>
          </div>

          <TextReveal
            as="h1"
            immediate
            text={blog.title}
            className="mt-5 text-[34px] sm:text-[48px] lg:text-[58px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
          />

          {blog.excerpt && (
            <p className="mt-5 text-[18px] sm:text-[20px] leading-[1.6] text-[#737373]">
              {blog.excerpt}
            </p>
          )}
        </motion.header>

        {/* Optional Multi-Photo Gallery (0 to 5 images) */}
        {images.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mt-10 space-y-4"
          >
            <div className="relative aspect-[16/9] w-full rounded-[28px] overflow-hidden border border-[#E2E8F0] bg-[#090D12]">
              <Image
                src={images[safeImgIdx]}
                alt={`${blog.title} - Photo ${safeImgIdx + 1}`}
                fill
                priority
                unoptimized={shouldBypassImageOptimizer(images[safeImgIdx])}
                sizes="(max-width: 1024px) 100vw, 960px"
                className="object-cover"
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setActiveImgIdx(
                        (prev) => (prev - 1 + images.length) % images.length
                      )
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow-md hover:bg-[#38BDF8] transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setActiveImgIdx((prev) => (prev + 1) % images.length)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow-md hover:bg-[#38BDF8] transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <span className="absolute bottom-4 right-4 rounded-full bg-black/65 backdrop-blur-md text-white px-3 py-1 text-xs font-medium">
                    {safeImgIdx + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`relative aspect-[16/10] rounded-2xl overflow-hidden border-2 transition-all ${
                      idx === safeImgIdx
                        ? "border-[#0284C7] ring-2 ring-[#38BDF8]/40"
                        : "border-[#E2E8F0] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={imgUrl}
                      alt={`${blog.title} thumbnail ${idx + 1}`}
                      fill
                      unoptimized={shouldBypassImageOptimizer(imgUrl)}
                      sizes="180px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.section>
        )}

        {/* Article Body Copy */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-10 pt-10 border-t border-[#E2E8F0] space-y-6 text-[17px] sm:text-[18px] leading-[1.8] text-[#111111]/90"
        >
          {paragraphs.map((para, i) => (
            <p key={i} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </motion.div>

        {/* Bottom CTA Band */}
        <div className="mt-14 rounded-[28px] bg-[#090D12] text-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#38BDF8]">
              V.V Properties · Real Estate Developer &amp; Builder
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-medium tracking-[-0.02em]">
              Explore Our Active Coimbatore Projects
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/properties"
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-3 text-sm font-medium transition-colors"
            >
              View Our Projects
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 hover:border-[#38BDF8] text-white px-6 py-3 text-sm font-medium transition-colors"
            >
              Contact Team
            </Link>
          </div>
        </div>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E2E8F0]">
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#111111] mb-6">
              More from V.V Properties
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/blogs/${item.slug}`}
                  className="group rounded-[24px] border border-[#E2E8F0] bg-[#F4F7FA] p-6 hover:border-[#38BDF8] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#0284C7]">
                      {item.category}
                    </p>
                    <h3 className="mt-2 text-lg font-medium text-[#111111] group-hover:text-[#0284C7] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#737373] line-clamp-2">
                      {item.excerpt}
                    </p>
                  </div>
                  <p className="mt-4 text-xs font-medium text-[#111111] inline-flex items-center gap-1">
                    Read article
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
