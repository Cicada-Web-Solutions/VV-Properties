import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Building2,
  Factory,
  FileCheck2,
  HardHat,
  Home,
  KeyRound,
  Scale,
  ScrollText,
  Store,
  Warehouse,
} from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { ASSET_SECTORS, SERVICES_DATA, type ServiceItem } from "@/lib/data/services-data";

export const metadata: Metadata = {
  title: "Construction & Development Services",
  description:
    "Explore V.V Properties' real estate development and building services in Coimbatore: Turnkey Construction, DTCP & LPA Approvals, Legal Liaison, Deed Registration, Rent & Lease, and Property Management Consultancy.",
  alternates: { canonical: "/services" },
};

const SECTOR_ICONS = [Home, Factory, Warehouse, Store, Building2];

const SERVICE_ICONS: Record<ServiceItem["iconName"], typeof HardHat> = {
  construction: HardHat,
  lease: KeyRound,
  approval: FileCheck2,
  liaison: Scale,
  registration: ScrollText,
  pmc: Building2,
};

export default function ServicesPage() {
  return (
    <div className="pt-28 sm:pt-36 pb-16">
      {/* Header */}
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal immediate>
            <span className="vv-tag">OUR SERVICES</span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={"End-to-End Real Estate\nServices in Coimbatore."}
              highlightWords={["Coimbatore"]}
              className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.16}>
              <p className="mt-5 text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
                From turnkey construction and commercial leasing to DTCP/LPA
                approvals, legal due diligence, Sub-Registrar drafting, and
                ongoing asset management—discover structured support under one
                roof.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 6 Service Cards */}
      <section className="vv-wrap mt-14">
        <ScrollReveal
          staggerSelector="[data-service-overview-card]"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {SERVICES_DATA.map((service) => {
            const ServiceIcon = SERVICE_ICONS[service.iconName];
            return (
            <Link
              key={service.slug}
              href={`/services/${service.slug}`}
              data-service-overview-card
              className="group relative flex flex-col rounded-[28px] bg-white border border-[#E2E8F0] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#38BDF8] hover:shadow-[0_20px_50px_rgba(9,13,18,0.08)]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F7FA]">
                <Image
                  src={service.image}
                  alt={service.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090D12]/60 via-transparent to-transparent" />
                <span className="absolute top-4 left-4 rounded-full bg-[#090D12]/80 backdrop-blur-md text-white px-3 py-1 text-xs font-medium tracking-[0.12em]">
                  {service.index}
                </span>
                <span className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#0284C7] shadow-sm">
                  <ServiceIcon className="h-4 w-4" />
                </span>
              </div>

              <div className="p-7 flex-1 flex flex-col justify-between">
                <div>
                  <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#111111] group-hover:text-[#0284C7] transition-colors">
                    {service.title}
                  </h2>
                  <p className="mt-2.5 text-[15px] text-[#737373] leading-relaxed">
                    {service.summary}
                  </p>

                  <ul className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-1.5 text-[13.5px] text-[#111111]">
                    {service.deliverables.map((d) => (
                      <li key={d} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#0284C7] shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
                  <span className="text-sm font-medium text-[#0284C7]">
                    View Service Details
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] transition-transform duration-300 group-hover:rotate-45 group-hover:bg-[#0284C7] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
            );
          })}
        </ScrollReveal>
      </section>

      {/* Asset Sectors from Brochure */}
      <section className="vv-wrap mt-20">
        <ScrollReveal className="rounded-[28px] bg-[#090D12] text-white px-6 sm:px-10 lg:px-14 py-12 sm:py-16">
          <span className="vv-tag vv-tag-dark">ASSET SECTORS</span>
          <h2 className="mt-4 text-[30px] sm:text-[42px] font-medium tracking-[-0.025em]">
            Sectors We <span className="text-[#38BDF8]">Serve.</span>
          </h2>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {ASSET_SECTORS.map((sector, idx) => {
              const Icon = SECTOR_ICONS[idx % SECTOR_ICONS.length];
              return (
                <div
                  key={sector.title}
                  className="rounded-[22px] bg-white/5 border border-white/15 p-6 transition-all duration-300 hover:bg-white hover:text-[#111111] hover:-translate-y-1.5 group"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#38BDF8]/15 text-[#38BDF8] group-hover:bg-[#E0F2FE] group-hover:text-[#0284C7] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-medium">{sector.title}</h3>
                  <p className="mt-2 text-sm text-white/70 group-hover:text-[#737373] transition-colors">
                    {sector.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 pt-8 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[15px] text-white/75">
              Need help with approvals, registration, or property acquisition in
              Coimbatore?
            </p>
            <MagneticButton href="/contact" variant="sky">
              Speak With Our Team
            </MagneticButton>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
