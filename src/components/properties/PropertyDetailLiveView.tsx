"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Compass,
  ExternalLink,
  MapPin,
  Maximize2,
  Navigation,
  ShieldCheck,
  Video,
} from "lucide-react";
import { PropertyGallery } from "@/components/properties/PropertyGallery";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { TextReveal } from "@/components/animations/TextReveal";
import {
  useLiveProperties,
  useLivePropertyBySlug,
  useLiveSettings,
} from "@/components/providers/LiveDataProvider";
import {
  cn,
  formatArea,
  formatPropertyPrice,
  getInstagramEmbedUrl,
  getYouTubeEmbedUrl,
} from "@/lib/utils/format";
import {
  isPropertyPubliclyVisible,
  normalizeAvailabilityStatus,
  type Property,
  type SiteSettings,
} from "@/types/database";

export function PropertyDetailLiveView({
  slug,
  initialProperty,
  initialSettings,
  initialSimilar,
}: {
  slug: string;
  initialProperty: Property;
  initialSettings: SiteSettings;
  initialSimilar: Property[];
}) {
  const { property, removed } = useLivePropertyBySlug(slug, initialProperty);
  const liveSettings = useLiveSettings(initialSettings);
  const allLiveProperties = useLiveProperties(initialSimilar);

  if (removed || !isPropertyPubliclyVisible(property)) {
    return (
      <div className="pt-28 sm:pt-36 pb-16">
        <div className="vv-wrap max-w-2xl text-center">
          <div className="rounded-[28px] border border-[#E2E8F0] bg-[#F4F7FA] p-10 space-y-4">
            <h1 className="text-2xl sm:text-3xl font-medium text-[#111111]">
              This listing is no longer available
            </h1>
            <p className="text-[15px] text-[#737373]">
              The project you were viewing is currently unavailable, sold out,
              or has been unpublished by our team. Explore other active projects
              across Coimbatore.
            </p>
            <div className="pt-2">
              <Link
                href="/properties"
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-3 text-sm font-medium transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Browse Available Properties</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const status = normalizeAvailabilityStatus(property.availability_status);
  const statusBadgeClass =
    status === "Prelaunch" || status === "Upcoming"
      ? "bg-[#E0F2FE] text-[#0284C7] border border-[#38BDF8]/40"
      : "bg-emerald-50 text-emerald-700 border border-emerald-200";

  const similar = allLiveProperties
    .filter(
      (p) =>
        isPropertyPubliclyVisible(p) &&
        p.id !== property.id &&
        p.slug !== property.slug
    )
    .sort((a, b) => {
      const aScore =
        (a.property_type === property.property_type ? 2 : 0) +
        (a.location === property.location ? 1 : 0);
      const bScore =
        (b.property_type === property.property_type ? 2 : 0) +
        (b.location === property.location ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 3);

  const priceDisplay = formatPropertyPrice(property);
  const areaDisplay = formatArea(property.area_value, property.area_unit);

  const galleryImages =
    property.images && property.images.length > 0
      ? property.images
      : property.cover_image_url
      ? [
          {
            id: "cover",
            image_url: property.cover_image_url,
            alt_text: property.title,
          },
        ]
      : [];

  return (
    <div className="pt-24 sm:pt-32 lg:pt-36 pb-12 sm:pb-16">
      <div className="vv-wrap">
        {/* Back Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#111111] hover:border-[#38BDF8] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Properties</span>
          </Link>
        </div>

        {/* Title & Key Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span className="px-3.5 py-1 rounded-full text-xs font-medium bg-[#F4F7FA] border border-[#E2E8F0] text-[#111111]">
              {property.property_type}
            </span>
            {property.is_featured && (
              <span className="px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.08em] bg-[#38BDF8] text-[#090D12]">
                Featured
              </span>
            )}
            <span
              className={cn(
                "px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.08em]",
                statusBadgeClass
              )}
            >
              {status}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <TextReveal
                as="h1"
                immediate
                text={property.title}
                className="text-[32px] sm:text-[46px] lg:text-[54px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
              />
              <ScrollReveal immediate delay={0.14}>
                <p className="mt-3 inline-flex items-center gap-2 text-[16px] text-[#737373]">
                  <MapPin className="h-4 w-4 text-[#0284C7]" />
                  <span>
                    {property.location}
                    {property.micro_location
                      ? ` · ${property.micro_location}`
                      : ""}
                  </span>
                </p>
              </ScrollReveal>
            </div>

            <ScrollReveal immediate delay={0.18} className="lg:text-right">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#737373]">
                {property.price_on_request ? "Pricing" : "Guide Price"}
              </p>
              <p className="mt-0.5 text-[28px] sm:text-[36px] font-semibold tracking-[-0.02em] text-[#090D12]">
                {priceDisplay}
              </p>
            </ScrollReveal>
          </div>
        </div>

        {/* Main 2-Column Content + Sticky Enquiry Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-10 items-start">
          <ScrollReveal immediate delay={0.12} className="space-y-10">
            <PropertyGallery images={galleryImages} title={property.title} />

            {/* Key Specifications Grid */}
            <div className={`grid grid-cols-1 ${areaDisplay ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-4`}>
              <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                  Type
                </p>
                <p className="mt-1 text-[15px] font-medium text-[#111111]">
                  {property.property_type}
                </p>
              </div>
              {areaDisplay && (
                <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                    Total Area
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#111111]">
                    <Maximize2 className="h-3.5 w-3.5 text-[#0284C7]" />
                    <span>{areaDisplay}</span>
                  </p>
                </div>
              )}
              <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                  Dimensions
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#111111]">
                  <Compass className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>{property.plot_dimensions || "Contact Team"}</span>
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-4">
              <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#111111]">
                Property Overview
              </h2>
              <div className="space-y-4 text-[16px] leading-[1.7] text-[#737373] whitespace-pre-line">
                {property.description}
              </div>
            </div>

            {/* Approval Details — ONLY shown when explicitly supplied */}
            {property.approval_details && (
              <div className="rounded-[24px] bg-[#E0F2FE]/50 border border-[#38BDF8]/40 p-6 flex items-start gap-3.5">
                <ShieldCheck className="h-6 w-6 text-[#0284C7] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-[#090D12]">
                    Approval Information
                  </h3>
                  <p className="mt-1 text-[15px] text-[#111111]">
                    {property.approval_details}
                  </p>
                </div>
              </div>
            )}

            {/* Amenities & Landmarks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {property.amenities.length > 0 && (
                <div className="rounded-[24px] bg-[#F4F7FA] border border-[#E2E8F0] p-6">
                  <h3 className="text-lg font-medium text-[#111111] mb-4">
                    Highlights &amp; Amenities
                  </h3>
                  <ul className="space-y-2.5">
                    {property.amenities.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] text-[#111111]"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#38BDF8]/25 text-[#0284C7] mt-0.5">
                          <Check className="h-3 w-3 stroke-[2.5]" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {property.nearby_landmarks.length > 0 && (
                <div className="rounded-[24px] bg-[#F4F7FA] border border-[#E2E8F0] p-6">
                  <h3 className="text-lg font-medium text-[#111111] mb-4">
                    Nearby Landmarks
                  </h3>
                  <ul className="space-y-2.5">
                    {property.nearby_landmarks.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] text-[#111111]"
                      >
                        <Navigation className="h-4 w-4 text-[#0284C7] shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Property Videos */}
            {property.videos && property.videos.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <Video className="h-5 w-5 text-[#0284C7]" />
                  <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#111111]">
                    Property Video Tours
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {property.videos.map((vid, idx) => {
                    const ytEmbed =
                      vid.source_type === "youtube"
                        ? getYouTubeEmbedUrl(vid.url)
                        : getYouTubeEmbedUrl(vid.url);
                    const igEmbed =
                      vid.source_type === "instagram" || !ytEmbed
                        ? getInstagramEmbedUrl(vid.url)
                        : null;
                    const isDirectClip =
                      !ytEmbed &&
                      !igEmbed &&
                      (vid.source_type === "uploaded" ||
                        /\.(mp4|webm|mov|m4v)(\?|$)/i.test(vid.url) ||
                        vid.url.startsWith("/api/media/"));

                    return (
                      <div
                        key={vid.id || `${vid.url}-${idx}`}
                        className="rounded-[22px] border border-[#E2E8F0] bg-[#F4F7FA] overflow-hidden"
                      >
                        <div className="aspect-video w-full bg-[#090D12] relative">
                          {ytEmbed ? (
                            <iframe
                              title={vid.title || `${property.title} Video ${idx + 1}`}
                              src={ytEmbed}
                              className="h-full w-full border-0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              loading="lazy"
                            />
                          ) : igEmbed ? (
                            <iframe
                              title={vid.title || `${property.title} Instagram Reel`}
                              src={igEmbed}
                              className="h-full w-full border-0 bg-white"
                              loading="lazy"
                            />
                          ) : isDirectClip ? (
                            <video
                              src={vid.url}
                              controls
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex flex-col items-center justify-center p-5 text-center text-white space-y-2">
                              <Video className="h-7 w-7 text-[#38BDF8]" />
                              <p className="text-sm font-medium">
                                {vid.title || `Video Walkthrough ${idx + 1}`}
                              </p>
                              <a
                                href={vid.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-1.5 text-xs font-semibold hover:bg-white transition-colors"
                              >
                                Watch Video <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </div>
                          )}
                        </div>
                        <div className="px-4 py-3 flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[#111111] truncate">
                            {vid.title || `Video Tour ${idx + 1}`}
                          </p>
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] hover:underline shrink-0"
                          >
                            Open <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Area & Neighbourhood General Location Map */}
            <div className="rounded-[24px] bg-[#F4F7FA] border border-[#E2E8F0] overflow-hidden">
              <div className="p-6 flex items-start gap-3.5">
                <MapPin className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-[#111111]">
                    Area &amp; Neighbourhood
                  </h3>
                  <p className="mt-1 text-[15px] text-[#737373]">
                    {property.location}
                    {property.micro_location
                      ? ` · ${property.micro_location}`
                      : ""}
                    . Request a guided site visit via the enquiry form to
                    inspect the exact plot and surroundings with our team.
                  </p>
                </div>
              </div>
              <div className="border-t border-[#E2E8F0] bg-white">
                <iframe
                  title={`${property.location} General Location Map`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    `${property.location}, Coimbatore, Tamil Nadu`
                  )}&z=14&output=embed`}
                  className="w-full h-[280px] sm:h-[320px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </ScrollReveal>

          {/* Sticky Right Enquiry Card */}
          <aside className="lg:sticky lg:top-28 space-y-5">
            <ScrollReveal immediate delay={0.2}>
              <div className="rounded-[28px] bg-[#090D12] text-white p-6 sm:p-8 shadow-[0_20px_60px_rgba(9,13,18,0.16)]">
                <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#38BDF8]">
                  Enquire Now
                </span>
                <h2 className="mt-2 text-2xl font-medium tracking-[-0.02em]">
                  Schedule a Site Visit
                </h2>
                <p className="mt-1.5 mb-6 text-sm text-white/70">
                  Request pricing details, floor/layout plans, or arrange an
                  accompanied walkthrough.
                </p>

                <EnquiryForm
                  propertyId={property.is_demo ? null : property.id}
                  propertyTitle={property.title}
                  whatsappNumber={liveSettings.whatsapp_number}
                  sourcePage={`/properties/${property.slug}`}
                  compact
                  dark
                />
              </div>
            </ScrollReveal>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E2E8F0]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="vv-tag">SIMILAR OPPORTUNITIES</span>
                <h2 className="mt-3 text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#111111]">
                  Explore Nearby Listings
                </h2>
              </div>
              <Link
                href="/properties"
                className="text-sm font-medium text-[#0284C7] hover:underline"
              >
                View all properties →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
