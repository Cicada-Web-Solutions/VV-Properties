import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit as fbLimit,
  query,
  where,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase/config";
import {
  mapFirestoreProperty,
  mapFirestoreReel,
  mapFirestoreSettings,
} from "@/lib/firebase/repository";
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
  if (!isFirebaseConfigured) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const { db } = getFirebaseServices();
    if (!db) return DEFAULT_SITE_SETTINGS;

    const snap = await getDoc(doc(db, "system_settings", "global"));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return mapFirestoreSettings(snap.data());
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function filterAndSortProperties(
  items: Property[],
  filters: PropertyFilterParams
): { filtered: Property[]; total: number } {
  // Public catalog only surfaces available & published properties
  let result = items.filter(
    (p) => p.is_published !== false && p.availability_status === "Available"
  );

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
  const demoFallback = () => {
    const locations = Array.from(
      new Set(DEMO_PROPERTIES.map((p) => p.location))
    ).sort();
    const { filtered, total } = filterAndSortProperties(DEMO_PROPERTIES, filters);
    return { properties: filtered, total, locations, usingDemoData: true };
  };

  if (!isFirebaseConfigured) {
    return demoFallback();
  }

  try {
    const { db } = getFirebaseServices();
    if (!db) return demoFallback();

    // Query with status == 'active' first to satisfy strict Firestore rules
    const activeSnap = await getDocs(
      query(collection(db, "properties"), where("status", "==", "active"))
    ).catch(() => getDocs(collection(db, "properties")));

    if (!activeSnap || activeSnap.empty) {
      return demoFallback();
    }

    const mapped = activeSnap.docs.map((d) =>
      mapFirestoreProperty(d.id, d.data())
    );
    const locations = Array.from(
      new Set(mapped.map((p) => p.location).filter(Boolean))
    ).sort();
    const { filtered, total } = filterAndSortProperties(mapped, filters);
    return { properties: filtered, total, locations, usingDemoData: false };
  } catch {
    return demoFallback();
  }
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  if (!isFirebaseConfigured) {
    return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
  }

  try {
    const { db } = getFirebaseServices();
    if (!db) {
      return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
    }

    const snap = await getDocs(
      query(
        collection(db, "properties"),
        where("slug", "==", slug),
        where("status", "==", "active"),
        fbLimit(1)
      )
    ).catch(() =>
      getDocs(
        query(collection(db, "properties"), where("slug", "==", slug), fbLimit(1))
      )
    );

    if (!snap.empty) {
      const docSnap = snap.docs[0];
      const prop = mapFirestoreProperty(docSnap.id, docSnap.data());
      if (prop.is_published && prop.availability_status === "Available") {
        return prop;
      }
    }

    // Fallback to document id match in case a property URL used doc id
    const byIdSnap = await getDoc(doc(db, "properties", slug)).catch(() => null);
    if (byIdSnap?.exists()) {
      const prop = mapFirestoreProperty(byIdSnap.id, byIdSnap.data());
      if (prop.is_published && prop.availability_status === "Available") {
        return prop;
      }
    }

    return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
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
  if (!isFirebaseConfigured) {
    return { reels: DEMO_REELS, usingDemoData: true };
  }

  try {
    const { db } = getFirebaseServices();
    if (!db) return { reels: DEMO_REELS, usingDemoData: true };

    const snap = await getDocs(
      query(collection(db, "reels"), where("is_published", "==", true))
    ).catch(() => getDocs(collection(db, "reels")));

    if (!snap || snap.empty) {
      return { reels: DEMO_REELS, usingDemoData: true };
    }

    const reels = snap.docs
      .map((d) => mapFirestoreReel(d.id, d.data()))
      .filter((r) => r.is_published)
      .sort((a, b) => a.display_order - b.display_order);

    if (reels.length === 0) {
      return { reels: DEMO_REELS, usingDemoData: true };
    }

    return { reels, usingDemoData: false };
  } catch {
    return { reels: DEMO_REELS, usingDemoData: true };
  }
}
