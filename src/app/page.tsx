import { Suspense } from "react";
import { HeroSection } from "@/components/sections/HeroSection";
import {
  CategoriesSection,
  DiscoveryCTASection,
  FeaturedPropertiesSection,
  IntroSection,
  ServicesSection,
  WhyChooseSection,
} from "@/components/sections/HomeShowcaseSections";
import { ReelsShowcase } from "@/components/reels/ReelsShowcase";
import { TestimonialsCarousel } from "@/components/sections/TestimonialsCarousel";
import { ContactSection } from "@/components/sections/ContactSection";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import {
  getPublishedProperties,
  getPublishedReels,
  getSiteSettings,
} from "@/lib/data/queries";
import { getGoogleReviews, VERIFIED_GMB_REVIEWS } from "@/lib/data/google-reviews";
import {
  DEFAULT_SITE_SETTINGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "@/lib/data/demo-data";

async function HomeContent() {
  const settings = await getSiteSettings();
  const [{ properties }, { reels }, googleReviews] = await Promise.all([
    getPublishedProperties({ pageSize: 12, sort: "featured" }),
    getPublishedReels(),
    getGoogleReviews(settings.google_place_id),
  ]);

  return (
    <>
      <HeroSection settings={settings} />
      <IntroSection />
      <ServicesSection />
      <FeaturedPropertiesSection properties={properties} />
      <WhyChooseSection />
      <CategoriesSection />

      {/* Section 06 — Reels & Video Tours (clean normal light canvas) */}
      <section
        id="reels-showcase"
        className="py-16 sm:py-24 border-t border-[#E2E8F0]/70"
      >
        <ScrollReveal className="vv-wrap">
          <ReelsShowcase
            reels={reels}
            instagramUrl={settings.instagram_url}
            instagramHandle={settings.instagram_handle}
            mode="carousel"
            theme="light"
          />
        </ScrollReveal>
      </section>

      <DiscoveryCTASection />
      <TestimonialsCarousel settings={settings} initialReviews={googleReviews} />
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
          <ServicesSection />
          <FeaturedPropertiesSection properties={DEMO_PROPERTIES.slice(0, 3)} />
          <WhyChooseSection />
          <CategoriesSection />
          <section
            id="reels-showcase"
            className="py-16 sm:py-24 border-t border-[#E2E8F0]/70"
          >
            <div className="vv-wrap">
              <ReelsShowcase
                reels={DEMO_REELS}
                mode="carousel"
                theme="light"
              />
            </div>
          </section>
          <DiscoveryCTASection />
          <TestimonialsCarousel
            settings={DEFAULT_SITE_SETTINGS}
            initialReviews={VERIFIED_GMB_REVIEWS}
          />
          <ContactSection settings={DEFAULT_SITE_SETTINGS} />
        </>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
