import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Compass, Eye, Handshake, MapPin, ShieldCheck } from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { getSiteSettings } from "@/lib/data/queries";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";

export const metadata: Metadata = {
  title: "About Us · Real Estate Developer & Builder",
  description:
    "About V.V Properties in Saibaba Colony, Coimbatore — a real estate developer and turnkey builder delivering DTCP-approved residential plots, luxury villas, houses, and commercial spaces.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  {
    num: "01",
    title: "Location-First Evaluation",
    body: "We focus on Coimbatore corridors with strong residential livability, road connectivity, and long-term neighbourhood potential.",
    icon: Compass,
  },
  {
    num: "02",
    title: "Clear, Honest Conversations",
    body: "We share available property specifications, pricing, and status details directly so buyers can evaluate without guesswork.",
    icon: Eye,
  },
  {
    num: "03",
    title: "Guided Site Visits",
    body: "From shortlisting relevant formats to walking the site in person, our team coordinates visits tailored to your schedule.",
    icon: ShieldCheck,
  },
  {
    num: "04",
    title: "Dedicated Enquiry Assistance",
    body: "Whether you are purchasing a residential plot, an independent home, or commercial space, we assist throughout your enquiry journey.",
    icon: Handshake,
  },
];

async function AboutContent() {
  const settings = await getSiteSettings();
  return (
    <AboutView
      officeAddress={settings.office_address}
      googleBusinessUrl={settings.google_business_url}
    />
  );
}

function AboutView({
  officeAddress,
  googleBusinessUrl,
}: {
  officeAddress: string;
  googleBusinessUrl: string;
}) {
  return (
    <div className="pt-28 sm:pt-36 pb-16">
      {/* Header */}
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal immediate>
            <span className="vv-tag">ABOUT V.V PROPERTIES</span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={"Focused on Places\nThat Matter."}
              highlightWords={["Matter"]}
              className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.18}>
              <p className="mt-6 text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
                Based in Saibaba Colony, Coimbatore, V.V Properties connects
                families, homebuyers, and investors with residential plots,
                independent houses, villas, commercial spaces, and land
                opportunities across Tamil Nadu.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Large Architectural Frame */}
      <section className="vv-wrap mt-12">
        <ImageReveal parallax className="aspect-[16/9] max-h-[560px] w-full">
          <Image
            src="/images/intro-courtyard.jpg"
            alt="Contemporary residential architecture in Coimbatore"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </ImageReveal>
      </section>

      {/* Editorial Narrative */}
      <section className="vv-wrap mt-16 sm:mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-10 items-start">
          <ScrollReveal className="rounded-[28px] bg-[#F4F7FA] border border-[#E2E8F0] p-7 sm:p-9">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0284C7]">
              Coimbatore Presence
            </p>
            <h2 className="mt-3 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#111111]">
              Rooted in Saibaba Colony
            </h2>
            <p className="mt-4 flex items-start gap-2.5 text-[15px] text-[#737373]">
              <MapPin className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
              <span>{officeAddress}</span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <MagneticButton href="/properties" variant="sky">
                Explore Properties
              </MagneticButton>
              <a
                href={googleBusinessUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-medium text-[#111111] hover:border-[#38BDF8] transition-colors"
              >
                Google Business Profile ↗
              </a>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="space-y-6">
            <h2 className="text-[28px] sm:text-[36px] font-medium leading-[1.15] tracking-[-0.02em] text-[#111111]">
              A deliberate, transparent approach to property discovery.
            </h2>
            <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#737373]">
              Buying land or a home is a milestone decision. Rather than
              overwhelming buyers with cluttered listings, V.V Properties
              emphasizes attentive listening, relevant shortlisting, and clear
              walkthroughs across Coimbatore&apos;s residential and commercial
              corridors.
            </p>
            <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#737373]">
              From residential plots in developing foothills to ready homes in
              established neighbourhoods, our team works closely with you from
              your initial enquiry through site inspection and next steps.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 4 Principles Grid — Hover Color Inversion, Translation & Shadows */}
      <section className="vv-wrap mt-16 sm:mt-24">
        <div className="rounded-[28px] bg-[#090D12] text-white px-6 sm:px-10 lg:px-14 py-12 sm:py-16">
          <ScrollReveal>
            <span className="vv-tag vv-tag-dark">HOW WE WORK</span>
          </ScrollReveal>
          <TextReveal
            as="h2"
            text="What Guides Every Enquiry."
            className="mt-4 text-[30px] sm:text-[42px] font-medium tracking-[-0.025em] text-white"
          />

          <ScrollReveal
            staggerSelector="[data-work-card]"
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  data-work-card
                  className="group rounded-[22px] bg-white/5 border border-white/15 p-6 flex flex-col justify-between transition-all duration-300 ease-out hover:bg-white hover:text-[#111111] hover:border-[#38BDF8] hover:-translate-y-2 hover:shadow-[0_24px_60px_rgba(56,189,248,0.22)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium tracking-[0.14em] text-[#38BDF8] transition-colors group-hover:text-[#0284C7]">
                        {item.num}
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#38BDF8] transition-all duration-300 group-hover:bg-[#E0F2FE] group-hover:text-[#0284C7] group-hover:scale-110">
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-medium text-white transition-colors group-hover:text-[#111111]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-white/70 transition-colors group-hover:text-[#737373]">
                      {item.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}

export default function AboutPage() {
  return (
    <Suspense
      fallback={
        <AboutView
          officeAddress={DEFAULT_SITE_SETTINGS.office_address}
          googleBusinessUrl={DEFAULT_SITE_SETTINGS.google_business_url}
        />
      }
    >
      <AboutContent />
    </Suspense>
  );
}
