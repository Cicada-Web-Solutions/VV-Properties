import Link from "next/link";
import Image from "next/image";
import {
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  YoutubeIcon,
} from "@/components/ui/BrandIcons";
import type { SiteSettings } from "@/types/database";
import { MagneticButton } from "@/components/animations/MagneticButton";
import { buildWhatsAppUrl } from "@/lib/utils/format";

export function Footer({ settings }: { settings: SiteSettings }) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Hello V.V Properties, I would like to enquire about properties in Coimbatore."
  );

  return (
    <footer className="vv-wrap pt-6 pb-20 md:pb-6">
      <div className="rounded-[28px] bg-[#090D12] text-white px-6 sm:px-10 lg:px-14 py-12 lg:py-16">
        {/* Top Editorial Row matching Builders Pollachi footer rhythm */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/15">
          <h2 className="text-[32px] sm:text-[44px] lg:text-[58px] font-medium leading-[1.06] tracking-[-0.025em] max-w-[14ch]">
            Let&apos;s find the right property in{" "}
            <span className="text-[#38BDF8]">Coimbatore.</span>
          </h2>
          <MagneticButton href="/contact" variant="white-arrow" showArrowCircle>
            Contact us
          </MagneticButton>
        </div>

        {/* 5-Column Directory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_0.8fr_0.95fr_0.9fr_1.35fr] gap-10 py-12">
          {/* Brand Column */}
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-white p-1 flex items-center justify-center">
                <Image
                  src={settings.logo_url || "/assets/logo.png"}
                  alt={`${settings.business_name} Logo`}
                  width={40}
                  height={40}
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="text-xl tracking-[-0.03em]">
                <span className="font-normal">V.V </span>
                <span className="font-semibold text-[#38BDF8]">Properties</span>
              </span>
            </Link>

            <p className="mt-4 text-[15px] leading-relaxed text-white/70 max-w-xs">
              Real estate advisory, residential plots, villas, independent
              homes, and land investment opportunities across Coimbatore, Tamil
              Nadu.
            </p>

            {/* Social + GMB Circular Icons */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all"
                >
                  <InstagramIcon className="h-4 w-4" />
                </a>
              )}
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all"
                >
                  <FacebookIcon className="h-4 w-4" />
                </a>
              )}
              {settings.youtube_url && (
                <a
                  href={settings.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all"
                >
                  <YoutubeIcon className="h-4 w-4" />
                </a>
              )}
              <a
                href={settings.google_business_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Google Business Profile"
                title="Google Business Profile"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all text-sm font-semibold"
              >
                G
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-[#38BDF8] hover:border-[#38BDF8] hover:text-[#090D12] transition-all"
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              Pages
            </p>
            <ul className="space-y-2.5 text-[15px] text-white/80">
              <li>
                <Link href="/" className="hover:text-[#38BDF8] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#38BDF8] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/properties" className="hover:text-[#38BDF8] transition-colors">
                  Properties
                </Link>
              </li>
              <li>
                <Link href="/reels" className="hover:text-[#38BDF8] transition-colors">
                  Reels &amp; Video Tours
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#38BDF8] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Property Categories */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              Properties
            </p>
            <ul className="space-y-2.5 text-[15px] text-white/80">
              <li>
                <Link
                  href="/properties?type=Residential+Plot"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Residential Plots
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?type=House"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Residential Houses
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?type=Villa"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Villas
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?type=Commercial+Property"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Commercial Properties
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?type=Agricultural+Land"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Land Investments
                </Link>
              </li>
            </ul>
          </div>

          {/* Coimbatore Corridors */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              Locations
            </p>
            <ul className="space-y-2.5 text-[15px] text-white/80">
              <li>
                <Link
                  href="/properties?location=Saibaba+Colony"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Saibaba Colony
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?location=Saravanampatti"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Saravanampatti
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?location=Vadavalli"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Vadavalli
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?location=Peelamedu"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Peelamedu
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?location=Kalapatti"
                  className="hover:text-[#38BDF8] transition-colors"
                >
                  Kalapatti
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50 mb-4">
              Contact
            </p>
            <ul className="space-y-3 text-[15px] text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#38BDF8] shrink-0 mt-1" />
                <span>{settings.office_address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-[#38BDF8] shrink-0 mt-1" />
                <span>{settings.business_hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#38BDF8] shrink-0" />
                {settings.phone ? (
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                    className="hover:text-[#38BDF8] transition-colors"
                  >
                    {settings.phone}
                  </a>
                ) : (
                  <span className="text-white/55">
                    Phone configurable in Admin Settings
                  </span>
                )}
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#38BDF8] shrink-0" />
                {settings.email ? (
                  <a
                    href={`mailto:${settings.email}`}
                    className="hover:text-[#38BDF8] transition-colors"
                  >
                    {settings.email}
                  </a>
                ) : (
                  <span className="text-white/55">
                    Email configurable in Admin Settings
                  </span>
                )}
              </li>
              <li>
                <a
                  href={settings.google_business_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#38BDF8] hover:underline"
                >
                  View Google Business Profile ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[13px] text-white/55">
          <p>
            © 2026 {settings.business_name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Coimbatore, Tamil Nadu</span>
            <Link href="/admin" className="hover:text-[#38BDF8] transition-colors">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
