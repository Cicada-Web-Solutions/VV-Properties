"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Play,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { REEL_CATEGORIES, type Reel } from "@/types/database";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";
import {
  useLiveReels,
  useLiveSettings,
} from "@/components/providers/LiveDataProvider";
import { cn } from "@/lib/utils/format";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";
import { ReelPlayerModal } from "./ReelPlayerModal";

interface ReelsShowcaseProps {
  reels: Reel[];
  instagramUrl?: string;
  instagramHandle?: string;
  mode?: "carousel" | "grid";
  theme?: "light" | "dark";
  showHeader?: boolean;
  headingAs?: "h1" | "h2";
}

export function ReelsShowcase({
  reels,
  instagramUrl,
  instagramHandle = "@v.v_properties",
  mode = "carousel",
  theme = "light",
  showHeader = true,
  headingAs: HeadingTag = "h2",
}: ReelsShowcaseProps) {
  const liveReels = useLiveReels(reels);
  const liveSettings = useLiveSettings(DEFAULT_SITE_SETTINGS);
  const effectiveInstagramUrl =
    liveSettings.instagram_url?.trim() ||
    instagramUrl?.trim() ||
    DEFAULT_SITE_SETTINGS.instagram_url;
  const effectiveInstagramHandle =
    liveSettings.instagram_handle?.trim() || instagramHandle;

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(() =>
    liveReels.length > 2 ? 2 : 0
  );
  const touchStartX = useRef<number | null>(null);

  const isLight = theme === "light";

  const filteredReels =
    mode === "grid" && selectedCategory !== "All"
      ? liveReels.filter((r) => r.category === selectedCategory)
      : liveReels;

  const total = filteredReels.length;
  const currentSlide = total > 0 ? activeSlide % total : 0;

  const goPrev = () => {
    if (total === 0) return;
    setActiveSlide((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    if (total === 0) return;
    setActiveSlide((prev) => (prev + 1) % total);
  };

  const getCircularOffset = (index: number) => {
    if (total <= 1) return 0;
    let diff = index - currentSlide;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <div className="w-full">
      {showHeader && (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className={cn("vv-tag", !isLight && "vv-tag-dark")}>
              INSTAGRAM &amp; VIDEO TOURS
            </span>
            <HeadingTag
              className={cn(
                "mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em]",
                isLight ? "text-[#111111]" : "text-white"
              )}
            >
              See More.{" "}
              <span className={isLight ? "text-[#0284C7]" : "text-[#38BDF8]"}>
                Explore Better.
              </span>
            </HeadingTag>
            <p
              className={cn(
                "mt-3 text-[16px] sm:text-[17px] max-w-xl",
                isLight ? "text-[#737373]" : "text-white/70"
              )}
            >
              Take a closer look at our properties, site walkthroughs, and
              latest updates across Coimbatore.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {mode === "carousel" && total > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous video tour"
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-full border transition-colors",
                    isLight
                      ? "border-[#E2E8F0] bg-white text-[#111111] hover:border-[#38BDF8] hover:bg-[#E0F2FE]"
                      : "border-white/20 bg-white/5 text-white hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12]"
                  )}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next video tour"
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-full border transition-colors",
                    isLight
                      ? "border-[#E2E8F0] bg-white text-[#111111] hover:border-[#38BDF8] hover:bg-[#E0F2FE]"
                      : "border-white/20 bg-white/5 text-white hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12]"
                  )}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}

            {effectiveInstagramUrl ? (
              <a
                href={effectiveInstagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-3 rounded-full bg-[#090D12] text-white pl-6 pr-2 py-2 text-sm font-medium hover:bg-[#0284C7] transition-colors"
              >
                <span>Follow {effectiveInstagramHandle || "on Instagram"}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </a>
            ) : (
              <Link
                href="/reels"
                className="group inline-flex items-center gap-3 rounded-full bg-[#090D12] text-white pl-6 pr-2 py-2 text-sm font-medium hover:bg-[#0284C7] transition-colors"
              >
                <span>Explore All Video Tours</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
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
                    : isLight
                    ? "bg-[#F4F7FA] text-[#111111] border border-[#E2E8F0] hover:border-[#38BDF8]"
                    : "bg-white/8 text-white/75 border border-white/15 hover:border-[#38BDF8]/60 hover:text-white"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Straight Upright Overlapping Stepped Stack Carousel */}
      {mode === "carousel" ? (
        <div>
          <div
            className="relative mx-auto max-w-[1160px] h-[510px] sm:h-[580px] md:h-[620px] flex items-center justify-center overflow-hidden select-none"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              if (delta > 45) goPrev();
              if (delta < -45) goNext();
              touchStartX.current = null;
            }}
          >
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous video tour"
                  className={cn(
                    "absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-40 flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition-all duration-200 cursor-pointer",
                    isLight
                      ? "bg-[#090D12]/85 border-white/20 text-white hover:bg-[#38BDF8] hover:text-[#090D12]"
                      : "bg-[#090D12]/90 border-white/25 text-white hover:bg-[#38BDF8] hover:text-[#090D12]"
                  )}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next video tour"
                  className={cn(
                    "absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-40 flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition-all duration-200 cursor-pointer",
                    isLight
                      ? "bg-[#090D12]/85 border-white/20 text-white hover:bg-[#38BDF8] hover:text-[#090D12]"
                      : "bg-[#090D12]/90 border-white/25 text-white hover:bg-[#38BDF8] hover:text-[#090D12]"
                  )}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {filteredReels.map((reel, idx) => {
              const offset = getCircularOffset(idx);
              const abs = Math.abs(offset);
              const isVisible = abs <= 2;
              const isCenter = offset === 0;

              let translateX = "0%";
              let scale = 1;
              let zIndex = 30;
              let opacity = 1;

              if (offset === -1) {
                translateX = "-62%";
                scale = 0.86;
                zIndex = 20;
              } else if (offset === 1) {
                translateX = "62%";
                scale = 0.86;
                zIndex = 20;
              } else if (offset === -2) {
                translateX = "-115%";
                scale = 0.72;
                zIndex = 10;
              } else if (offset === 2) {
                translateX = "115%";
                scale = 0.72;
                zIndex = 10;
              } else if (!isVisible) {
                translateX = offset < 0 ? "-150%" : "150%";
                scale = 0.58;
                zIndex = 0;
                opacity = 0;
              }

              return (
                <div
                  key={reel.id}
                  style={{
                    transform: `translate3d(${translateX}, 0, 0) scale(${scale})`,
                    zIndex,
                    opacity,
                    pointerEvents: isVisible ? "auto" : "none",
                  }}
                  className="absolute w-[250px] sm:w-[300px] md:w-[330px] aspect-[9/16] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <ReelCard
                    reel={reel}
                    light={isLight}
                    active={isCenter}
                    depth={abs}
                    onOpen={() => {
                      if (isCenter) {
                        setModalIndex(idx);
                      } else {
                        setActiveSlide(idx);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {filteredReels.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  aria-label={`View reel ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={cn(
                    "h-2.5 rounded-full transition-all duration-300",
                    idx === currentSlide
                      ? "w-8 bg-[#0284C7]"
                      : isLight
                      ? "w-2.5 bg-[#E2E8F0] hover:bg-[#38BDF8]"
                      : "w-2.5 bg-white/25 hover:bg-white/50"
                  )}
                />
              ))}
            </div>

            <Link
              href="/reels"
              className={cn(
                "text-sm font-medium hover:underline",
                isLight ? "text-[#0284C7]" : "text-[#38BDF8]"
              )}
            >
              View all {liveReels.length} video tours →
            </Link>
          </div>
        </div>
      ) : filteredReels.length === 0 ? (
        <div
          className={cn(
            "rounded-[24px] border p-12 text-center",
            isLight
              ? "border-[#E2E8F0] bg-[#F4F7FA] text-[#737373]"
              : "border-white/15 bg-white/5 text-white/75"
          )}
        >
          No video tours published in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredReels.map((reel, idx) => (
            <ReelCard
              key={reel.id}
              reel={reel}
              light={isLight}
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
  light,
  active,
  depth = 0,
  onOpen,
}: {
  reel: Reel;
  light: boolean;
  active: boolean;
  depth?: number;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative w-full h-full aspect-[9/16] rounded-[24px] overflow-hidden text-left transition-all duration-300 cursor-pointer",
        light
          ? active
            ? "bg-[#F4F7FA] border-2 border-[#38BDF8] shadow-[0_24px_60px_rgba(2,132,199,0.25)]"
            : "bg-[#F4F7FA] border border-[#E2E8F0] shadow-[0_14px_34px_rgba(9,13,18,0.16)] hover:border-[#38BDF8]"
          : active
          ? "bg-[#121821] border-2 border-[#38BDF8] shadow-[0_24px_60px_rgba(56,189,248,0.25)]"
          : "bg-[#121821] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
      )}
    >
      <Image
        src={reel.thumbnail_url}
        alt={reel.title}
        fill
        unoptimized={shouldBypassImageOptimizer(reel.thumbnail_url)}
        sizes="(max-width: 768px) 80vw, 340px"
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />

      <div
        className={cn(
          "absolute inset-0 transition-all",
          depth === 0
            ? "bg-gradient-to-t from-[#090D12]/90 via-[#090D12]/25 to-[#090D12]/25 group-hover:via-[#090D12]/15"
            : depth === 1
            ? "bg-[#090D12]/42"
            : "bg-[#090D12]/62"
        )}
      />

      {/* Top Row: Category + Instagram Indicator */}
      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-medium uppercase tracking-[0.08em] text-[#111111]">
          {reel.category}
        </span>

        <span
          title={
            reel.source_type === "instagram"
              ? "Instagram Reel"
              : "Property Video Tour"
          }
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-transform duration-300 group-hover:scale-110",
            reel.source_type === "instagram"
              ? "bg-gradient-to-tr from-[#FD1D1D] via-[#E1306C] to-[#833AB4] text-white"
              : "bg-[#38BDF8] text-[#090D12]"
          )}
        >
          <InstagramIcon className="h-4 w-4" />
        </span>
      </div>

      {/* Center Play Trigger — prominent on center active card */}
      {active && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
          <div className="relative flex items-center justify-center">
            <span className="vv-pulse-ring absolute h-16 w-16 rounded-full bg-[#38BDF8]/45" />
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] shadow-[0_8px_28px_rgba(56,189,248,0.5)] transition-transform duration-300 group-hover:scale-110">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </span>
          </div>
          <span className="mt-3 px-3.5 py-1 rounded-full bg-[#090D12]/80 backdrop-blur-md text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
            {reel.duration_label ? `${reel.duration_label} · Tap to Watch` : "Tap to Watch"}
          </span>
        </div>
      )}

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
          <p className="mt-1 text-[12px] text-white/75 line-clamp-1">
            {reel.description}
          </p>
        )}
      </div>
    </button>
  );
}
