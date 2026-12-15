"use client";

import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import type { SiteSettings } from "@/types/database";
import { buildWhatsAppUrl } from "@/lib/utils/format";

export function FloatingActions({ settings }: { settings: SiteSettings }) {
  const effectivePhone = settings.phone?.trim() || "+919994889221";
  const effectiveWhatsapp =
    settings.whatsapp_number?.trim() || "+919994889227";
  const mailEmail = settings.email?.trim() || "vvpropertiesrealty@gmail.com";
  const mailHref = `mailto:${mailEmail}?subject=${encodeURIComponent(
    "Property & Construction Enquiry - V.V Properties"
  )}`;

  const whatsappUrl = buildWhatsAppUrl(
    effectiveWhatsapp,
    "Hello V.V Properties, I would like to know more about available properties in Coimbatore."
  );

  const telHref = `tel:${effectivePhone.replace(/\s+/g, "")}`;

  const callButtonClass =
    "relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#0284C7] text-white border-2 border-white shadow-[0_12px_30px_rgba(2,132,199,0.44)] transition-all duration-300 hover:from-[#0284C7] hover:to-[#0369A1] hover:scale-105";

  return (
    <>
      {/* Desktop Bottom-Right Call + WhatsApp + Mail Floating Actions */}
      <div className="hidden md:flex flex-col items-center gap-3.5 fixed bottom-6 right-6 z-40">
        {/* White & Sky-Blue Floating & Subtly Ringing Call Icon */}
        <div className="relative vv-call-float">
          <span
            aria-hidden="true"
            className="vv-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-[#38BDF8]/40"
          />
          {telHref ? (
            <a
              href={telHref}
              aria-label="Call V.V Properties"
              title={`Call ${effectivePhone}`}
              className={callButtonClass}
            >
              <Phone className="h-5 w-5 vv-call-ring" />
            </a>
          ) : (
            <Link
              href="/contact"
              aria-label="Call V.V Properties"
              title="Call V.V Properties"
              className={callButtonClass}
            >
              <Phone className="h-5 w-5 vv-call-ring" />
            </Link>
          )}
        </div>

        {/* WhatsApp FAB */}
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-[0_10px_28px_rgba(31,168,85,0.38)] transition-transform duration-300 hover:scale-110"
          >
            <WhatsAppIcon className="h-7 w-7" />
          </a>
        ) : (
          <Link
            href="/contact"
            aria-label="WhatsApp Enquiry"
            title="Chat on WhatsApp"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-[0_10px_28px_rgba(31,168,85,0.38)] transition-transform duration-300 hover:scale-110"
          >
            <WhatsAppIcon className="h-7 w-7" />
          </Link>
        )}

        {/* Mail FAB below WhatsApp */}
        <a
          href={mailHref}
          aria-label="Email V.V Properties"
          title={`Email ${mailEmail}`}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#090D12] text-white border-2 border-white shadow-[0_10px_28px_rgba(9,13,18,0.28)] transition-all duration-300 hover:bg-[#0284C7] hover:scale-110"
        >
          <Mail className="h-6 w-6" />
        </a>
      </div>

      {/* Mobile Frosted Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 py-2.5 bg-white/85 backdrop-blur-md border-t border-[#E2E8F0]">
        <div className="grid grid-cols-3 gap-2">
          {telHref ? (
            <a
              href={telHref}
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#0284C7] text-white border border-white px-2 py-3 text-xs sm:text-sm font-medium shadow-sm whitespace-nowrap"
            >
              <Phone className="h-4 w-4 shrink-0 vv-call-ring" />
              <span>Call us</span>
            </a>
          ) : (
            <Link
              href="/contact"
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#0284C7] text-white border border-white px-2 py-3 text-xs sm:text-sm font-medium shadow-sm whitespace-nowrap"
            >
              <Phone className="h-4 w-4 shrink-0 vv-call-ring" />
              <span>Call us</span>
            </Link>
          )}

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#1FA855] text-white px-2 py-3 text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>WhatsApp</span>
            </a>
          ) : (
            <Link
              href="/contact"
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#1FA855] text-white px-2 py-3 text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>WhatsApp</span>
            </Link>
          )}

          <a
            href={mailHref}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#090D12] text-white px-2 py-3 text-xs sm:text-sm font-medium whitespace-nowrap"
          >
            <Mail className="h-4 w-4 shrink-0" />
            <span>Mail us</span>
          </a>
        </div>
      </div>
    </>
  );
}
