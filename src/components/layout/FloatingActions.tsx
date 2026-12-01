"use client";

import Link from "next/link";
import { Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import type { SiteSettings } from "@/types/database";
import { buildWhatsAppUrl } from "@/lib/utils/format";

export function FloatingActions({ settings }: { settings: SiteSettings }) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello V.V Properties, I would like to know more about available properties in Coimbatore."
  );

  return (
    <>
      {/* Desktop Bottom-Right WhatsApp FAB */}
      <div className="hidden md:block fixed bottom-6 right-6 z-40">
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-[0_10px_28px_rgba(31,168,85,0.38)] hover:scale-105 transition-transform"
          >
            <WhatsAppIcon className="h-7 w-7" />
          </a>
        ) : (
          <Link
            href="/contact"
            aria-label="WhatsApp Enquiry"
            title="Configure WhatsApp number in Admin Settings"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-[0_10px_28px_rgba(31,168,85,0.38)] hover:scale-105 transition-transform"
          >
            <WhatsAppIcon className="h-7 w-7" />
          </Link>
        )}
      </div>

      {/* Mobile Frosted Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 py-2.5 bg-white/85 backdrop-blur-md border-t border-[#E2E8F0]">
        <div className="grid grid-cols-2 gap-2.5">
          {settings.phone ? (
            <a
              href={`tel:${settings.phone.replace(/\s+/g, "")}`}
              className="flex items-center justify-center gap-2 rounded-full bg-[#090D12] text-white py-3 text-sm font-medium"
            >
              <Phone className="h-4 w-4 text-[#38BDF8]" />
              <span>Call us</span>
            </a>
          ) : (
            <Link
              href="/properties"
              className="flex items-center justify-center gap-2 rounded-full bg-[#090D12] text-white py-3 text-sm font-medium"
            >
              <span>Properties</span>
            </Link>
          )}

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-[#1FA855] text-white py-3 text-sm font-medium"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          ) : (
            <Link
              href="/contact"
              className="flex items-center justify-center gap-2 rounded-full bg-[#1FA855] text-white py-3 text-sm font-medium"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>WhatsApp</span>
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
