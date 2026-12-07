import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PropertyDetailLiveView } from "@/components/properties/PropertyDetailLiveView";
import {
  getPropertyBySlug,
  getSimilarProperties,
  getSiteSettings,
} from "@/lib/data/queries";
import { DEMO_PROPERTIES } from "@/lib/data/demo-data";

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
    return {
      title: "Property Details",
      description:
        "View curated residential plots, villas, homes, farmlands, and commercial properties in Coimbatore with V.V Properties.",
    };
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

async function PropertyDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [property, settings] = await Promise.all([
    getPropertyBySlug(slug),
    getSiteSettings(),
  ]);

  if (!property) {
    notFound();
  }

  const similar = await getSimilarProperties(property, 3);

  return (
    <PropertyDetailLiveView
      slug={slug}
      initialProperty={property}
      initialSettings={settings}
      initialSimilar={similar}
    />
  );
}

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="vv-wrap pt-36 pb-20">
          <div className="h-[460px] rounded-[28px] bg-[#F4F7FA] animate-pulse" />
        </div>
      }
    >
      <PropertyDetailContent params={params} />
    </Suspense>
  );
}
