import { Suspense } from "react";
import { HeroSection } from "@/components/sections/HeroSection";
import {
  CategoriesSection,
  DiscoveryCTASection,
  FeaturedPropertiesSection,
  FeaturedPropertiesTicker,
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
  getPublishedTestimonials,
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
  const [{ properties }, { reels }, testimonials, googleReviews] =
    await Promise.all([
      getPublishedProperties({ pageSize: 12, sort: "featured" }),
      getPublishedReels(),
      getPublishedTestimonials(),
      getGoogleReviews(settings.google_place_id),
    ]);

  return (
    <>
      <HeroSection settings={settings} />
      <FeaturedPropertiesTicker properties={properties} />

      {/* Reels & Video Tours placed above About Section */}
      <section
        id="reels-showcase"
        className="py-10 sm:py-16 lg:py-20 border-b border-[#E2E8F0]/70"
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

      <IntroSection />
      <ServicesSection />
      <FeaturedPropertiesSection properties={properties} />
      <WhyChooseSection />
      <CategoriesSection />
      <DiscoveryCTASection />
      <TestimonialsCarousel
        settings={settings}
        initialReviews={googleReviews}
        initialTestimonials={testimonials}
      />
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
          <FeaturedPropertiesTicker properties={DEMO_PROPERTIES} />
          <section
            id="reels-showcase"
            className="py-10 sm:py-16 lg:py-20 border-b border-[#E2E8F0]/70"
          >
            <div className="vv-wrap">
              <ReelsShowcase
                reels={DEMO_REELS}
                mode="carousel"
                theme="light"
              />
            </div>
          </section>
          <IntroSection />
          <ServicesSection />
          <FeaturedPropertiesSection properties={DEMO_PROPERTIES.slice(0, 3)} />
          <WhyChooseSection />
          <CategoriesSection />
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
