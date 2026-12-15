"use client";

import Link from "next/link";
import Image from "next/image";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  ThreadsIcon,
  WhatsAppIcon,
  YoutubeIcon,
} from "@/components/ui/BrandIcons";
import type { SiteSettings } from "@/types/database";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { buildWhatsAppUrl, formatShortLocation } from "@/lib/utils/format";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";
import {
  useLiveCopy,
  useLiveProperties,
  useLiveSettings,
} from "@/components/providers/LiveDataProvider";

const FALLBACK_LOCATIONS = [
  "Saibaba Colony",
  "Saravanampatti",
  "Vadavalli",
  "Peelamedu",
  "Kalapatti",
];

export function Footer({
  settings,
  initialLocations = [],
}: {
  settings: SiteSettings;
  initialLocations?: string[];
}) {
  const liveSettings = useLiveSettings(settings);
  const copy = useLiveCopy();
  const liveProperties = useLiveProperties([]);

  const whatsappUrl = buildWhatsAppUrl(
    liveSettings.whatsapp_number?.trim() || "+919994889227",
    "Hello V.V Properties, I would like to enquire about properties in Coimbatore."
  );

  const dynamicLocations = Array.from(
    new Set(
      liveProperties
        .map((p) => formatShortLocation(p.location))
        .filter((loc): loc is string => Boolean(loc))
    )
  ).slice(0, 8);

  const normalizedInitialLocations = Array.from(
    new Set(
      initialLocations
        .map((l) => formatShortLocation(l))
        .filter((loc): loc is string => Boolean(loc))
    )
  ).slice(0, 8);

  const footerLocations =
    dynamicLocations.length > 0
      ? dynamicLocations
      : normalizedInitialLocations.length > 0
      ? normalizedInitialLocations
      : FALLBACK_LOCATIONS;

  const socialItems = [
    {
      label: "Instagram",
      href: liveSettings.instagram_url || "/contact#contact-form",
      configured: Boolean(liveSettings.instagram_url),
      icon: InstagramIcon,
      isText: false,
    },
    {
      label: "WhatsApp",
      href: whatsappUrl || "/contact#contact-form",
      configured: Boolean(whatsappUrl),
      icon: WhatsAppIcon,
      isText: false,
    },
    {
      label: "Facebook",
      href: liveSettings.facebook_url || "/contact#contact-form",
      configured: Boolean(liveSettings.facebook_url),
      icon: FacebookIcon,
      isText: false,
    },
    {
      label: "Threads",
      href: liveSettings.threads_url || "/contact#contact-form",
      configured: Boolean(liveSettings.threads_url),
      icon: ThreadsIcon,
      isText: false,
    },
    {
      label: "YouTube",
      href: liveSettings.youtube_url || "/contact#contact-form",
      configured: Boolean(liveSettings.youtube_url),
      icon: YoutubeIcon,
      isText: false,
    },
    {
      label: "Google Business Profile",
      href: liveSettings.google_business_url || "/contact#contact-form",
      configured: Boolean(liveSettings.google_business_url),
      icon: null,
      isText: true,
    },
  ];

  return (
    <footer className="vv-wrap pt-4 sm:pt-6 pb-20 md:pb-6">
      <div className="rounded-[28px] bg-[#090D12] text-white px-5 sm:px-10 lg:px-14 py-10 lg:py-14">
        {/* Top Editorial Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/15">
          <h2 className="text-[32px] sm:text-[44px] lg:text-[58px] font-medium leading-[1.06] tracking-[-0.025em] max-w-[14ch]">
            {copy.footer_headline.includes("Coimbatore") ? (
              <>
                {copy.footer_headline.replace(/Coimbatore\.?$/, "")}
                <span className="text-[#38BDF8]">Coimbatore.</span>
              </>
            ) : (
              copy.footer_headline
            )}
          </h2>
          <MagneticButton href="/contact" variant="white-arrow" showArrowCircle>
            {copy.footer_cta_button}
          </MagneticButton>
        </div>

        {/* Cleanly Aligned 5-Column Directory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.6fr_0.75fr_0.95fr_0.85fr_1.35fr] gap-10 py-12 items-start">
          {/* Brand Column with Real Estate Developer Positioning */}
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                <Image
                  src={liveSettings.logo_url || "/assets/logo.png"}
                  alt={`${liveSettings.business_name} Logo`}
                  width={40}
                  height={40}
                  unoptimized={shouldBypassImageOptimizer(liveSettings.logo_url)}
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="text-xl tracking-[-0.03em] font-semibold text-white">
                V.V Properties
              </span>
            </Link>

            <p className="mt-4 text-[14.5px] leading-[1.7] text-white/70 max-w-sm">
              {copy.footer_about}
            </p>

            {/* Social Icons matching Contact Channels (no X link) */}
            <div className="mt-6 flex flex-nowrap sm:flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2.5">
              {socialItems.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.configured ? "_blank" : undefined}
                    rel={item.configured ? "noopener noreferrer" : undefined}
                    aria-label={item.label}
                    title={item.label}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all text-sm font-semibold"
                  >
                    {item.isText ? "G" : Icon ? <Icon className="h-4 w-4" /> : null}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Pages */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              {copy.footer_pages_heading}
            </p>
            <ul className="space-y-3 text-[15px] text-white/80">
              <li>
                <Link href="/" className="hover:text-[#38BDF8] transition-colors">
                  {copy.nav_home}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#38BDF8] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#38BDF8] transition-colors">
                  {copy.nav_services}
                </Link>
              </li>
              <li>
                <Link href="/blogs" className="hover:text-[#38BDF8] transition-colors">
                  {copy.nav_blogs}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#38BDF8] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Our Properties */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              {copy.footer_projects_heading}
            </p>
            <ul className="space-y-3 text-[15px] text-white/80">
              <li>
                <Link
                  href="/properties"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  All Properties
                </Link>
              </li>
              <li>
                <Link
                  href="/reels"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Reels &amp; Video Tours
                </Link>
              </li>
              <li>
                <Link
                  href="/blogs"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Developer Insights
                </Link>
              </li>
            </ul>
          </div>

          {/* Dynamic Locations derived from Projects */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              {copy.footer_locations_heading}
            </p>
            <ul className="space-y-3 text-[15px] text-white/80">
              {footerLocations.map((location) => (
                <li key={location}>
                  <Link
                    href={`/properties?location=${encodeURIComponent(location)}`}
                    className="hover:text-[#38BDF8] transition-colors"
                  >
                    {location}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              {copy.footer_office_heading}
            </p>
            <ul className="space-y-3 text-[15px] text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#38BDF8] shrink-0 mt-1" />
                <span>{liveSettings.office_address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-[#38BDF8] shrink-0 mt-1" />
                <span>{liveSettings.business_hours}</span>
              </li>
              {liveSettings.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-[#38BDF8] shrink-0" />
                  <a
                    href={`tel:${liveSettings.phone.replace(/\s+/g, "")}`}
                    className="hover:text-[#38BDF8] transition-colors"
                  >
                    {liveSettings.phone}
                  </a>
                </li>
              )}
              {liveSettings.email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-[#38BDF8] shrink-0" />
                  <a
                    href={`mailto:${liveSettings.email}`}
                    className="hover:text-[#38BDF8] transition-colors"
                  >
                    {liveSettings.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[13px] text-white/55">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              © 2026 {liveSettings.business_name}. {copy.footer_copyright_suffix}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>{copy.footer_region_label}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
