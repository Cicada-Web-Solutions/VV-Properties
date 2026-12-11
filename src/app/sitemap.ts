import type { MetadataRoute } from "next";
import { getPublishedBlogs, getPublishedProperties } from "@/lib/data/queries";
import { SERVICES_DATA } from "@/lib/data/services-data";
import { getCanonicalSiteUrl } from "@/lib/firebase/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getCanonicalSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${siteUrl}/properties`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${siteUrl}/services`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    ...SERVICES_DATA.map((s) => ({
      url: `${siteUrl}/services/${s.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: `${siteUrl}/blogs`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/reels`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  try {
    const [{ properties }, { blogs }] = await Promise.all([
      getPublishedProperties({ pageSize: 100 }),
      getPublishedBlogs(),
    ]);
    const propertyRoutes: MetadataRoute.Sitemap = properties.map((p) => ({
      url: `${siteUrl}/properties/${p.slug}`,
      lastModified: new Date(p.updated_at || p.created_at),
      changeFrequency: "weekly",
      priority: 0.85,
    }));
    const blogRoutes: MetadataRoute.Sitemap = blogs.map((b) => ({
      url: `${siteUrl}/blogs/${b.slug}`,
      lastModified: new Date(b.updated_at || b.created_at),
      changeFrequency: "monthly",
      priority: 0.75,
    }));
    return [...staticRoutes, ...propertyRoutes, ...blogRoutes];
  } catch {
    return staticRoutes;
  }
}
