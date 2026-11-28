import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  Check,
  Compass,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  ShieldCheck,
} from "lucide-react";
import { PropertyGallery } from "@/components/properties/PropertyGallery";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import {
  getPropertyBySlug,
  getSimilarProperties,
  getSiteSettings,
} from "@/lib/data/queries";
import { DEMO_PROPERTIES } from "@/lib/data/demo-data";
import {
  buildWhatsAppUrl,
  cn,
  formatArea,
  formatPropertyPrice,
} from "@/lib/utils/format";

export function generateStaticParams() {
  return DEMO_PROPERTIES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) {
    return { title: "Property Not Found" };
  }

  const cover =
    property.cover_image_url ||
    property.images?.[0]?.image_url ||
    "/images/villa-duplex.jpg";

  return {
    title: property.title,
    description:
      property.short_description ||
      `${property.property_type} in ${property.location} by V.V Properties, Coimbatore.`,
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: {
      title: `${property.title} · V.V Properties`,
      description: property.short_description,
      images: [{ url: cover }],
    },
  };
}

async function PropertyDetailContent({ slug }: { slug: string }) {
  const [property, settings] = await Promise.all([
    getPropertyBySlug(slug),
    getSiteSettings(),
  ]);

  if (!property) {
    notFound();
  }

  const similar = await getSimilarProperties(property, 3);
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

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hello V.V Properties, I am interested in "${property.title}" (${property.location}). Please share details and site visit options.`
  );

  const mapEmbedUrl =
    property.latitude && property.longitude
      ? `https://www.google.com/maps?q=${property.latitude},${property.longitude}&z=15&output=embed`
      : null;

  const statusTone = {
    Available: "bg-[#E0F2FE] text-[#0284C7] border-[#38BDF8]/40",
    Booked: "bg-amber-50 text-amber-800 border-amber-200",
    Sold: "bg-[#111111] text-white border-[#111111]",
  }[property.availability_status];

  return (
    <div className="pt-28 sm:pt-36 pb-16">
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

          {property.is_demo && (
            <span className="rounded-full bg-[#E0F2FE] px-4 py-1.5 text-xs font-medium text-[#0284C7]">
              Illustrative Sample Listing · Replace via Admin Dashboard
            </span>
          )}
        </div>

        {/* Title & Key Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span
              className={cn(
                "px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.08em] border",
                statusTone
              )}
            >
              {property.availability_status}
            </span>
            <span className="px-3.5 py-1 rounded-full text-xs font-medium bg-[#F4F7FA] border border-[#E2E8F0] text-[#111111]">
              {property.property_type}
            </span>
            {property.is_featured && (
              <span className="px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.08em] bg-[#38BDF8] text-[#090D12]">
                Featured
              </span>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="text-[32px] sm:text-[46px] lg:text-[54px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]">
                {property.title}
              </h1>
              <p className="mt-3 inline-flex items-center gap-2 text-[16px] text-[#737373]">
                <MapPin className="h-4 w-4 text-[#0284C7]" />
                <span>
                  {property.location}
                  {property.micro_location ? ` · ${property.micro_location}` : ""}
                </span>
              </p>
            </div>

            <div className="lg:text-right">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#737373]">
                {property.price_on_request ? "Pricing" : "Guide Price"}
              </p>
              <p className="mt-0.5 text-[28px] sm:text-[36px] font-semibold tracking-[-0.02em] text-[#090D12]">
                {priceDisplay}
              </p>
            </div>
          </div>
        </div>

        {/* Main 2-Column Content + Sticky Enquiry Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-10 items-start">
          <div className="space-y-10">
            <PropertyGallery images={galleryImages} title={property.title} />

            {/* Key Specifications Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                  Type
                </p>
                <p className="mt-1 text-[15px] font-medium text-[#111111]">
                  {property.property_type}
                </p>
              </div>
              <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                  Total Area
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#111111]">
                  <Maximize2 className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>{areaDisplay || "On Request"}</span>
                </p>
              </div>
              <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                  Dimensions
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#111111]">
                  <Compass className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>{property.plot_dimensions || "Contact Team"}</span>
                </p>
              </div>
              <div className="rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
                  Status
                </p>
                <p className="mt-1 text-[15px] font-medium text-[#111111]">
                  {property.availability_status}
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

            {/* Map Location — ONLY if coordinates or map_url supplied */}
            {(mapEmbedUrl || property.map_url) && (
              <div className="rounded-[28px] overflow-hidden border border-[#E2E8F0] bg-[#F4F7FA]">
                <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
                  <h3 className="text-base font-medium text-[#111111]">
                    Property Location Map
                  </h3>
                  {property.map_url && (
                    <a
                      href={property.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-[#0284C7] hover:underline"
                    >
                      Open in Google Maps ↗
                    </a>
                  )}
                </div>
                {mapEmbedUrl && (
                  <iframe
                    title={`${property.title} Map`}
                    src={mapEmbedUrl}
                    className="w-full h-[320px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                )}
              </div>
            )}
          </div>

          {/* Sticky Right Enquiry Card */}
          <aside className="lg:sticky lg:top-28 space-y-5">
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
                whatsappNumber={settings.whatsapp_number}
                sourcePage={`/properties/${property.slug}`}
                compact
                dark
              />

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1FA855] text-white py-3.5 text-sm font-medium hover:opacity-95 transition-opacity"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Direct WhatsApp Enquiry</span>
                </a>
              )}
            </div>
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

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense
      fallback={
        <div className="vv-wrap pt-36 pb-20">
          <div className="h-[460px] rounded-[28px] bg-[#F4F7FA] animate-pulse" />
        </div>
      }
    >
      <PropertyDetailContent slug={slug} />
    </Suspense>
  );
}
