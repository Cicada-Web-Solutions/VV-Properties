import type { Metadata } from "next";
import { ProjectCategoryView } from "@/components/properties/ProjectCategoryView";

export const metadata: Metadata = {
  title: "Farmlands & Investment Acreage",
  description:
    "Discover managed farmlands, coconut groves, and agricultural investment land around Coimbatore, Anaikatti, and Pollachi Road with V.V Properties.",
  alternates: { canonical: "/projects/farmlands" },
};

export default function FarmlandsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ProjectCategoryView
      tag="OUR PROJECTS · FARMLANDS"
      title={"Farmlands &\nFoothill Estates."}
      highlightWords={["Estates"]}
      description="Explore fertile farmland parcels, managed coconut estates, and scenic agricultural land investments along the Anaikatti, Siruvani, and Coimbatore–Pollachi belts."
      allowedTypes={["Farmland", "Agricultural Land"]}
      banner={{
        src: "/images/farmland-estate.jpg",
        alt: "Scenic farmland estate near Western Ghats foothills in Coimbatore",
        eyebrow: "Western Ghats Belt · Coimbatore & Pollachi",
        headline: "Fertile Acreage · Direct Road Access · Guided Site Visits",
      }}
      searchParams={searchParams}
    />
  );
}
