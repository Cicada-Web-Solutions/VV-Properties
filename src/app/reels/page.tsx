import type { Metadata } from "next";
import { Suspense } from "react";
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
  const [settings, { reels, usingDemoData }] = await Promise.all([
    getSiteSettings(),
    getPublishedReels(),
  ]);

  return (
    <div className="pt-28 sm:pt-36 pb-16">
      <section className="vv-wrap">
        <div className="rounded-[28px] bg-[#090D12] text-white px-6 sm:px-10 lg:px-14 py-12 sm:py-16 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#38BDF8]/15 blur-[120px]" />

          <div className="relative z-10">
            {usingDemoData && (
              <p className="mb-6 inline-flex items-center rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/35 px-4 py-1.5 text-xs font-medium text-[#38BDF8]">
                Showing sample preview reels · Upload videos or add Instagram
                Reel URLs in Admin Reels Manager
              </p>
            )}

            <ReelsShowcase
              reels={reels}
              instagramUrl={settings.instagram_url}
              instagramHandle={settings.instagram_handle}
              mode="grid"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ReelsPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-28 sm:pt-36 pb-16">
          <section className="vv-wrap">
            <div className="rounded-[28px] bg-[#090D12] text-white px-6 sm:px-10 lg:px-14 py-12 sm:py-16">
              <ReelsShowcase
                reels={DEMO_REELS}
                instagramUrl={DEFAULT_SITE_SETTINGS.instagram_url}
                mode="grid"
              />
            </div>
          </section>
        </div>
      }
    >
      <ReelsContent />
    </Suspense>
  );
}
