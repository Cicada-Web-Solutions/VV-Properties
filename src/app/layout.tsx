import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { LenisProvider } from "@/components/animations/LenisProvider";
import { Preloader } from "@/components/animations/Preloader";
import { ScrollProgress } from "@/components/navigation/ScrollProgress";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { LiveDataProvider } from "@/components/providers/LiveDataProvider";
import {
  getPublishedProperties,
  getSiteCopy,
  getSiteSettings,
} from "@/lib/data/queries";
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
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/assets/favicon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/assets/favicon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/assets/favicon.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico", sizes: "48x48 96x96", type: "image/x-icon" },
    ],
    shortcut: [{ url: "/assets/favicon-192.png", type: "image/png" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  title: {
    default:
      "V.V Properties · Real Estate Developer & Builder in Coimbatore | Villas, Plots & Turnkey Homes",
    template: "%s · V.V Properties | Real Estate Developer & Builder Coimbatore",
  },
  description:
    "V.V Properties is a trusted Real Estate Developer and Builder in Coimbatore, Tamil Nadu — developing DTCP-approved gated layouts, custom luxury villas, residential homes, commercial hubs, and turnkey construction projects.",
  keywords: [
    "V.V Properties",
    "Real Estate Developer in Coimbatore",
    "Builders in Coimbatore",
    "Villa Builders in Coimbatore",
    "Turnkey Home Construction Coimbatore",
    "DTCP Approved Plots Coimbatore",
    "Luxury Villas Coimbatore",
    "Property Developers Saibaba Colony",
    "Residential Layouts Saravanampatti",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "V.V Properties",
    title:
      "V.V Properties · Real Estate Developer & Builder in Coimbatore",
    description:
      "Trusted real estate developer and turnkey builder crafting planned residential layouts, luxury villas, and commercial spaces in Coimbatore, Tamil Nadu.",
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
    title: "V.V Properties · Real Estate Developer & Builder in Coimbatore",
    description:
      "Developed residential layouts, luxury villas, and custom turnkey construction across Coimbatore.",
    images: ["/images/hero-villa.jpg"],
  },
  alternates: {
    canonical: "/",
  },
};

async function ChromeLoader({ children }: { children: React.ReactNode }) {
  const [settings, siteCopy, propRes] = await Promise.all([
    getSiteSettings(),
    getSiteCopy(),
    getPublishedProperties({ pageSize: 50 }),
  ]);
  const initialLocations = Array.from(
    new Set(
      propRes.properties
        .map((p) => p.location?.trim())
        .filter((loc): loc is string => Boolean(loc))
    )
  ).slice(0, 8);

  return (
    <LiveDataProvider initialSettings={settings} initialCopy={siteCopy}>
      <SiteChrome settings={settings} initialLocations={initialLocations}>
        {children}
      </SiteChrome>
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
    "@type": ["HomeAndConstructionBusiness", "RealEstateAgent"],
    name: "V.V Properties",
    description:
      "Real Estate Developer and Builder specializing in DTCP & RERA-compliant residential layouts, custom villas, and turnkey commercial/residential construction in Coimbatore, Tamil Nadu.",
    url: siteUrl,
    image: `${siteUrl}/images/hero-villa.jpg`,
    telephone: "+919994889221",
    email: "vvpropertiesrealty@gmail.com",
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
    areaServed: "Coimbatore, Tamil Nadu",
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
