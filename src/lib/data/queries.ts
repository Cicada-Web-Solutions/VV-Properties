import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  BUDGET_RANGES,
  type Property,
  type PropertyFilterParams,
  type Reel,
  type SiteSettings,
} from "@/types/database";
import {
  DEFAULT_SITE_SETTINGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "./demo-data";

export interface PropertyQueryResult {
  properties: Property[];
  total: number;
  locations: string[];
  usingDemoData: boolean;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DEFAULT_SITE_SETTINGS;

    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...data };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

function filterAndSortProperties(
  items: Property[],
  filters: PropertyFilterParams
): { filtered: Property[]; total: number } {
  // Public catalog only surfaces available & published properties
  let result = items.filter((p) => p.availability_status === "Available");

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        (p.micro_location?.toLowerCase().includes(q) ?? false) ||
        p.property_type.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q)
    );
  }

  if (filters.location && filters.location !== "All") {
    const loc = filters.location.toLowerCase();
    result = result.filter((p) => p.location.toLowerCase().includes(loc));
  }

  if (filters.propertyType && filters.propertyType !== "All") {
    result = result.filter((p) => p.property_type === filters.propertyType);
  }

  if (filters.propertyTypes && filters.propertyTypes.length > 0) {
    result = result.filter((p) =>
      filters.propertyTypes!.includes(p.property_type)
    );
  }

  if (filters.availability && filters.availability !== "All") {
    result = result.filter(
      (p) => p.availability_status === filters.availability
    );
  }

  if (filters.featuredOnly) {
    result = result.filter((p) => p.is_featured);
  }

  let minP = filters.minPrice;
  let maxP = filters.maxPrice;

  if (filters.budgetRange) {
    const preset = BUDGET_RANGES.find((b) => b.value === filters.budgetRange);
    if (preset) {
      if (minP === undefined && preset.min !== undefined) minP = preset.min;
      if (maxP === undefined && preset.max !== undefined) maxP = preset.max;
    }
  }

  if (minP !== undefined && !Number.isNaN(minP)) {
    result = result.filter((p) => p.price !== null && p.price >= minP!);
  }
  if (maxP !== undefined && !Number.isNaN(maxP)) {
    result = result.filter((p) => p.price !== null && p.price <= maxP!);
  }

  const sort = filters.sort ?? "featured";
  result.sort((a, b) => {
    if (sort === "price_asc") {
      return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
    }
    if (sort === "price_desc") {
      return (b.price ?? -1) - (a.price ?? -1);
    }
    if (sort === "newest") {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    // featured first, then newest
    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const total = result.length;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, filters.pageSize ?? 12);
  const start = (page - 1) * pageSize;

  return {
    filtered: result.slice(start, start + pageSize),
    total,
  };
}

export async function getPublishedProperties(
  filters: PropertyFilterParams = {}
): Promise<PropertyQueryResult> {
  if (!isSupabaseConfigured()) {
    const locations = Array.from(
      new Set(DEMO_PROPERTIES.map((p) => p.location))
    ).sort();
    const { filtered, total } = filterAndSortProperties(DEMO_PROPERTIES, filters);
    return { properties: filtered, total, locations, usingDemoData: true };
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      const locations = Array.from(new Set(DEMO_PROPERTIES.map((p) => p.location))).sort();
      const { filtered, total } = filterAndSortProperties(DEMO_PROPERTIES, filters);
      return { properties: filtered, total, locations, usingDemoData: true };
    }

    const { data, error } = await supabase
      .from("properties")
      .select("*, property_images(*)")
      .eq("is_published", true)
      .eq("availability_status", "Available")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      const locations = Array.from(new Set(DEMO_PROPERTIES.map((p) => p.location))).sort();
      const { filtered, total } = filterAndSortProperties(DEMO_PROPERTIES, filters);
      return { properties: filtered, total, locations, usingDemoData: true };
    }

    const mapped: Property[] = data.map((row) => ({
      ...row,
      images: Array.isArray(row.property_images)
        ? [...row.property_images].sort((a, b) => a.display_order - b.display_order)
        : [],
      is_demo: false,
    }));

    const locations = Array.from(new Set(mapped.map((p) => p.location))).sort();
    const { filtered, total } = filterAndSortProperties(mapped, filters);
    return { properties: filtered, total, locations, usingDemoData: false };
  } catch {
    const locations = Array.from(new Set(DEMO_PROPERTIES.map((p) => p.location))).sort();
    const { filtered, total } = filterAndSortProperties(DEMO_PROPERTIES, filters);
    return { properties: filtered, total, locations, usingDemoData: true };
  }
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  if (!isSupabaseConfigured()) {
    return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
    }

    const { data, error } = await supabase
      .from("properties")
      .select("*, property_images(*)")
      .eq("slug", slug)
      .eq("is_published", true)
      .eq("availability_status", "Available")
      .maybeSingle();

    if (error || !data) {
      return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
    }

    return {
      ...data,
      images: Array.isArray(data.property_images)
        ? [...data.property_images].sort((a, b) => a.display_order - b.display_order)
        : [],
      is_demo: false,
    };
  } catch {
    return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
  }
}

export async function getSimilarProperties(
  property: Property,
  limit = 3
): Promise<Property[]> {
  const { properties } = await getPublishedProperties({ pageSize: 50 });
  return properties
    .filter((p) => p.id !== property.id && p.slug !== property.slug)
    .sort((a, b) => {
      const aScore =
        (a.property_type === property.property_type ? 2 : 0) +
        (a.location === property.location ? 1 : 0);
      const bScore =
        (b.property_type === property.property_type ? 2 : 0) +
        (b.location === property.location ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, limit);
}

export async function getPublishedReels(): Promise<{
  reels: Reel[];
  usingDemoData: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { reels: DEMO_REELS, usingDemoData: true };
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { reels: DEMO_REELS, usingDemoData: true };

    const { data, error } = await supabase
      .from("reels")
      .select("*")
      .eq("is_published", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { reels: DEMO_REELS, usingDemoData: true };
    }

    return {
      reels: data.map((r) => ({ ...r, is_demo: false })),
      usingDemoData: false,
    };
  } catch {
    return { reels: DEMO_REELS, usingDemoData: true };
  }
}
