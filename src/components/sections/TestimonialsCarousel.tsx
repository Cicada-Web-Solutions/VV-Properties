"use client";

import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import {
  VERIFIED_GMB_REVIEWS,
  type GoogleReviewsPayload,
} from "@/lib/data/google-reviews";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { TextReveal } from "@/components/animations/TextReveal";
import type { SiteSettings, Testimonial } from "@/types/database";
import {
  useLiveCopy,
  useLiveSettings,
  useLiveTestimonials,
} from "@/components/providers/LiveDataProvider";

interface DisplayReviewCard {
  id: string;
  authorName: string;
  rating: number;
  subtitle: string;
  text: string;
  badge: string;
  avatarUrl?: string | null;
}

export function TestimonialsCarousel({
  settings,
  initialReviews,
  initialTestimonials = [],
}: {
  settings: SiteSettings;
  initialReviews?: GoogleReviewsPayload;
  initialTestimonials?: Testimonial[];
}) {
  const liveSettings = useLiveSettings(settings);
  const liveTestimonials = useLiveTestimonials(initialTestimonials);
  const copy = useLiveCopy();
  const [data, setData] = useState<GoogleReviewsPayload>(
    initialReviews ?? VERIFIED_GMB_REVIEWS
  );

  useEffect(() => {
    let cancelled = false;
    const placeParam = liveSettings.google_place_id?.trim()
      ? `?placeId=${encodeURIComponent(liveSettings.google_place_id.trim())}`
      : "";
    fetch(`/api/google-reviews${placeParam}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: GoogleReviewsPayload | null) => {
        if (!cancelled && payload && payload.reviews?.length > 0) {
          setData(payload);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [liveSettings.google_place_id]);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: true,
  });

  // Merge published Firestore testimonials ahead of visible Google reviews
  // so admin edits/additions and hide toggles sync live to the homepage carousel.
  const hiddenGoogleIds = new Set(liveSettings.hidden_google_review_ids ?? []);

  const firestoreCards: DisplayReviewCard[] = liveTestimonials.map((t) => ({
    id: `testimonial-${t.id}`,
    authorName: t.author_name,
    rating: t.rating,
    subtitle: [t.author_role, t.location].filter(Boolean).join(" · "),
    text: t.quote,
    badge: "Client Review",
    avatarUrl: t.avatar_url,
  }));

  const googleCards: DisplayReviewCard[] = data.reviews
    .filter((item) => !hiddenGoogleIds.has(item.id))
    .map((item) => ({
      id: item.id,
      authorName: item.authorName,
      rating: item.rating,
      subtitle: item.relativeTime,
      text: item.text,
      badge: "Google",
      avatarUrl: null,
    }));

  const displayCards: DisplayReviewCard[] = [...firestoreCards, ...googleCards];

  return (
    <section className="py-10 sm:py-16 lg:py-20">
      <div className="vv-wrap">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
          <div>
            <ScrollReveal>
              <span className="vv-tag">{copy.testimonials_tag}</span>
            </ScrollReveal>
            <TextReveal
              as="h2"
              text={copy.testimonials_title}
              highlightWords={["Coimbatore", "Homeowners"]}
              className="mt-4 text-[32px] sm:text-[42px] lg:text-[48px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#737373]">
              <span className="inline-flex items-center gap-1 text-[#F2B705]">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </span>
              <span className="font-medium text-[#111111]">
                {data.rating.toFixed(1)} out of 5 across {data.totalReviews} Google
                reviews
              </span>
              <span className="rounded-full bg-[#E0F2FE] px-3 py-0.5 text-[11px] font-medium text-[#0284C7]">
                Google Verified
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label="Previous testimonial"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#111111] hover:border-[#38BDF8] hover:bg-[#E0F2FE] transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label="Next testimonial"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#111111] hover:border-[#38BDF8] hover:bg-[#E0F2FE] transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <a
              href={liveSettings.google_business_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#090D12] text-white px-5 py-3 text-sm font-medium hover:bg-[#0284C7] transition-colors"
            >
              {copy.testimonials_google_cta}
            </a>
          </div>
        </div>

        <ScrollReveal delay={0.1}>
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex -ml-5">
              {displayCards.map((item) => {
                const initial = item.authorName.trim().charAt(0).toUpperCase();
                return (
                  <div
                    key={item.id}
                    className="pl-5 flex-[0_0_88%] sm:flex-[0_0_50%] lg:flex-[0_0_33.333%]"
                  >
                    <div className="h-full flex flex-col justify-between rounded-[24px] bg-[#F4F7FA] border border-[#E2E8F0] p-7">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5 text-[#F2B705]">
                            {Array.from({ length: item.rating }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0284C7]">
                            {item.badge}
                          </span>
                        </div>

                        <p className="mt-5 text-[15.5px] sm:text-[16px] leading-[1.65] text-[#111111]">
                          &ldquo;{item.text}&rdquo;
                        </p>
                      </div>

                      <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex items-center gap-3">
                        {item.avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.avatarUrl}
                            alt={item.authorName}
                            className="h-10 w-10 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                          />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] font-semibold text-sm shrink-0">
                            {initial}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[#111111] truncate">
                            {item.authorName}
                          </p>
                          <p className="text-[12px] text-[#737373] truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
