"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  Building2,
  Compass,
  Eye,
  FileCheck2,
  Handshake,
  HardHat,
  KeyRound,
  Scale,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { AnimatedCounter } from "@/components/animations/AnimatedCounter";
import { PropertyCard } from "@/components/properties/PropertyCard";
import {
  useLiveCopy,
  useLiveProperties,
} from "@/components/providers/LiveDataProvider";
import { SERVICES_DATA, type ServiceItem } from "@/lib/data/services-data";
import type { Property } from "@/types/database";
import { cn } from "@/lib/utils/format";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";

gsap.registerPlugin(ScrollTrigger);

const SERVICE_CARD_ICONS: Record<ServiceItem["iconName"], typeof HardHat> = {
  construction: HardHat,
  lease: KeyRound,
  approval: FileCheck2,
  liaison: Scale,
  registration: ScrollText,
  pmc: Building2,
};

const MARQUEE_ITEMS = [
  { label: "Construction Services", image: "/images/service-construction.jpg" },
  { label: "Rent & Lease", image: "/images/service-lease.jpg" },
  { label: "DTCP & LPA Approvals", image: "/images/service-approval.jpg" },
  { label: "Legal Liaison", image: "/images/service-liaison.jpg" },
  { label: "Deed Registration", image: "/images/service-registration.jpg" },
  { label: "Property Management", image: "/images/service-pmc.jpg" },
];

const WHY_CHOOSE_ITEMS = [
  {
    num: 1,
    title: "Location-Focused Selection",
    desc: "Properties shortlisted across high-livability and growth corridors in Coimbatore.",
    detail: "Saibaba Colony · Saravanampatti · Vadavalli · Peelamedu",
    icon: Compass,
  },
  {
    num: 2,
    title: "Transparent Communication",
    desc: "Clear, straightforward information shared upfront at every stage of your enquiry.",
    detail: "Direct pricing guidance and clear property specifications",
    icon: Eye,
  },
  {
    num: 3,
    title: "Guided Discovery",
    desc: "Thoughtful matching of residential plots, homes, and commercial spaces to your requirements.",
    detail: "Tailored shortlists built around your budget & timeline",
    icon: ShieldCheck,
  },
  {
    num: 4,
    title: "End-to-End Enquiry Support",
    desc: "Dedicated assistance from initial site visits and walkthroughs to enquiry closure.",
    detail: "Accompanied site visits 9 AM – 9 PM daily",
    icon: Handshake,
  },
];

const CATEGORIES = [
  {
    title: "Residential Plots",
    subtitle: "Well-planned plotted layouts in growing Coimbatore neighbourhoods.",
    href: "/properties?type=Residential+Plot",
    image: "/images/plot-layout.jpg",
    index: "01",
  },
  {
    title: "Residential Houses",
    subtitle: "Independent family homes crafted for everyday comfort and privacy.",
    href: "/properties?type=House",
    image: "/images/independent-house.jpg",
    index: "02",
  },
  {
    title: "Villas",
    subtitle: "Contemporary luxury residences with generous indoor-outdoor living.",
    href: "/properties?type=Villa",
    image: "/images/villa-duplex.jpg",
    index: "03",
  },
  {
    title: "Commercial Properties",
    subtitle: "High-visibility retail, studio, and office spaces along key corridors.",
    href: "/properties?type=Commercial+Property",
    image: "/images/commercial-hub.jpg",
    index: "04",
  },
  {
    title: "Farmlands",
    subtitle: "Managed acreage & fertile investment parcels near the Western Ghats.",
    href: "/properties?type=Farmland",
    image: "/images/farmland-estate.jpg",
    index: "05",
  },
];

export function FeaturedPropertiesTicker({
  properties,
}: {
  properties: Property[];
}) {
  const liveProperties = useLiveProperties(properties);
  const featured = liveProperties.filter((p) => p.is_featured);
  const baseList = featured.length > 0 ? featured : liveProperties;

  if (baseList.length === 0) return null;

  const halfTrack: Property[] = [];
  while (halfTrack.length < 6) {
    halfTrack.push(...baseList);
  }

  return (
    <section
      aria-label="Featured Properties Highlights"
      className="py-5 sm:py-6 border-b border-[#E2E8F0]/70 bg-white overflow-hidden"
    >
      <div className="vv-marquee-wrap overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
        <div className="vv-marquee-track-ltr items-center gap-3.5">
          {[...halfTrack, ...halfTrack].map((property, idx) => {
            const cover =
              property.cover_image_url ||
              property.images?.[0]?.image_url ||
              "/images/villa-duplex.jpg";
            return (
              <Link
                key={`${property.id}-${idx}`}
                href={`/properties/${property.slug}`}
                className="group flex items-center gap-3.5 shrink-0 focus-visible:outline-2 focus-visible:outline-[#0284C7] rounded-full"
              >
                <span className="inline-flex h-14 items-center px-6 rounded-full border border-[#E2E8F0] bg-white text-[15px] font-medium text-[#111111] whitespace-nowrap transition-colors duration-200 group-hover:border-[#38BDF8] group-hover:text-[#0284C7]">
                  {property.title}
                </span>
                <div className="relative h-14 w-28 rounded-full overflow-hidden border border-[#E2E8F0] shrink-0">
                  <Image
                    src={cover}
                    alt={property.title}
                    fill
                    unoptimized={shouldBypassImageOptimizer(cover)}
                    sizes="112px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function IntroSection() {
  const copy = useLiveCopy();

  return (
    <section id="who-we-are" className="pt-10 pb-8 sm:pt-16 sm:pb-12 lg:pt-20 lg:pb-14">
      <div className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal>
            <span className="vv-tag">{copy.intro_tag}</span>
          </ScrollReveal>
          <TextReveal
            as="h2"
            text={copy.intro_title}
            highlightWords={["Begin", "Future", "Coimbatore"]}
            className="text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
          />
        </div>

        <div className="mt-8 sm:mt-12 grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-14 items-center">
          <ImageReveal parallax className="aspect-[4/3] w-full bg-[#F4F7FA]">
            <Image
              src="/images/intro-courtyard.jpg"
              alt="Architectural courtyard residence built in Coimbatore"
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
            />
          </ImageReveal>

          <ScrollReveal className="space-y-6">
            <p className="text-[18px] sm:text-[20px] leading-[1.55] text-[#111111] font-normal">
              {copy.intro_lead}
            </p>
            <p className="text-[16px] leading-[1.65] text-[#737373]">
              {copy.intro_body}
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-[20px] bg-[#F4F7FA] p-5 border border-[#E2E8F0]">
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#0284C7]">
                  {copy.intro_focus_label}
                </p>
                <p className="mt-1.5 text-[16px] font-medium text-[#111111]">
                  {copy.intro_focus_value}
                </p>
              </div>
              <div className="rounded-[20px] bg-[#F4F7FA] p-5 border border-[#E2E8F0]">
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#0284C7]">
                  {copy.intro_hours_label}
                </p>
                <p className="mt-1.5 text-[16px] font-medium text-[#111111]">
                  {copy.intro_hours_value}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <MagneticButton href="/about" variant="white-arrow" showArrowCircle>
                {copy.intro_cta_button}
              </MagneticButton>
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* Horizontal Marquee */}
      <div
        className="vv-marquee-wrap mt-10 sm:mt-14 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
        aria-hidden="true"
      >
        <div className="vv-marquee-track items-center gap-3.5">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div key={idx} className="flex items-center gap-3.5 shrink-0">
              <span className="inline-flex h-14 items-center px-6 rounded-full border border-[#E2E8F0] bg-white text-[15px] font-medium text-[#111111] whitespace-nowrap">
                {item.label}
              </span>
              <div className="relative h-14 w-28 rounded-full overflow-hidden border border-[#E2E8F0]">
                <Image
                  src={item.image}
                  alt=""
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Our Services Section — styled directly like Builders Pollachi's
 * signature `.cards3` showcase (01.–06. top index rule, alternating dark/sky/photo/surface cards,
 * notched bottom-right circular arrow button, hover lift -6px + 45deg arrow spin).
 */
export function ServicesSection() {
  const cardsRef = useRef<HTMLDivElement>(null);
  const copy = useLiveCopy();

  useEffect(() => {
    const el = cardsRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const cards = el.querySelectorAll("[data-svc-card]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 84%",
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section id="our-services" className="pt-8 pb-10 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
      <div className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-5 sm:gap-6 lg:gap-12 items-end mb-8 sm:mb-12">
          <ScrollReveal>
            <span className="vv-tag">{copy.services_tag}</span>
          </ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <TextReveal
              as="h2"
              text={copy.services_title}
              highlightWords={["Execution", "Development"]}
              className="text-[32px] sm:text-[42px] lg:text-[48px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
            />
            <MagneticButton
              href="/services"
              variant="white-arrow"
              showArrowCircle
            >
              {copy.services_all_cta}
            </MagneticButton>
          </div>
        </div>

        <div
          ref={cardsRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {SERVICES_DATA.map((baseService, idx) => {
            const copyCard = copy.service_cards[idx];
            const service = copyCard
              ? {
                  ...baseService,
                  index: copyCard.index || baseService.index,
                  title: copyCard.title || baseService.title,
                  deliverables:
                    copyCard.deliverables?.length > 0
                      ? copyCard.deliverables
                      : baseService.deliverables,
                }
              : baseService;
            // Alternate card styling inspired by Builders Pollachi's .cards3
            const mode = idx % 3;
            const isDark = mode === 0;
            const isSky = mode === 1;
            const isPhoto = mode === 2;
            const ServiceIcon = SERVICE_CARD_ICONS[service.iconName];

            return (
              <Link
                key={service.slug}
                href={`/services/${service.slug}`}
                data-svc-card
                className={cn(
                  "group relative flex flex-col justify-between min-h-[430px] rounded-[28px] overflow-hidden transition-all duration-300 hover:-translate-y-1.5",
                  isDark && "bg-[#090D12] text-white",
                  isSky && "bg-[#38BDF8] text-[#090D12]",
                  isPhoto && "bg-[#090D12] text-white"
                )}
              >
                {/* Photo Card Background Overlay */}
                {isPhoto && (
                  <>
                    <Image
                      src={service.image}
                      alt={service.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#090D12]/65 via-[#090D12]/45 to-[#090D12]/92" />
                  </>
                )}

                <div className="relative z-10 p-7 sm:p-8 flex-1 flex flex-col justify-between">
                  {/* Top Index + Service Icon + Hairline Rule */}
                  <div>
                    <div
                      className={cn(
                        "pb-4 border-b text-[13px] font-medium tracking-[0.12em] flex items-center justify-between",
                        isSky
                          ? "border-[#090D12]/25 text-[#090D12]"
                          : "border-white/25 text-white/80"
                      )}
                    >
                      <span>{service.index}.</span>
                      <span
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-full border",
                          isSky
                            ? "border-[#090D12]/20 bg-[#090D12]/10 text-[#090D12]"
                            : "border-white/20 bg-white/10 text-[#38BDF8]"
                        )}
                      >
                        <ServiceIcon className="h-4 w-4" />
                      </span>
                    </div>

                    <h3 className="mt-6 text-[26px] sm:text-[28px] font-medium leading-[1.15] tracking-[-0.02em]">
                      {service.title}
                    </h3>

                    <ul
                      className={cn(
                        "mt-4 space-y-1.5 text-[14.5px] leading-snug",
                        isSky ? "text-[#090D12]/85" : "text-white/80"
                      )}
                    >
                      {service.deliverables.slice(0, 5).map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span
                            className={cn(
                              "mt-1.5 h-1.5 w-1.5 rounded-full shrink-0",
                              isSky ? "bg-[#090D12]" : "bg-[#38BDF8]"
                            )}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Underlined CTA link */}
                  <div className="pt-6">
                    <span
                      className={cn(
                        "inline-block text-[15px] font-medium underline underline-offset-4 decoration-1 transition-opacity group-hover:opacity-80",
                        isSky ? "text-[#090D12]" : "text-white"
                      )}
                    >
                      Explore service
                    </span>
                  </div>
                </div>

                {/* Bottom-Bleed Rounded Photo on Sky Card (exact Builders Pollachi card 02 composition) */}
                {isSky && (
                  <div className="relative h-36 w-full overflow-hidden rounded-t-[24px] mt-1">
                    <Image
                      src={service.image}
                      alt={service.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                )}

                {/* Signature Notched Floating Circular Arrow Button */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute bottom-0 right-0 z-20 flex h-16 w-16 items-center justify-center rounded-full border-[8px] border-white transition-transform duration-300 group-hover:rotate-45",
                    isSky
                      ? "bg-[#090D12] text-[#38BDF8]"
                      : "bg-[#38BDF8] text-[#090D12]"
                  )}
                >
                  <ArrowUpRight className="h-5 w-5 stroke-[2.2]" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FeaturedPropertiesSection({
  properties,
}: {
  properties: Property[];
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const liveProperties = useLiveProperties(properties);
  const copy = useLiveCopy();

  const featuredList = liveProperties.filter((p) => p.is_featured);
  const displayProperties = (
    featuredList.length > 0 ? featuredList : liveProperties
  ).slice(0, 3);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const cards = el.querySelectorAll("[data-prop-card]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [displayProperties.length]);

  return (
    <section className="py-10 sm:py-16 lg:py-20 bg-[#F4F7FA]/70 border-y border-[#E2E8F0]/70">
      <div className="vv-wrap">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-12">
          <div>
            <span className="vv-tag">{copy.featured_tag}</span>
            <TextReveal
              as="h2"
              text={copy.featured_title}
              highlightWords={["Owning", "Built"]}
              className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
            />
          </div>

          <MagneticButton
            href="/properties"
            variant="white-arrow"
            showArrowCircle
          >
            {copy.featured_view_all_cta}
          </MagneticButton>
        </div>

        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {displayProperties.map((property) => (
            <div key={property.id} data-prop-card>
              <PropertyCard property={property} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhyChooseSection() {
  const bandRef = useRef<HTMLDivElement>(null);
  const copy = useLiveCopy();

  useEffect(() => {
    const el = bandRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const lines = el.querySelectorAll("[data-stat-line]");
    const items = el.querySelectorAll("[data-stat-item]");

    const ctx = gsap.context(() => {
      gsap.fromTo(
        lines,
        { scaleY: 0 },
        {
          scaleY: 1,
          duration: 1.0,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 82%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        items,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 82%",
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section className="vv-wrap py-6 sm:py-10">
      <div
        ref={bandRef}
        className="relative overflow-hidden rounded-[28px] bg-[#090D12] text-white px-5 sm:px-10 lg:px-14 py-10 sm:py-14 lg:py-16"
      >
        <Image
          src="/images/cta-twilight.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090D12]/90 via-[#090D12]/80 to-[#090D12]/95" />

        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 mb-8 sm:mb-12">
            <div>
              <span className="vv-tag vv-tag-dark">{copy.why_tag}</span>
              <TextReveal
                as="h2"
                text={copy.why_title}
                className="mt-4 text-[32px] sm:text-[42px] lg:text-[48px] font-medium leading-[1.08] tracking-[-0.025em] text-white"
              />
            </div>
            <p className="text-[15px] sm:text-[16px] text-white/70 max-w-md">
              {copy.why_subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 lg:gap-7">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const livePillar = copy.why_pillars[idx];
              const pTitle = livePillar?.title || item.title;
              const pDesc = livePillar?.subtitle || item.desc;
              const pDetail = livePillar?.detail || item.detail;

              return (
                <div
                  key={item.num}
                  data-stat-item
                  className="group relative pl-6 py-2 flex flex-col justify-between"
                >
                  <div
                    data-stat-line
                    className="absolute left-0 top-1 bottom-1 w-px origin-bottom bg-white/25 transition-colors duration-300 group-hover:bg-[#38BDF8]/70"
                  />

                  <span
                    aria-hidden="true"
                    className="absolute -left-[4.5px] top-2 h-[10px] w-[10px] rounded-full bg-white transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:top-[calc(100%-18px)] group-hover:bg-[#38BDF8] group-hover:scale-125 group-hover:shadow-[0_0_16px_rgba(56,189,248,0.95)]"
                  />

                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[46px] sm:text-[54px] font-medium leading-none tracking-[-0.04em] text-white transition-colors duration-300 group-hover:text-[#38BDF8]">
                        0<AnimatedCounter value={item.num} />
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#38BDF8] transition-transform duration-300 group-hover:scale-110">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>

                    <h3 className="mt-5 text-[19px] font-medium leading-snug text-white">
                      {pTitle}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-white/70">
                      {pDesc}
                    </p>
                  </div>

                  <p className="mt-5 pt-3 border-t border-white/10 text-[12px] font-medium text-[#38BDF8]/85">
                    {pDetail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function CategoriesSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const copy = useLiveCopy();

  return (
    <section className="py-10 sm:py-16 lg:py-20">
      <div className="vv-wrap">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <ScrollReveal>
            <span className="vv-tag">{copy.categories_tag}</span>
          </ScrollReveal>
          <TextReveal
            as="h2"
            text={copy.categories_title}
            highlightWords={["Format", "Build"]}
            className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
          />
          <ScrollReveal delay={0.1}>
            <p className="mt-3 text-[16px] sm:text-[17px] text-[#737373] max-w-xl">
              {copy.categories_subtitle}
            </p>
          </ScrollReveal>
        </div>

        <ScrollReveal>
          <div className="flex flex-col lg:flex-row gap-3 lg:h-[480px]">
            {CATEGORIES.map((cat, idx) => {
              const liveCat = copy.category_cards[idx];
              const catTitle = liveCat?.title || cat.title;
              const catSubtitle = liveCat?.subtitle || cat.subtitle;
              const isActive = activeIndex === idx;
              return (
                <Link
                  key={cat.index}
                  href={cat.href}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  aria-label={catTitle}
                  style={{
                    flexGrow: isActive ? 5.5 : 1,
                    flexShrink: 1,
                    flexBasis: "0%",
                  }}
                  className={cn(
                    "group relative block min-w-0 h-[260px] lg:h-full rounded-[24px] overflow-hidden bg-[#090D12]",
                    "transition-[flex-grow] duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)]"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.image}
                    alt={catTitle}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  <div
                    className={cn(
                      "absolute inset-0 transition-opacity duration-400",
                      isActive
                        ? "bg-gradient-to-t from-[#090D12]/90 via-[#090D12]/25 to-[#090D12]/15"
                        : "bg-gradient-to-t from-[#090D12]/85 via-[#090D12]/35 to-[#090D12]/25"
                    )}
                  />

                  <span className="absolute top-4 left-4 z-10 inline-flex items-center justify-center h-8 px-3 rounded-full bg-[#090D12]/65 backdrop-blur-md border border-white/15 text-[11px] font-medium tracking-[0.12em] text-white">
                    {cat.index}
                  </span>

                  <span
                    className={cn(
                      "absolute z-10 left-6 bottom-6 text-white font-medium whitespace-nowrap origin-bottom-left transition-all duration-500",
                      isActive
                        ? "text-[24px] sm:text-[28px] lg:transform-none"
                        : "text-[20px] lg:[transform:rotate(-90deg)_translate(0,100%)]"
                    )}
                  >
                    {catTitle}
                  </span>

                  <div
                    className={cn(
                      "hidden lg:flex absolute bottom-6 right-6 z-10 items-center gap-4 transition-all duration-300",
                      isActive
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-2 pointer-events-none"
                    )}
                  >
                    <p className="text-[14px] text-white/85 max-w-[240px] text-right leading-snug">
                      {catSubtitle}
                    </p>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] shadow-lg transition-transform duration-300 group-hover:rotate-45">
                      <ArrowUpRight className="h-5 w-5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export function DiscoveryCTASection() {
  const copy = useLiveCopy();

  return (
    <section className="vv-wrap py-6 sm:py-10">
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-[28px] bg-[#090D12] text-white min-h-[320px] sm:min-h-[420px] flex items-center">
          <Image
            src="/images/cta-twilight.jpg"
            alt="Luxury contemporary architecture at twilight"
            fill
            sizes="100vw"
            className="object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090D12]/92 via-[#090D12]/70 to-[#090D12]/40" />

          <div className="relative z-10 px-5 sm:px-12 lg:px-16 py-10 sm:py-12 max-w-3xl">
            <span className="vv-tag vv-tag-dark">{copy.cta_tag}</span>
            <TextReveal
              as="h2"
              text={copy.cta_title}
              className="mt-5 text-[34px] sm:text-[48px] lg:text-[58px] font-medium leading-[1.06] tracking-[-0.025em] text-white"
            />
            <p className="mt-4 text-[16px] sm:text-[18px] text-white/80 max-w-xl">
              {copy.cta_subtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <MagneticButton
                href="/properties"
                variant="sky"
                showArrowCircle
              >
                {copy.cta_button}
              </MagneticButton>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
