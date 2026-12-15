"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ArrowDown, Play, Star } from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { MagneticButton } from "@/components/animations/MagneticButton";
import type { SiteSettings } from "@/types/database";
import { cn } from "@/lib/utils/format";
import {
  useLiveCopy,
  useLiveSettings,
} from "@/components/providers/LiveDataProvider";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";

const FALLBACK_HERO_IMAGES = [
  "/images/hero-villa.jpg",
  "/images/villa-duplex.jpg",
  "/images/intro-courtyard.jpg",
  "/images/independent-house.jpg",
  "/images/plot-layout.jpg",
  "/images/commercial-hub.jpg",
  "/images/cta-twilight.jpg",
];

export function HeroSection({ settings }: { settings: SiteSettings }) {
  const copyRef = useRef<HTMLDivElement>(null);
  const liveSettings = useLiveSettings(settings);
  const copy = useLiveCopy();

  const slides =
    liveSettings.hero_images && liveSettings.hero_images.filter(Boolean).length > 0
      ? liveSettings.hero_images.filter(Boolean).slice(0, 7)
      : FALLBACK_HERO_IMAGES;

  const slideDelayMs = Math.min(
    30000,
    Math.max(1000, Number(liveSettings.hero_slide_delay_ms) || 4800)
  );

  const [activeSlide, setActiveSlide] = useState(0);
  const currentSlide = slides.length > 0 ? activeSlide % slides.length : 0;

  useEffect(() => {
    if (slides.length <= 1) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, slideDelayMs);

    return () => clearInterval(timer);
  }, [slides.length, slideDelayMs]);

  useEffect(() => {
    const el = copyRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const items = el.querySelectorAll("[data-hero-stagger]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.09,
          delay: 0.25,
          ease: "power3.out",
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section className="vv-wrap pt-24 sm:pt-28 pb-6 sm:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:min-h-[min(82vh,720px)]">
        {/* Left: Original full-bleed architectural frame with subtle 3-image crossfade */}
        <ImageReveal
          immediate
          parallax
          className="relative h-[340px] sm:h-[460px] lg:h-auto lg:min-h-full bg-[#090D12]"
        >
          {slides.map((src, idx) => (
            <Image
              key={`${src}-${idx}`}
              src={src}
              alt="Contemporary architectural residence in Coimbatore by V.V Properties"
              fill
              priority={idx === 0}
              unoptimized={shouldBypassImageOptimizer(src)}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className={cn(
                "object-cover object-center transition-opacity duration-1000 ease-in-out",
                idx === currentSlide ? "opacity-100" : "opacity-0"
              )}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090D12]/55 via-transparent to-[#090D12]/15" />

          {/* Original bottom-left location pill + down scroll icon */}
          <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#090D12]/70 backdrop-blur-md border border-white/15 px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
              <span>{copy.hero_location_pill}</span>
            </div>

            <a
              href="#who-we-are"
              aria-label="Scroll to introduction"
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111111] hover:bg-[#38BDF8] transition-colors"
            >
              <ArrowDown className="h-4 w-4" />
            </a>
          </div>
        </ImageReveal>

        {/* Right: Editorial Copy Panel */}
        <div
          ref={copyRef}
          className="relative flex flex-col justify-between rounded-[28px] bg-[#F4F7FA] px-5 sm:px-10 lg:px-12 pt-7 sm:pt-10 lg:pt-12 pb-7 sm:pb-10"
        >
          <div>
            <p
              data-hero-stagger
              className="text-[13px] sm:text-[14px] font-medium uppercase tracking-[0.14em] text-[#737373]"
            >
              {copy.hero_badge}
            </p>

            <TextReveal
              as="h1"
              immediate
              text={`${copy.hero_title_line1}\n${copy.hero_title_line2}`}
              highlightWords={["Future", "Legacy"]}
              className="mt-4 text-[40px] sm:text-[54px] xl:text-[68px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />

            <p
              data-hero-stagger
              className="mt-5 text-[17px] sm:text-[18px] leading-[1.6] text-[#737373] max-w-[34rem]"
            >
              {copy.hero_subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div
              data-hero-stagger
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <MagneticButton
                href="/properties"
                variant="white-arrow"
                showArrowCircle
              >
                {copy.hero_primary_cta}
              </MagneticButton>

              <MagneticButton href="/contact" variant="dark">
                {copy.hero_secondary_cta}
              </MagneticButton>
            </div>
          </div>

          {/* Bottom Anchor Strip */}
          <div
            data-hero-stagger
            className="mt-10 pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4"
          >
            <a
              href={liveSettings.google_business_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3"
            >
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] font-semibold text-lg tracking-tight">
                {copy.hero_rating_text}
              </span>
              <div>
                <div className="flex items-center gap-0.5 text-[#F2B705]">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-[13px] font-medium text-[#111111] group-hover:text-[#0284C7] transition-colors">
                  {copy.hero_reviews_link_label}
                </p>
              </div>
            </a>

            <Link
              href="#reels-showcase"
              className="group inline-flex items-center gap-3 rounded-full bg-[#090D12] text-white pl-2.5 pr-5 py-2 hover:bg-[#0284C7] transition-colors"
            >
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12]">
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              </span>
              <span className="text-[14px] font-medium whitespace-nowrap">
                {copy.hero_watch_tours_label}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
