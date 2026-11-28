import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { TextReveal } from "@/components/animations/TextReveal";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { getSiteSettings } from "@/lib/data/queries";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";
import { buildWhatsAppUrl } from "@/lib/utils/format";
import type { SiteSettings } from "@/types/database";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact V.V Properties in Saibaba Colony, Coimbatore for residential plots, villas, independent homes, commercial properties, and site visits.",
  alternates: { canonical: "/contact" },
};

async function ContactContent() {
  const settings = await getSiteSettings();
  return <ContactView settings={settings} />;
}

function ContactView({ settings }: { settings: SiteSettings }) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello V.V Properties, I would like to discuss property options in Coimbatore."
  );

  return (
    <div className="pt-28 sm:pt-36 pb-16">
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start">
          <div>
            <span className="vv-tag">CONTACT US</span>
          </div>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={"Let's Find the\nRight Property."}
              highlightWords={["Property"]}
              className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <p className="mt-5 text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
              Visit our office in Saibaba Colony, Coimbatore, send an enquiry
              below, or connect via Google Business Profile and WhatsApp.
            </p>
          </div>
        </div>
      </section>

      <section className="vv-wrap mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 items-start">
          {/* Left Details & Map */}
          <div className="space-y-5">
            <div className="rounded-[28px] bg-[#090D12] text-white p-7 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/15">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#38BDF8]">
                    Google Business Profile
                  </p>
                  <p className="mt-1 text-xl font-medium">
                    {settings.business_name}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium">
                  <Star className="h-4 w-4 text-[#F2B705] fill-current" />
                  <span>5.0 (9)</span>
                </div>
              </div>

              <div className="space-y-4 text-[15px] text-white/85">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>{settings.office_address}</span>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>{settings.business_hours}</span>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-[#38BDF8] shrink-0" />
                  {settings.phone ? (
                    <a
                      href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                      className="hover:text-[#38BDF8] transition-colors"
                    >
                      {settings.phone}
                    </a>
                  ) : (
                    <span className="text-white/55">
                      Phone number configurable in Admin Settings
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#38BDF8] shrink-0" />
                  {settings.email ? (
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-[#38BDF8] transition-colors"
                    >
                      {settings.email}
                    </a>
                  ) : (
                    <span className="text-white/55">
                      Email address configurable in Admin Settings
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={settings.google_business_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-5 py-2.5 text-sm font-medium transition-colors"
                >
                  <span>Google Business Profile</span>
                  <ExternalLink className="h-4 w-4" />
                </a>

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#1FA855] text-white px-5 py-2.5 text-sm font-medium hover:opacity-95 transition-opacity"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 text-white px-5 py-2.5 text-sm font-medium hover:border-[#38BDF8]"
                  >
                    <InstagramIcon className="h-4 w-4" />
                    <span>Instagram</span>
                  </a>
                )}
              </div>
            </div>

            {/* Embedded Google Map */}
            <div className="rounded-[28px] overflow-hidden border border-[#E2E8F0] bg-[#F4F7FA]">
              <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                <span className="text-sm font-medium text-[#111111]">
                  Coimbatore Office Map
                </span>
                <a
                  href={settings.google_business_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#0284C7] hover:underline"
                >
                  Get Directions ↗
                </a>
              </div>
              <iframe
                title="V.V Properties Location Map"
                src={settings.google_maps_embed_url}
                className="w-full h-[300px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Right Form */}
          <div className="rounded-[28px] bg-white border border-[#E2E8F0] p-6 sm:p-8 lg:p-10 shadow-[0_12px_40px_rgba(9,13,18,0.04)]">
            <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#111111]">
              Send an Enquiry
            </h2>
            <p className="mt-2 mb-6 text-[15px] text-[#737373]">
              Fill out the form below and our team will respond promptly.
            </p>
            <EnquiryForm
              whatsappNumber={settings.whatsapp_number}
              sourcePage="/contact"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<ContactView settings={DEFAULT_SITE_SETTINGS} />}>
      <ContactContent />
    </Suspense>
  );
}
