import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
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

async function ServiceDetailContent({ slug }: { slug: string }) {
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  const settings = await getSiteSettings();
  const otherServices = SERVICES_DATA.filter((s) => s.slug !== service.slug);

  return (
    <div className="pt-28 sm:pt-36 pb-16">
      <div className="vv-wrap">
        <div className="mb-6">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#111111] hover:border-[#38BDF8] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All Services</span>
          </Link>
        </div>

        {/* Hero Header */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal immediate>
            <span className="vv-tag">SERVICE {service.index}</span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={service.title}
              className="text-[36px] sm:text-[52px] lg:text-[62px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.16}>
              <p className="mt-4 text-[18px] sm:text-[20px] leading-[1.55] text-[#737373] max-w-2xl">
                {service.tagline}
              </p>
            </ScrollReveal>
          </div>
        </div>

        {/* Featured Visual */}
        <div className="mt-10">
          <ImageReveal
            immediate
            parallax
            className="aspect-[16/9] max-h-[520px] w-full bg-[#F4F7FA]"
          >
            <Image
              src={service.image}
              alt={service.title}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </ImageReveal>
        </div>

        {/* Content & Sticky Enquiry */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-10 items-start">
          <div className="space-y-12">
            {/* Editorial Overview */}
            <ScrollReveal className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#111111]">
                Overview
              </h2>
              {service.overview.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-[16px] sm:text-[17px] leading-[1.7] text-[#737373]"
                >
                  {paragraph}
                </p>
              ))}
            </ScrollReveal>

            {/* Scope & Deliverables */}
            <ScrollReveal className="rounded-[28px] bg-[#F4F7FA] border border-[#E2E8F0] p-7 sm:p-9">
              <h2 className="text-xl sm:text-2xl font-medium text-[#111111] mb-5">
                What This Service Covers
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {service.deliverables.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-3 rounded-2xl bg-white border border-[#E2E8F0] p-4"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0284C7] mt-0.5">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                    <span className="text-[15px] font-medium text-[#111111]">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* 4-Step Execution Flow */}
            <ScrollReveal>
              <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#111111] mb-6">
                How We Handle It
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {service.process.map((step) => (
                  <div
                    key={step.step}
                    className="rounded-[22px] bg-white border border-[#E2E8F0] p-6 transition-all duration-300 hover:border-[#38BDF8] hover:-translate-y-1"
                  >
                    <span className="text-xs font-semibold tracking-[0.14em] text-[#0284C7]">
                      STEP {step.step}
                    </span>
                    <h3 className="mt-2 text-lg font-medium text-[#111111]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-[#737373]">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>

          {/* Sticky Service Enquiry Sidebar */}
          <aside className="lg:sticky lg:top-28">
            <ScrollReveal
              delay={0.12}
              className="rounded-[28px] bg-[#090D12] text-white p-6 sm:p-8 shadow-[0_20px_60px_rgba(9,13,18,0.16)]"
            >
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#38BDF8]">
                Request Consultation
              </span>
              <h2 className="mt-2 text-2xl font-medium tracking-[-0.02em]">
                Enquire for {service.shortTitle}
              </h2>
              <p className="mt-1.5 mb-6 text-sm text-white/70">
                Share your requirements and our Coimbatore team will guide you
                through the documents and next steps.
              </p>

              <EnquiryForm
                propertyTitle={`Service Enquiry: ${service.title}`}
                whatsappNumber={settings.whatsapp_number}
                sourcePage={`/services/${service.slug}`}
                compact
                dark
              />
            </ScrollReveal>
          </aside>
        </div>

        {/* Other Services */}
        <section className="mt-20 pt-14 border-t border-[#E2E8F0]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="vv-tag">MORE SERVICES</span>
              <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-[#111111]">
                Explore Other Services
              </h2>
            </div>
            <Link
              href="/services"
              className="text-sm font-medium text-[#0284C7] hover:underline"
            >
              View all 6 services →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {otherServices.slice(0, 3).map((item) => (
              <Link
                key={item.slug}
                href={`/services/${item.slug}`}
                className="group rounded-[22px] bg-[#F4F7FA] border border-[#E2E8F0] p-6 flex items-center justify-between gap-4 hover:border-[#38BDF8] hover:bg-white transition-all"
              >
                <div>
                  <p className="text-xs font-semibold text-[#0284C7]">
                    {item.index}
                  </p>
                  <h3 className="mt-1 text-lg font-medium text-[#111111]">
                    {item.title}
                  </h3>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default async function ServiceDetailPage({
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
      <ServiceDetailContent slug={slug} />
    </Suspense>
  );
}
