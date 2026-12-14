import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ServiceDetailClient } from "@/components/services/ServiceDetailClient";
import { getServiceBySlug, SERVICES_DATA } from "@/lib/data/services-data";
import { getSiteSettings } from "@/lib/data/queries";

export function generateStaticParams() {
  return SERVICES_DATA.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return { title: "Service Not Found" };

  return {
    title: service.title,
    description: service.summary,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: {
      title: `${service.title} · V.V Properties Coimbatore`,
      description: service.summary,
      images: [{ url: service.image }],
    },
  };
}

async function ServiceDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  const settings = await getSiteSettings();
  return <ServiceDetailClient service={service} initialSettings={settings} />;
}

export default function ServiceDetailPage({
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
      <ServiceDetailContent params={params} />
    </Suspense>
  );
}
