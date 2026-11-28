import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import type { SiteSettings } from "@/types/database";

export function ContactSection({ settings }: { settings: SiteSettings }) {
  return (
    <section id="contact" className="py-16 sm:py-24 bg-[#F4F7FA]/80 border-t border-[#E2E8F0]">
      <div className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-10 lg:gap-16 items-start">
          {/* Left Editorial Contact Details */}
          <div>
            <span className="vv-tag">GET IN TOUCH</span>
            <h2 className="mt-4 text-[32px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111]">
              Let&apos;s Find the Right{" "}
              <span className="text-[#0284C7]">Property.</span>
            </h2>
            <p className="mt-4 text-[16px] sm:text-[17px] leading-relaxed text-[#737373] max-w-md">
              Share your preferred location, budget, and property type. Our
              Coimbatore team will follow up with relevant options and site
              visit timings.
            </p>

            <div className="mt-8 space-y-4">
              <div className="rounded-[22px] bg-white border border-[#E2E8F0] p-5 flex items-start gap-3.5">
                <MapPin className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#737373]">
                    Office Location
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-[#111111]">
                    {settings.office_address}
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
                    {settings.business_hours}
                  </p>
                </div>
              </div>

              {(settings.phone || settings.email) && (
                <div className="rounded-[22px] bg-white border border-[#E2E8F0] p-5 space-y-2.5">
                  {settings.phone && (
                    <div className="flex items-center gap-3 text-[15px]">
                      <Phone className="h-4 w-4 text-[#0284C7]" />
                      <a
                        href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                        className="font-medium text-[#111111] hover:text-[#0284C7]"
                      >
                        {settings.phone}
                      </a>
                    </div>
                  )}
                  {settings.email && (
                    <div className="flex items-center gap-3 text-[15px]">
                      <Mail className="h-4 w-4 text-[#0284C7]" />
                      <a
                        href={`mailto:${settings.email}`}
                        className="font-medium text-[#111111] hover:text-[#0284C7]"
                      >
                        {settings.email}
                      </a>
                    </div>
                  )}
                </div>
              )}

              <a
                href={settings.google_business_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white border border-[#E2E8F0] hover:border-[#38BDF8] px-5 py-3 text-sm font-medium text-[#111111] transition-colors"
              >
                <span>Open V.V Properties on Google Business Profile</span>
                <ExternalLink className="h-4 w-4 text-[#0284C7]" />
              </a>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="rounded-[28px] bg-white border border-[#E2E8F0] p-6 sm:p-8 lg:p-10 shadow-[0_12px_40px_rgba(9,13,18,0.04)]">
            <EnquiryForm
              whatsappNumber={settings.whatsapp_number}
              sourcePage="/"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
