import type { Metadata } from "next";
import { Suspense } from "react";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { ReelsShowcase } from "@/components/reels/ReelsShowcase";
import { getPublishedReels, getSiteSettings } from "@/lib/data/queries";
import { DEFAULT_SITE_SETTINGS, DEMO_REELS } from "@/lib/data/demo-data";

export const metadata: Metadata = {
  title: "Reels & Video Tours",
  description:
    "Watch site walkthroughs, property tours, location highlights, and updates from V.V Properties in Coimbatore.",
  alternates: { canonical: "/reels" },
};

async function ReelsContent() {
  const [settings, { reels }] = await Promise.all([
    getSiteSettings(),
    getPublishedReels(),
  ]);

  return (
    <div className="pt-24 sm:pt-32 lg:pt-36 pb-12 sm:pb-16">
      <section className="vv-wrap">
        <ScrollReveal immediate>
          <ReelsShowcase
            reels={reels}
            instagramUrl={settings.instagram_url}
            instagramHandle={settings.instagram_handle}
            mode="grid"
            theme="light"
            headingAs="h1"
          />
        </ScrollReveal>
      </section>
    </div>
  );
}

export default function ReelsPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-24 sm:pt-32 lg:pt-36 pb-12 sm:pb-16">
          <section className="vv-wrap">
            <ReelsShowcase
              reels={DEMO_REELS}
              instagramUrl={DEFAULT_SITE_SETTINGS.instagram_url}
              mode="grid"
              theme="light"
              headingAs="h1"
            />
          </section>
        </div>
      }
    >
      <ReelsContent />
    </Suspense>
  );
}
