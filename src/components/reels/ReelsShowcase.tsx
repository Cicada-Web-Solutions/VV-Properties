"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Play,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { REEL_CATEGORIES, type Reel } from "@/types/database";
import { cn } from "@/lib/utils/format";
import { ReelPlayerModal } from "./ReelPlayerModal";

interface ReelsShowcaseProps {
  reels: Reel[];
  instagramUrl?: string;
  instagramHandle?: string;
  mode?: "carousel" | "grid";
  showHeader?: boolean;
  headingAs?: "h1" | "h2";
}

export function ReelsShowcase({
  reels,
  instagramUrl,
  instagramHandle = "@v.v_properties",
  mode = "carousel",
  showHeader = true,
  headingAs: HeadingTag = "h2",
}: ReelsShowcaseProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const filteredReels =
    mode === "grid" && selectedCategory !== "All"
      ? reels.filter((r) => r.category === selectedCategory)
      : reels;

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "center",
    loop: filteredReels.length > 2,
    skipSnaps: false,
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setActiveSlide(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <div className="w-full">
      {showHeader && (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="vv-tag vv-tag-dark">REELS &amp; VIDEO TOURS</span>
            <HeadingTag className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-white">
              See More. <span className="text-[#38BDF8]">Explore Better.</span>
            </HeadingTag>
            <p className="mt-3 text-[16px] sm:text-[17px] text-white/70 max-w-xl">
              Take a closer look at our properties, locations and latest
              updates across Coimbatore.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {mode === "carousel" && filteredReels.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => emblaApi?.scrollPrev()}
                  aria-label="Previous video tour"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => emblaApi?.scrollNext()}
                  aria-label="Next video tour"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}

            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] text-white px-6 py-3 text-sm font-medium shadow-lg hover:opacity-95 transition-opacity"
              >
                <InstagramIcon className="h-4 w-4" />
                <span>Follow {instagramHandle || "on Instagram"}</span>
              </a>
            ) : (
              <Link
                href="/reels"
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-3 text-sm font-medium transition-colors"
              >
                <InstagramIcon className="h-4 w-4" />
                <span>Explore All Video Tours</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Category Filter Bar for Grid Mode (/reels page) */}
      {mode === "grid" && (
        <div className="flex flex-wrap items-center gap-2.5 mb-8">
          {["All", ...REEL_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium transition-all",
                  active
                    ? "bg-[#38BDF8] text-[#090D12]"
                    : "bg-white/8 text-white/75 border border-white/15 hover:border-[#38BDF8]/60 hover:text-white"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Carousel Layout (Homepage) vs Grid Layout (/reels page) */}
      {mode === "carousel" ? (
        <div>
          <div className="overflow-hidden py-2" ref={emblaRef}>
            <div className="flex -ml-4">
              {filteredReels.map((reel, idx) => {
                const isCenter = idx === activeSlide;
                return (
                  <div
                    key={reel.id}
                    className="pl-4 flex-[0_0_78%] sm:flex-[0_0_46%] md:flex-[0_0_34%] lg:flex-[0_0_27%]"
                  >
                    <ReelCard
                      reel={reel}
                      active={isCenter}
                      onOpen={() => setModalIndex(idx)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pagination Dots + View All Link */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {filteredReels.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  aria-label={`View reel ${idx + 1}`}
                  onClick={() => emblaApi?.scrollTo(idx)}
                  className={cn(
                    "h-2.5 rounded-full transition-all duration-300",
                    idx === activeSlide
                      ? "w-8 bg-[#38BDF8]"
                      : "w-2.5 bg-white/25 hover:bg-white/50"
                  )}
                />
              ))}
            </div>

            <Link
              href="/reels"
              className="text-sm font-medium text-[#38BDF8] hover:underline"
            >
              View all {reels.length} video tours →
            </Link>
          </div>
        </div>
      ) : filteredReels.length === 0 ? (
        <div className="rounded-[24px] border border-white/15 bg-white/5 p-12 text-center text-white/75">
          No video tours published in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredReels.map((reel, idx) => (
            <ReelCard
              key={reel.id}
              reel={reel}
              active
              onOpen={() => setModalIndex(idx)}
            />
          ))}
        </div>
      )}

      <ReelPlayerModal
        reels={filteredReels}
        activeIndex={modalIndex}
        onClose={() => setModalIndex(null)}
        onChangeIndex={(next) => setModalIndex(next)}
      />
    </div>
  );
}

function ReelCard({
  reel,
  active,
  onOpen,
}: {
  reel: Reel;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative w-full aspect-[9/16] rounded-[24px] overflow-hidden text-left transition-all duration-500 bg-[#121821]",
        active
          ? "border border-[#38BDF8]/60 shadow-[0_24px_60px_rgba(56,189,248,0.18)] scale-100 opacity-100"
          : "border border-white/15 opacity-80 hover:opacity-100 hover:border-[#38BDF8]/40"
      )}
    >
      <Image
        src={reel.thumbnail_url}
        alt={reel.title}
        fill
        sizes="(max-width: 768px) 80vw, 320px"
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-[#090D12]/95 via-[#090D12]/30 to-[#090D12]/35 group-hover:via-[#090D12]/20 transition-all" />

      {/* Top Row: Category + Instagram Indicator */}
      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-medium uppercase tracking-[0.08em] text-[#E0F2FE]">
          {reel.category}
        </span>

        <span
          title={
            reel.source_type === "instagram"
              ? "Instagram Reel"
              : "Property Video Tour"
          }
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full text-white shadow-md transition-transform duration-300 group-hover:scale-110",
            reel.source_type === "instagram"
              ? "bg-gradient-to-tr from-[#FD1D1D] via-[#E1306C] to-[#833AB4]"
              : "bg-[#38BDF8] text-[#090D12]"
          )}
        >
          <InstagramIcon className="h-4 w-4" />
        </span>
      </div>

      {/* Center Play Trigger */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
        <div className="relative flex items-center justify-center">
          <span className="vv-pulse-ring absolute h-16 w-16 rounded-full bg-[#38BDF8]/40" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] shadow-[0_0_30px_rgba(56,189,248,0.55)] transition-transform duration-300 group-hover:scale-110">
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </span>
        </div>
        {reel.duration_label && (
          <span className="mt-3 px-3 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-medium text-white/95">
            {reel.duration_label}
          </span>
        )}
      </div>

      {/* Bottom Info */}
      <div className="absolute bottom-4 left-4 right-4 z-10">
        {reel.location && (
          <p className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#38BDF8] mb-1">
            <MapPin className="h-3 w-3" />
            <span>{reel.location}</span>
          </p>
        )}
        <h3 className="text-[17px] font-medium leading-snug text-white line-clamp-2">
          {reel.title}
        </h3>
        {reel.description && (
          <p className="mt-1 text-[12px] text-white/70 line-clamp-1">
            {reel.description}
          </p>
        )}
      </div>
    </button>
  );
}
