"use client";

import { usePathname } from "next/navigation";
import type { SiteSettings } from "@/types/database";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { PageTransition } from "@/components/animations/PageTransition";
import { useLiveSettings } from "@/components/providers/LiveDataProvider";

export function SiteChrome({
  settings,
  initialLocations = [],
  children,
}: {
  settings: SiteSettings;
  initialLocations?: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const liveSettings = useLiveSettings(settings);
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <>
      <Navbar settings={liveSettings} />
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer settings={liveSettings} initialLocations={initialLocations} />
      <FloatingActions settings={liveSettings} />
    </>
  );
}
