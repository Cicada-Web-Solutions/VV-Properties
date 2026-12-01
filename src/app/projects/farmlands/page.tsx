import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { PropertiesCatalog } from "@/components/properties/PropertiesCatalog";
import { getPublishedProperties } from "@/lib/data/queries";
import type { PropertyFilterParams, PropertyType } from "@/types/database";

export const metadata: Metadata = {
  title: "Farmlands & Investment Acreage",
  description:
    "Discover managed farmlands, coconut groves, and agricultural investment land around Coimbatore, Anaikatti, and Pollachi Road with V.V Properties.",
  alternates: { canonical: "/projects/farmlands" },
};

const FARMLAND_TYPES: PropertyType[] = ["Farmland", "Agricultural Land"];
const PAGE_SIZE = 9;

async function FarmlandsLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (key: string) =>
    typeof sp[key] === "string" ? sp[key] : undefined;
  const num = (key: string) => {
    const raw = str(key);
    if (!raw) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const filters: PropertyFilterParams = {
    search: str("search"),
    location: str("location"),
    propertyType: str("type"),
    propertyTypes: FARMLAND_TYPES,
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    budgetRange: str("budget"),
    featuredOnly: str("featured") === "true",
    sort: (str("sort") as PropertyFilterParams["sort"]) ?? "featured",
    page: num("page") ?? 1,
    pageSize: PAGE_SIZE,
  };

  const { properties, total, locations, usingDemoData } =
    await getPublishedProperties(filters);

  return (
    <PropertiesCatalog
      properties={properties}
      total={total}
      locations={locations}
      usingDemoData={usingDemoData}
      pageSize={PAGE_SIZE}
      allowedTypes={FARMLAND_TYPES}
    />
  );
}

export default function FarmlandsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="pt-28 sm:pt-36 pb-16">
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start mb-10">
          <ScrollReveal immediate>
            <span className="vv-tag">OUR PROJECTS · FARMLANDS</span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={"Farmlands &\nFoothill Estates."}
              highlightWords={["Estates"]}
              className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.18}>
              <p className="mt-4 text-[17px] sm:text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
                Explore fertile farmland parcels, managed coconut estates, and
                scenic agricultural land investments along the Anaikatti,
                Siruvani, and Coimbatore–Pollachi belts.
              </p>
            </ScrollReveal>
          </div>
        </div>

        {/* Farmlands Showcase Banner */}
        <div className="mb-12">
          <ImageReveal
            immediate
            parallax
            className="aspect-[21/9] max-h-[380px] w-full bg-[#090D12]"
          >
            <Image
              src="/images/farmland-estate.jpg"
              alt="Scenic farmland estate near Western Ghats foothills in Coimbatore"
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090D12]/65 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#38BDF8]">
                Western Ghats Belt · Coimbatore &amp; Pollachi
              </p>
              <p className="mt-1 text-lg sm:text-xl font-medium">
                Fertile Acreage · Direct Road Access · Guided Site Visits
              </p>
            </div>
          </ImageReveal>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="rounded-[28px] border border-[#E2E8F0] bg-white overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#F4F7FA]" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-28 rounded bg-[#F4F7FA]" />
                    <div className="h-6 w-3/4 rounded bg-[#F4F7FA]" />
                  </div>
                </div>
              ))}
            </div>
          }
        >
          <FarmlandsLoader searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
