import type { Metadata } from "next";
import { Suspense } from "react";
import { AboutViewClient } from "@/components/about/AboutViewClient";
import { getSiteSettings } from "@/lib/data/queries";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";

export const metadata: Metadata = {
  title: "About Us · Real Estate Developer & Builder",
  description:
    "About V.V Properties in Saibaba Colony, Coimbatore — a real estate developer and turnkey builder delivering DTCP-approved residential plots, luxury villas, houses, and commercial spaces.",
  alternates: { canonical: "/about" },
};

async function AboutContent() {
  const settings = await getSiteSettings();
  return <AboutViewClient initialSettings={settings} />;
}

export default function AboutPage() {
  return (
    <Suspense
      fallback={<AboutViewClient initialSettings={DEFAULT_SITE_SETTINGS} />}
    >
      <AboutContent />
    </Suspense>
  );
}
