"use client";

import { usePathname } from "next/navigation";
import type { SiteSettings } from "@/types/database";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { PageTransition } from "@/components/animations/PageTransition";

export function SiteChrome({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <>
      <Navbar settings={settings} />
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer settings={settings} />
      <FloatingActions settings={settings} />
    </>
  );
}
