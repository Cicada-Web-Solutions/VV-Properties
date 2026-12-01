import type { Metadata } from "next";
import { Suspense } from "react";
import { TextReveal } from "@/components/animations/TextReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { PropertiesCatalog } from "@/components/properties/PropertiesCatalog";
import { getPublishedProperties } from "@/lib/data/queries";
import type { PropertyFilterParams, PropertyType } from "@/types/database";

export const metadata: Metadata = {
  title: "Plots & Villas in Coimbatore",
  description:
    "Browse curated residential plots, luxury villas, independent houses, apartments, and commercial properties across Coimbatore.",
  alternates: { canonical: "/projects/plots-and-villas" },
};

const PLOTS_AND_VILLAS_TYPES: PropertyType[] = [
  "Residential Plot",
  "Villa",
  "House",
  "Apartment",
  "Commercial Property",
];

const PAGE_SIZE = 9;

async function PlotsAndVillasLoader({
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
    propertyTypes: PLOTS_AND_VILLAS_TYPES,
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
      allowedTypes={PLOTS_AND_VILLAS_TYPES}
    />
  );
}

export default function PlotsAndVillasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="pt-28 sm:pt-36 pb-16">
      <section className="vv-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start mb-10">
          <ScrollReveal immediate>
            <span className="vv-tag">OUR PROJECTS · PLOTS &amp; VILLAS</span>
          </ScrollReveal>
          <div>
            <TextReveal
              as="h1"
              immediate
              text={"Plots, Villas &\nUrban Residences."}
              highlightWords={["Villas"]}
              className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
            />
            <ScrollReveal immediate delay={0.18}>
              <p className="mt-4 text-[17px] sm:text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
                Explore available residential plots, luxury villas, independent
                houses, apartments, and commercial opportunities across
                Coimbatore&apos;s prime neighbourhoods.
              </p>
            </ScrollReveal>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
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
          <PlotsAndVillasLoader searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
