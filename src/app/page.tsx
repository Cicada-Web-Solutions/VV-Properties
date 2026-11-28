import { Suspense } from "react";
import { HeroSection } from "@/components/sections/HeroSection";
import {
  CategoriesSection,
  DiscoveryCTASection,
  FeaturedPropertiesSection,
  IntroSection,
  WhyChooseSection,
} from "@/components/sections/HomeShowcaseSections";
import { ReelsShowcase } from "@/components/reels/ReelsShowcase";
import { TestimonialsCarousel } from "@/components/sections/TestimonialsCarousel";
import { ContactSection } from "@/components/sections/ContactSection";
import {
  getPublishedProperties,
  getPublishedReels,
  getSiteSettings,
} from "@/lib/data/queries";
import {
  DEFAULT_SITE_SETTINGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "@/lib/data/demo-data";

async function HomeContent() {
  const [settings, { properties, usingDemoData }, { reels }] = await Promise.all([
    getSiteSettings(),
    getPublishedProperties({ pageSize: 6, sort: "featured" }),
    getPublishedReels(),
  ]);

  return (
    <>
      <HeroSection settings={settings} />
      <IntroSection />
      <FeaturedPropertiesSection
        properties={properties}
        usingDemoData={usingDemoData}
      />
      <WhyChooseSection />
      <CategoriesSection />

      {/* Section 06 — Reels & Video Tours */}
      <section id="reels-showcase" className="vv-wrap py-12 sm:py-16">
        <div className="rounded-[28px] bg-[#090D12] px-6 sm:px-10 lg:px-14 py-12 sm:py-16 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 left-1/3 h-72 w-72 rounded-full bg-[#38BDF8]/15 blur-[120px]" />
          <div className="relative z-10">
            <ReelsShowcase
              reels={reels}
              instagramUrl={settings.instagram_url}
              instagramHandle={settings.instagram_handle}
              mode="carousel"
            />
          </div>
        </div>
      </section>

      <DiscoveryCTASection />
      <TestimonialsCarousel settings={settings} />
      <ContactSection settings={settings} />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <>
          <HeroSection settings={DEFAULT_SITE_SETTINGS} />
          <IntroSection />
          <FeaturedPropertiesSection
            properties={DEMO_PROPERTIES.slice(0, 6)}
            usingDemoData
          />
          <WhyChooseSection />
          <CategoriesSection />
          <section id="reels-showcase" className="vv-wrap py-12 sm:py-16">
            <div className="rounded-[28px] bg-[#090D12] px-6 sm:px-10 lg:px-14 py-12 sm:py-16">
              <ReelsShowcase reels={DEMO_REELS} mode="carousel" />
            </div>
          </section>
          <DiscoveryCTASection />
          <TestimonialsCarousel settings={DEFAULT_SITE_SETTINGS} />
          <ContactSection settings={DEFAULT_SITE_SETTINGS} />
        </>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
