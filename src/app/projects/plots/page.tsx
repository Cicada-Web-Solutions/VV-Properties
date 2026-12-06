import type { Metadata } from "next";
import { ProjectCategoryView } from "@/components/properties/ProjectCategoryView";

export const metadata: Metadata = {
  title: "Residential Plots in Coimbatore",
  description:
    "Browse DTCP & LPA approved residential plots, corner sites, and plotted communities across Vadavalli, Saravanampatti, Kalapatti, and Coimbatore.",
  alternates: { canonical: "/projects/plots" },
};

export default function PlotsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ProjectCategoryView
      tag="OUR PROJECTS · PLOTS"
      title={"Approved Residential &\nInvestment Plots."}
      highlightWords={["Plots"]}
      description="Explore DTCP & LPA approved residential plots, corner sites, and high-growth plotted communities across Coimbatore's prime growth corridors."
      allowedTypes={["Residential Plot"]}
      banner={{
        src: "/images/plot-layout.jpg",
        alt: "DTCP and LPA approved residential plot layout in Coimbatore",
        eyebrow: "Coimbatore Growth Corridors · Vadavalli & Saravanampatti",
        headline: "Clear Titles · Blacktop Roads · Immediate Registration",
      }}
      searchParams={searchParams}
    />
  );
}
