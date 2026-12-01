"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Compass, Eye, Handshake, ShieldCheck } from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { AnimatedCounter } from "@/components/animations/AnimatedCounter";
import { PropertyCard } from "@/components/properties/PropertyCard";
import type { Property } from "@/types/database";
import { cn } from "@/lib/utils/format";

gsap.registerPlugin(ScrollTrigger);

const MARQUEE_ITEMS = [
  { label: "Residential Plots", image: "/images/plot-layout.jpg" },
  { label: "Contemporary Villas", image: "/images/villa-duplex.jpg" },
  { label: "Independent Houses", image: "/images/independent-house.jpg" },
  { label: "Commercial Spaces", image: "/images/commercial-hub.jpg" },
  { label: "Land Investments", image: "/images/land-investment.jpg" },
  { label: "Coimbatore · Tamil Nadu", image: "/images/intro-courtyard.jpg" },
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
    title: "Land Investments",
    subtitle: "Strategic land parcels selected for long-term value appreciation.",
    href: "/properties?type=Agricultural+Land",
    image: "/images/land-investment.jpg",
    index: "05",
  },
];

export function IntroSection() {
  return (
    <section id="who-we-are" className="py-16 sm:py-24">
      <div className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal>
            <span className="vv-tag">WHO WE ARE</span>
          </ScrollReveal>
          <TextReveal
            as="h2"
            text={"More Than Property.\nA Place to Begin."}
            highlightWords={["Begin"]}
            className="text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
          />
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-14 items-center">
          <ImageReveal parallax className="aspect-[4/3] w-full bg-[#F4F7FA]">
            <Image
              src="/images/intro-courtyard.jpg"
              alt="Architectural courtyard residence in Coimbatore"
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
            />
          </ImageReveal>

          <ScrollReveal className="space-y-6">
            <p className="text-[18px] sm:text-[20px] leading-[1.55] text-[#111111] font-normal">
              V.V Properties helps families, homeowners, and investors discover
              residential and commercial opportunities across Coimbatore, Tamil
              Nadu.
            </p>
            <p className="text-[16px] leading-[1.65] text-[#737373]">
              Whether you are searching for a serene residential plot near the
              Western Ghats foothills, a contemporary villa, an independent
              house, or a well-connected commercial asset, our team focuses on
              clarity, site familiarity, and responsive guidance.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-[20px] bg-[#F4F7FA] p-5 border border-[#E2E8F0]">
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#0284C7]">
                  Local Focus
                </p>
                <p className="mt-1.5 text-[16px] font-medium text-[#111111]">
                  Coimbatore &amp; Surrounding Belts
                </p>
              </div>
              <div className="rounded-[20px] bg-[#F4F7FA] p-5 border border-[#E2E8F0]">
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#0284C7]">
                  Office Hours
                </p>
                <p className="mt-1.5 text-[16px] font-medium text-[#111111]">
                  9:00 AM – 9:00 PM Daily
                </p>
              </div>
            </div>

            <div className="pt-2">
              <MagneticButton href="/about" variant="white-arrow" showArrowCircle>
                About V.V Properties
              </MagneticButton>
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* Horizontal Marquee */}
      <div
        className="vv-marquee-wrap mt-16 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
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

export function FeaturedPropertiesSection({
  properties,
}: {
  properties: Property[];
  usingDemoData?: boolean;
}) {
  const gridRef = useRef<HTMLDivElement>(null);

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
  }, [properties]);

  return (
    <section className="py-16 sm:py-24 bg-[#F4F7FA]/70 border-y border-[#E2E8F0]/70">
      <div className="vv-wrap">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <span className="vv-tag">OUR PROPERTIES</span>
            <TextReveal
              as="h2"
              text="Explore Places Worth Owning."
              highlightWords={["Owning"]}
              className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
            />
          </div>

          <MagneticButton
            href="/properties"
            variant="white-arrow"
            showArrowCircle
          >
            View All Properties
          </MagneticButton>
        </div>

        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {properties.slice(0, 6).map((property) => (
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
    <section className="vv-wrap py-12 sm:py-16">
      <div
        ref={bandRef}
        className="relative overflow-hidden rounded-[28px] bg-[#090D12] text-white px-6 sm:px-10 lg:px-14 py-14 sm:py-16"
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
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <span className="vv-tag vv-tag-dark">WHY V.V PROPERTIES</span>
              <TextReveal
                as="h2"
                text="Clarity in Every Step."
                className="mt-4 text-[32px] sm:text-[42px] lg:text-[48px] font-medium leading-[1.08] tracking-[-0.025em] text-white"
              />
            </div>
            <p className="text-[15px] sm:text-[16px] text-white/70 max-w-md">
              A focused, buyer-first approach to discovering plots, homes, and
              commercial real estate in Coimbatore.
            </p>
          </div>

          {/* Cleanly aligned 4-Column Architectural Track — ball glides along line on hover */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-7">
            {WHY_CHOOSE_ITEMS.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.num}
                  data-stat-item
                  className="group relative pl-6 py-2 flex flex-col justify-between"
                >
                  {/* Vertical Track Line */}
                  <div
                    data-stat-line
                    className="absolute left-0 top-1 bottom-1 w-px origin-bottom bg-white/25 transition-colors duration-300 group-hover:bg-[#38BDF8]/70"
                  />

                  {/* Moving Ball on the Vertical Line */}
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
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-white/70">
                      {item.desc}
                    </p>
                  </div>

                  <p className="mt-5 pt-3 border-t border-white/10 text-[12px] font-medium text-[#38BDF8]/85">
                    {item.detail}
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

  return (
    <section className="py-16 sm:py-24">
      <div className="vv-wrap">
        {/* Centered Header */}
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-12">
          <ScrollReveal>
            <span className="vv-tag">PROPERTY CATEGORIES</span>
          </ScrollReveal>
          <TextReveal
            as="h2"
            text="Opportunities Across Every Format."
            highlightWords={["Format"]}
            className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
          />
          <ScrollReveal delay={0.1}>
            <p className="mt-3 text-[16px] sm:text-[17px] text-[#737373] max-w-xl">
              Explore residential plots, independent homes, villas, commercial
              properties, and land investment parcels across Coimbatore.
            </p>
          </ScrollReveal>
        </div>

        {/* Expanding Architectural Photo Accordion (Builders Pollachi .strips pattern) */}
        <ScrollReveal>
          <div className="flex flex-col lg:flex-row gap-3 lg:h-[480px]">
            {CATEGORIES.map((cat, idx) => {
              const isActive = activeIndex === idx;
              return (
                <Link
                  key={cat.title}
                  href={cat.href}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  aria-label={cat.title}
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
                  {/* Plain img fills the flex item reliably during smooth width transitions */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.image}
                    alt={cat.title}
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

                  {/* Index Pill */}
                  <span className="absolute top-4 left-4 z-10 inline-flex items-center justify-center h-8 px-3 rounded-full bg-[#090D12]/65 backdrop-blur-md border border-white/15 text-[11px] font-medium tracking-[0.12em] text-white">
                    {cat.index}
                  </span>

                  {/* Caption — Crisp vertical label on collapsed strips, horizontal on active strip */}
                  <span
                    className={cn(
                      "absolute z-10 left-6 bottom-6 text-white font-medium whitespace-nowrap origin-bottom-left transition-all duration-500",
                      isActive
                        ? "text-[24px] sm:text-[28px] lg:transform-none"
                        : "text-[20px] lg:[transform:rotate(-90deg)_translate(0,100%)]"
                    )}
                  >
                    {cat.title}
                  </span>

                  {/* Active Subtitle + Sky-Blue Arrow */}
                  <div
                    className={cn(
                      "hidden lg:flex absolute bottom-6 right-6 z-10 items-center gap-4 transition-all duration-300",
                      isActive
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-2 pointer-events-none"
                    )}
                  >
                    <p className="text-[14px] text-white/85 max-w-[240px] text-right leading-snug">
                      {cat.subtitle}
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
  return (
    <section className="vv-wrap py-12 sm:py-16">
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-[28px] bg-[#090D12] text-white min-h-[380px] sm:min-h-[440px] flex items-center">
          <Image
            src="/images/cta-twilight.jpg"
            alt="Luxury contemporary architecture at twilight"
            fill
            sizes="100vw"
            className="object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090D12]/92 via-[#090D12]/70 to-[#090D12]/40" />

          <div className="relative z-10 px-6 sm:px-12 lg:px-16 py-12 max-w-3xl">
            <span className="vv-tag vv-tag-dark">READY TO EXPLORE</span>
            <TextReveal
              as="h2"
              text="Your Next Chapter Starts Here."
              className="mt-5 text-[34px] sm:text-[48px] lg:text-[58px] font-medium leading-[1.06] tracking-[-0.025em] text-white"
            />
            <p className="mt-4 text-[16px] sm:text-[18px] text-white/80 max-w-xl">
              Browse available residential plots, villas, houses, and investment
              properties curated across Coimbatore.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <MagneticButton
                href="/properties"
                variant="sky"
                showArrowCircle={false}
              >
                Explore Available Properties
              </MagneticButton>
              <MagneticButton
                href="/contact"
                variant="white-arrow"
                showArrowCircle
              >
                Schedule a Visit
              </MagneticButton>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
