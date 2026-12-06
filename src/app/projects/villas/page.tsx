import type { Metadata } from "next";
import { ProjectCategoryView } from "@/components/properties/ProjectCategoryView";

export const metadata: Metadata = {
  title: "Luxury Villas in Coimbatore",
  description:
    "Explore contemporary gated villas, architectural residences, and custom-built family homes in Saravanampatti, Saibaba Colony, and Vadavalli.",
  alternates: { canonical: "/projects/villas" },
};

export default function VillasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ProjectCategoryView
      tag="OUR PROJECTS · VILLAS"
      title={"Architectural Villas &\nPrivate Residences."}
      highlightWords={["Villas"]}
      description="Discover thoughtfully crafted contemporary villas and gated residential enclaves across Coimbatore's established neighbourhoods."
      allowedTypes={["Villa"]}
      banner={{
        src: "/images/villa-duplex.jpg",
        alt: "Contemporary luxury duplex villa in Coimbatore",
        eyebrow: "Signature Residences · Saravanampatti & Saibaba Colony",
        headline: "Modern Elevations · Private Gardens · Turnkey Possession",
      }}
      searchParams={searchParams}
    />
  );
}
