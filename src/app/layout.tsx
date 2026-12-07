import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { LenisProvider } from "@/components/animations/LenisProvider";
import { Preloader } from "@/components/animations/Preloader";
import { ScrollProgress } from "@/components/navigation/ScrollProgress";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { LiveDataProvider } from "@/components/providers/LiveDataProvider";
import { getSiteSettings } from "@/lib/data/queries";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";
import { getCanonicalSiteUrl } from "@/lib/firebase/config";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

const siteUrl = getCanonicalSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "V.V Properties · Coimbatore Real Estate, Plots, Villas & Homes",
    template: "%s · V.V Properties Coimbatore",
  },
  description:
    "Discover residential plots, villas, independent houses, commercial properties, and land investment opportunities in Coimbatore, Tamil Nadu with V.V Properties.",
  keywords: [
    "V.V Properties",
    "Coimbatore real estate",
    "residential plots Coimbatore",
    "villas in Coimbatore",
    "houses for sale Coimbatore",
    "land investment Tamil Nadu",
    "Saibaba Colony real estate",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "V.V Properties",
    title: "V.V Properties · Find a Place. Build Your Future.",
    description:
      "Discover curated residential plots, villas, homes, and commercial real estate in Coimbatore, Tamil Nadu.",
    images: [
      {
        url: "/images/hero-villa.jpg",
        width: 1200,
        height: 900,
        alt: "V.V Properties Coimbatore Architectural Showcase",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "V.V Properties · Coimbatore Real Estate",
    description:
      "Discover properties and investment opportunities in the locations that matter.",
    images: ["/images/hero-villa.jpg"],
  },
  alternates: {
    canonical: "/",
  },
};

async function ChromeLoader({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <LiveDataProvider initialSettings={settings}>
      <SiteChrome settings={settings}>{children}</SiteChrome>
    </LiveDataProvider>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: "V.V Properties",
    url: siteUrl,
    image: `${siteUrl}/images/hero-villa.jpg`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Gandhinagar, Saibaba Colony",
      addressLocality: "Coimbatore",
      addressRegion: "TN",
      postalCode: "641043",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 11.0337893,
      longitude: 76.9532122,
    },
    openingHours: "Mo-Su 09:00-21:00",
    sameAs: [DEFAULT_SITE_SETTINGS.google_business_url],
  };

  return (
    <html lang="en" className={`${outfit.variable} antialiased`}>
      <body className="min-h-screen flex flex-col bg-white text-[#111111]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LenisProvider>
          <Suspense fallback={null}>
            <Preloader />
            <ScrollProgress />
          </Suspense>
          <Suspense
            fallback={<main className="flex-1 min-h-screen">{children}</main>}
          >
            <ChromeLoader>{children}</ChromeLoader>
          </Suspense>
        </LenisProvider>
      </body>
    </html>
  );
}
