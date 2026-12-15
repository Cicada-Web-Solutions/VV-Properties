"use client";

import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { TextReveal } from "@/components/animations/TextReveal";
import {
  FacebookIcon,
  InstagramIcon,
  ThreadsIcon,
  WhatsAppIcon,
  YoutubeIcon,
} from "@/components/ui/BrandIcons";
import { buildWhatsAppUrl } from "@/lib/utils/format";
import type { SiteSettings } from "@/types/database";
import {
  useLiveCopy,
  useLiveSettings,
} from "@/components/providers/LiveDataProvider";

export function ContactSection({ settings }: { settings: SiteSettings }) {
  const liveSettings = useLiveSettings(settings);
  const copy = useLiveCopy();
  const whatsappUrl = buildWhatsAppUrl(
    liveSettings.whatsapp_number?.trim() || "+919994889227",
    "Hello V.V Properties, I would like to enquire about properties in Coimbatore."
  );

  const socialItems = [
    {
      label: "Instagram",
      href: liveSettings.instagram_url || "#contact",
      icon: InstagramIcon,
      configured: Boolean(liveSettings.instagram_url),
      isText: false,
    },
    {
      label: "WhatsApp",
      href: whatsappUrl || "#contact",
      icon: WhatsAppIcon,
      configured: Boolean(whatsappUrl),
      isText: false,
    },
    {
      label: "Facebook",
      href: liveSettings.facebook_url || "#contact",
      icon: FacebookIcon,
      configured: Boolean(liveSettings.facebook_url),
      isText: false,
    },
    {
      label: "Threads",
      href: liveSettings.threads_url || "#contact",
      icon: ThreadsIcon,
      configured: Boolean(liveSettings.threads_url),
      isText: false,
    },
    {
      label: "YouTube",
      href: liveSettings.youtube_url || "#contact",
      icon: YoutubeIcon,
      configured: Boolean(liveSettings.youtube_url),
      isText: false,
    },
    {
      label: "Google Business Profile",
      href: liveSettings.google_business_url,
      icon: null,
      configured: Boolean(liveSettings.google_business_url),
      isText: true,
    },
  ];

  return (
    <section
      id="contact"
      className="py-10 sm:py-16 lg:py-20 bg-[#F4F7FA]/80 border-t border-[#E2E8F0]"
    >
      <div className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-10 lg:gap-16 items-start">
          {/* Left Editorial Contact Details */}
          <ScrollReveal>
            <span className="vv-tag">{copy.contact_tag}</span>
            <TextReveal
              as="h2"
              text={copy.contact_title}
              highlightWords={["Property", "Project"]}
              className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]"
            />
            <p className="mt-4 text-[16px] sm:text-[17px] leading-relaxed text-[#737373] max-w-md">
              {copy.contact_subtitle}
            </p>

            <div className="mt-8 space-y-4">
              <div className="rounded-[22px] bg-white border border-[#E2E8F0] p-5 flex items-start gap-3.5">
                <MapPin className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#737373]">
                    Office Location
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-[#111111]">
                    {liveSettings.office_address}
                  </p>
                </div>
              </div>

              <div className="rounded-[22px] bg-white border border-[#E2E8F0] p-5 flex items-start gap-3.5">
                <Clock className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#737373]">
                    Business Hours
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-[#111111]">
                    {liveSettings.business_hours}
                  </p>
                </div>
              </div>

              {(liveSettings.phone || liveSettings.email) && (
                <div className="rounded-[22px] bg-white border border-[#E2E8F0] p-5 space-y-2.5">
                  {liveSettings.phone && (
                    <div className="flex items-center gap-3 text-[15px]">
                      <Phone className="h-4 w-4 text-[#0284C7]" />
                      <a
                        href={`tel:${liveSettings.phone.replace(/\s+/g, "")}`}
                        className="font-medium text-[#111111] hover:text-[#0284C7]"
                      >
                        {liveSettings.phone}
                      </a>
                    </div>
                  )}
                  {liveSettings.email && (
                    <div className="flex items-center gap-3 text-[15px]">
                      <Mail className="h-4 w-4 text-[#0284C7]" />
                      <a
                        href={`mailto:${liveSettings.email}`}
                        className="font-medium text-[#111111] hover:text-[#0284C7]"
                      >
                        {liveSettings.email}
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Social Icons Row: Instagram, WhatsApp, Facebook, LinkedIn, X, Google (G) */}
              <div className="rounded-[22px] bg-white border border-[#E2E8F0] p-5">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#737373] mb-3">
                  Connect With Us
                </p>
                <div className="flex flex-nowrap sm:flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2.5">
                  {socialItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.label}
                        href={item.href}
                        target={item.configured ? "_blank" : undefined}
                        rel={item.configured ? "noopener noreferrer" : undefined}
                        aria-label={item.label}
                        title={
                          item.configured
                            ? item.label
                            : `${item.label} (configurable in Admin Settings)`
                        }
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F4F7FA] text-[#111111] hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all text-sm font-semibold"
                      >
                        {item.isText ? "G" : Icon ? <Icon className="h-4 w-4" /> : null}
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Right Form Card */}
          <ScrollReveal
            delay={0.1}
            className="rounded-[28px] bg-white border border-[#E2E8F0] p-6 sm:p-8 lg:p-10 shadow-[0_12px_40px_rgba(9,13,18,0.04)]"
          >
            <EnquiryForm
              whatsappNumber={liveSettings.whatsapp_number}
              sourcePage="/"
            />
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
