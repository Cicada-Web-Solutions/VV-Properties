"use client";

import Image from "next/image";
import { Compass, Eye, Handshake, MapPin, ShieldCheck } from "lucide-react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { MagneticButton } from "@/components/animations/MagneticButton";
import {
  useLiveCopy,
  useLiveSettings,
} from "@/components/providers/LiveDataProvider";
import type { SiteSettings } from "@/types/database";

const PRINCIPLE_ICONS = [Compass, Eye, ShieldCheck, Handshake];

export function AboutViewClient({
  initialSettings,
}: {
  initialSettings: SiteSettings;
}) {
  const settings = useLiveSettings(initialSettings);
  const copy = useLiveCopy();

  return (
    <div className="pt-24 sm:pt-32 lg:pt-36 pb-12 sm:pb-16">
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <ScrollReveal immediate>
            <span className="vv-tag">{copy.about_tag}</span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={`${copy.about_title_line1}\n${copy.about_title_line2}`}
              highlightWords={["Matter"]}
              className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.18}>
              <p className="mt-6 text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
                {copy.about_subtitle}
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <section className="vv-wrap mt-8 sm:mt-12">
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

      <section className="vv-wrap mt-12 sm:mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-8 sm:gap-10 items-start">
          <ScrollReveal className="rounded-[28px] bg-[#F4F7FA] border border-[#E2E8F0] p-7 sm:p-9">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0284C7]">
              {copy.about_presence_label}
            </p>
            <h2 className="mt-3 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#111111]">
              {copy.about_presence_heading}
            </h2>
            <p className="mt-4 flex items-start gap-2.5 text-[15px] text-[#737373]">
              <MapPin className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
              <span>{settings.office_address}</span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <MagneticButton href="/properties" variant="sky">
                {copy.hero_primary_cta}
              </MagneticButton>
              <a
                href={settings.google_business_url}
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
              {copy.about_story_heading}
            </h2>
            <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#737373]">
              {copy.about_story_p1}
            </p>
            <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#737373]">
              {copy.about_story_p2}
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="vv-wrap mt-12 sm:mt-20">
        <div className="rounded-[28px] bg-[#090D12] text-white px-5 sm:px-10 lg:px-14 py-10 sm:py-14">
          <ScrollReveal>
            <span className="vv-tag vv-tag-dark">{copy.about_how_tag}</span>
          </ScrollReveal>
          <TextReveal
            as="h2"
            text={copy.about_how_title}
            className="mt-4 text-[30px] sm:text-[42px] font-medium tracking-[-0.025em] text-white"
          />

          <ScrollReveal
            staggerSelector="[data-work-card]"
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {copy.about_principles.map((item, idx) => {
              const Icon = PRINCIPLE_ICONS[idx % PRINCIPLE_ICONS.length];
              return (
                <div
                  key={idx}
                  data-work-card
                  className="group rounded-[22px] bg-white/5 border border-white/15 p-6 flex flex-col justify-between transition-all duration-300 ease-out hover:bg-white hover:text-[#111111] hover:border-[#38BDF8] hover:-translate-y-2 hover:shadow-[0_24px_60px_rgba(56,189,248,0.22)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium tracking-[0.14em] text-[#38BDF8] transition-colors group-hover:text-[#0284C7]">
                        0{idx + 1}
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#38BDF8] transition-all duration-300 group-hover:bg-[#E0F2FE] group-hover:text-[#0284C7] group-hover:scale-110">
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-medium text-white transition-colors group-hover:text-[#111111]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-relaxed text-white/70 transition-colors group-hover:text-[#737373]">
                      {item.subtitle}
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
