import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactViewClient } from "@/components/contact/ContactViewClient";
import { getSiteSettings } from "@/lib/data/queries";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";

export const metadata: Metadata = {
  title: "Contact Us · Builder & Developer Desk Coimbatore",
  description:
    "Contact V.V Properties in Saibaba Colony, Coimbatore to discuss turnkey villa construction, residential plot developments, custom builds, and site visits.",
  alternates: { canonical: "/contact" },
};

async function ContactContent() {
  const settings = await getSiteSettings();
  return <ContactViewClient initialSettings={settings} />;
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={<ContactViewClient initialSettings={DEFAULT_SITE_SETTINGS} />}
    >
      <ContactContent />
    </Suspense>
  );
}
