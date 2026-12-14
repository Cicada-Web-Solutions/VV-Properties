"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, Phone, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { SiteSettings } from "@/types/database";
import { cn } from "@/lib/utils/format";
import { shouldBypassImageOptimizer } from "@/lib/firebase/storage";
import { useLiveCopy } from "@/components/providers/LiveDataProvider";

export function Navbar({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const copy = useLiveCopy();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: copy.nav_home },
    { href: "/about", label: copy.nav_about },
    { href: "/properties", label: copy.nav_projects },
    { href: "/services", label: copy.nav_services },
    { href: "/blogs", label: copy.nav_blogs },
  ];

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/properties") {
      return (
        pathname === "/properties" ||
        pathname.startsWith("/properties/") ||
        pathname.startsWith("/projects")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="fixed top-4 sm:top-6 left-0 right-0 z-50 px-3 sm:px-4 pointer-events-none">
      <div className="mx-auto max-w-[1320px] pointer-events-auto">
        <div
          className={cn(
            "relative bg-white/95 backdrop-blur-md border border-[#E2E8F0]/80 transition-all duration-300",
            menuOpen ? "rounded-[28px] p-4 sm:p-5" : "rounded-full px-4 sm:px-6 py-2",
            scrolled
              ? "shadow-[0_12px_40px_rgba(9,13,18,0.12)]"
              : "shadow-[0_4px_20px_rgba(9,13,18,0.06)]"
          )}
        >
          <div className="flex items-center justify-between gap-4">
            {/* Brand Logo + Wordmark */}
            <Link
              href="/"
              className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-2 focus-visible:outline-[#0284C7] rounded-full"
            >
              <div className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-white p-0.5 flex items-center justify-center overflow-hidden">
                <Image
                  src={settings.logo_url || "/assets/logo.png"}
                  alt={`${settings.business_name} Logo`}
                  width={40}
                  height={40}
                  unoptimized={shouldBypassImageOptimizer(settings.logo_url)}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  priority
                />
              </div>
              <span className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.03em] text-[#111111] whitespace-nowrap">
                V.V Properties
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-1"
            >
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative px-4 py-2 rounded-full text-[15px] font-medium transition-colors duration-200 whitespace-nowrap",
                      active
                        ? "bg-[#E0F2FE] text-[#0284C7]"
                        : "text-[#111111] hover:bg-[#F4F7FA]"
                    )}
                  >
                    <span>{link.label}</span>
                    <span
                      className={cn(
                        "absolute bottom-1.5 left-4 right-4 h-[2px] rounded-full bg-[#38BDF8] origin-left transition-transform duration-300",
                        active ? "scale-x-0" : "scale-x-0 group-hover:scale-x-100"
                      )}
                    />
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="hidden lg:flex items-center gap-3 shrink-0">
              {settings.phone && (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                  aria-label="Call V.V Properties"
                  title="Call V.V Properties"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F4F7FA] text-[#0284C7] hover:border-[#38BDF8] hover:bg-[#E0F2FE] transition-colors"
                >
                  <Phone className="h-4 w-4" />
                </a>
              )}

              <Link
                href="/contact"
                className="group relative inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-[15px] font-medium transition-all duration-300 shadow-sm hover:shadow-[0_6px_20px_rgba(56,189,248,0.35)] whitespace-nowrap"
              >
                <span>{copy.nav_enquire_cta}</span>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="lg:hidden flex h-11 w-11 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] transition-transform active:scale-95"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Mobile Drawer Inside Expanding Pill */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="lg:hidden overflow-hidden"
              >
                <div className="pt-4 mt-3 border-t border-[#E2E8F0] flex flex-col gap-1.5">
                  {navLinks.map((link) => {
                    const active = isActive(link.href);
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "px-4 py-3 rounded-2xl text-[17px] font-medium transition-colors",
                          active
                            ? "bg-[#E0F2FE] text-[#0284C7]"
                            : "text-[#111111] hover:bg-[#F4F7FA]"
                        )}
                      >
                        {link.label}
                      </Link>
                    );
                  })}

                  <div className="pt-3 mt-2 border-t border-[#E2E8F0] flex flex-col gap-3">
                    {settings.phone && (
                      <a
                        href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                        aria-label="Call V.V Properties"
                        className="inline-flex items-center gap-2 px-4 text-sm text-[#111111] font-medium"
                      >
                        <Phone className="h-4 w-4 text-[#0284C7]" />
                        <span>Call Us</span>
                      </a>
                    )}
                    <Link
                      href="/contact"
                      onClick={() => setMenuOpen(false)}
                      className="w-full text-center rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white py-3.5 text-[15px] font-medium transition-colors"
                    >
                      {copy.nav_enquire_cta}
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
