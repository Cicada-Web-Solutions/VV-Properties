import { cache } from "react";
import { connection } from "next/server";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit as fbLimit,
  query,
  where,
  type Firestore,
  type QuerySnapshot,
  type DocumentData,
} from "firebase/firestore";
import {
  getFirebaseServices,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import {
  mapFirestoreBlog,
  mapFirestoreProperty,
  mapFirestoreReel,
  mapFirestoreSettings,
  mapFirestoreSiteCopy,
  mapFirestoreTestimonial,
} from "@/lib/firebase/repository";
import {
  isPropertyPubliclyVisible,
  type BlogPost,
  type Property,
  type PropertyFilterParams,
  type Reel,
  type SiteCopy,
  type SiteSettings,
  type Testimonial,
} from "@/types/database";
import {
  DEFAULT_SITE_COPY,
  DEFAULT_SITE_SETTINGS,
  DEMO_BLOGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "./demo-data";
import { filterAndSortProperties } from "./filters";

export { filterAndSortProperties };

export interface PropertyQueryResult {
  properties: Property[];
  total: number;
  locations: string[];
  usingDemoData: boolean;
}

async function queryPublishedPropertiesSnapshot(
  db: Firestore
): Promise<QuerySnapshot<DocumentData> | null> {
  try {
    // Primary query matching both live Firebase Console rules and repo firestore.rules:
    // returns only published, active (Ongoing, Prelaunch, Upcoming) projects;
    // Drafts (`status == 'draft'`) and Sold Out (`status == 'sold_out'`) are excluded.
    return await getDocs(
      query(
        collection(db, "properties"),
        where("status", "==", "active"),
        where("is_published", "==", true)
      )
    );
  } catch {
    // Fallback for environments where rules filter on `is_published == true` only
    try {
      return await getDocs(
        query(collection(db, "properties"), where("is_published", "==", true))
      );
    } catch {
      return null;
    }
  }
}

async function hasLiveFirebaseDatabase(db: Firestore): Promise<boolean> {
  try {
    const settingsSnap = await getDoc(doc(db, "system_settings", "global"));
    return settingsSnap.exists();
  } catch {
    return false;
  }
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isFirebaseConfigured) {
    return DEFAULT_SITE_SETTINGS;
  }

  await connection();

  try {
    const { db } = getFirebaseServices();
    if (!db) return DEFAULT_SITE_SETTINGS;

    const snap = await getDoc(doc(db, "system_settings", "global"));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return mapFirestoreSettings(snap.data());
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});

export async function getPublishedProperties(
  filters: PropertyFilterParams = {}
): Promise<PropertyQueryResult> {
  const demoFallback = () => {
    const visibleDemo = DEMO_PROPERTIES.filter(isPropertyPubliclyVisible);
    const locations = Array.from(
      new Set(visibleDemo.map((p) => p.location))
    ).sort();
    const { filtered, total } = filterAndSortProperties(visibleDemo, filters);
    return { properties: filtered, total, locations, usingDemoData: true };
  };

  if (!isFirebaseConfigured) {
    return demoFallback();
  }

  await connection();

  try {
    const { db } = getFirebaseServices();
    if (!db) return demoFallback();

    const snap = await queryPublishedPropertiesSnapshot(db);
    if (!snap) {
      return demoFallback();
    }

    if (snap.empty) {
      if (await hasLiveFirebaseDatabase(db)) {
        return {
          properties: [],
          total: 0,
          locations: [],
          usingDemoData: false,
        };
      }
      return demoFallback();
    }

    const mapped = snap.docs
      .map((d) => mapFirestoreProperty(d.id, d.data()))
      .filter(isPropertyPubliclyVisible);

    const locations = Array.from(
      new Set(mapped.map((p) => p.location).filter(Boolean))
    ).sort();
    const { filtered, total } = filterAndSortProperties(mapped, filters);
    return { properties: filtered, total, locations, usingDemoData: false };
  } catch {
    return demoFallback();
  }
}

export function getDemoPropertyBySlug(slug: string): Property | null {
  const match = DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
  return match && isPropertyPubliclyVisible(match) ? match : null;
}

export const getPropertyBySlug = cache(
  async (slug: string): Promise<Property | null> => {
    if (!isFirebaseConfigured) {
      return getDemoPropertyBySlug(slug);
    }

    await connection();

    try {
      const { db } = getFirebaseServices();
      if (!db) {
        return getDemoPropertyBySlug(slug);
      }

      // 1. Primary slug query matching live & hardened rules (published + active/non-sold-out)
      let snap = await getDocs(
        query(
          collection(db, "properties"),
          where("slug", "==", slug),
          where("status", "==", "active"),
          where("is_published", "==", true),
          fbLimit(1)
        )
      ).catch(() => null);

      // 2. Fallback for environments with legacy `is_published == true` rules only
      if (!snap) {
        snap = await getDocs(
          query(
            collection(db, "properties"),
            where("slug", "==", slug),
            where("is_published", "==", true),
            fbLimit(1)
          )
        ).catch(() => null);
      }

      if (snap && !snap.empty) {
        const docSnap = snap.docs[0];
        const prop = mapFirestoreProperty(docSnap.id, docSnap.data());
        if (isPropertyPubliclyVisible(prop)) {
          return prop;
        }
        return null;
      }

      // 3. Direct document ID fallback in case URL uses Firestore doc ID (still enforces visibility)
      const byIdSnap = await getDoc(doc(db, "properties", slug)).catch(
        () => null
      );
      if (byIdSnap?.exists()) {
        const prop = mapFirestoreProperty(byIdSnap.id, byIdSnap.data());
        if (isPropertyPubliclyVisible(prop)) {
          return prop;
        }
        return null;
      }

      // Only show demo listings if live Firestore has never been initialized
      if (await hasLiveFirebaseDatabase(db)) {
        return null;
      }
      return getDemoPropertyBySlug(slug);
    } catch {
      return null;
    }
  }
);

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

  await connection();

  try {
    const { db } = getFirebaseServices();
    if (!db) return { reels: DEMO_REELS, usingDemoData: true };

    const snap = await getDocs(
      query(collection(db, "reels"), where("is_published", "==", true))
    ).catch(() => null);

    if (!snap) {
      return { reels: DEMO_REELS, usingDemoData: true };
    }

    if (snap.empty) {
      if (await hasLiveFirebaseDatabase(db)) {
        return { reels: [], usingDemoData: false };
      }
      return { reels: DEMO_REELS, usingDemoData: true };
    }

    const reels = snap.docs
      .map((d) => mapFirestoreReel(d.id, d.data()))
      .filter((r) => r.is_published)
      .sort((a, b) => a.display_order - b.display_order);

    return { reels, usingDemoData: false };
  } catch {
    return { reels: DEMO_REELS, usingDemoData: true };
  }
}

export async function getPublishedTestimonials(): Promise<Testimonial[]> {
  if (!isFirebaseConfigured) {
    return [];
  }

  await connection();

  try {
    const { db } = getFirebaseServices();
    if (!db) return [];

    let snap = await getDocs(
      query(collection(db, "testimonials"), where("is_published", "==", true))
    ).catch(() => null);

    if (!snap) {
      snap = await getDocs(
        query(collection(db, "testimonials"), where("status", "==", "published"))
      ).catch(() => null);
    }

    if (!snap || snap.empty) return [];

    return snap.docs
      .map((d) => mapFirestoreTestimonial(d.id, d.data()))
      .filter((t) => t.is_published)
      .sort((a, b) => a.display_order - b.display_order);
  } catch {
    return [];
  }
}

export const getSiteCopy = cache(async (): Promise<SiteCopy> => {
  if (!isFirebaseConfigured) {
    return DEFAULT_SITE_COPY;
  }

  await connection();

  try {
    const { db } = getFirebaseServices();
    if (!db) return DEFAULT_SITE_COPY;

    const snap = await getDoc(doc(db, "system_settings", "copy")).catch(
      () => null
    );
    if (!snap || !snap.exists()) return DEFAULT_SITE_COPY;
    return mapFirestoreSiteCopy(snap.data());
  } catch {
    return DEFAULT_SITE_COPY;
  }
});

export async function getPublishedBlogs(): Promise<{
  blogs: BlogPost[];
  usingDemoData: boolean;
}> {
  if (!isFirebaseConfigured) {
    return {
      blogs: DEMO_BLOGS.filter((b) => b.is_published),
      usingDemoData: true,
    };
  }

  await connection();

  try {
    const { db } = getFirebaseServices();
    if (!db) {
      return {
        blogs: DEMO_BLOGS.filter((b) => b.is_published),
        usingDemoData: true,
      };
    }

    const [primarySnap, fallbackSnap] = await Promise.all([
      getDocs(
        query(collection(db, "blogs"), where("is_published", "==", true))
      ).catch(() => null),
      getDoc(doc(db, "system_settings", "blogs_store")).catch(() => null),
    ]);

    const primaryBlogs = primarySnap
      ? primarySnap.docs.map((d) => mapFirestoreBlog(d.id, d.data()))
      : [];
    const fallbackItems =
      fallbackSnap?.exists() && Array.isArray(fallbackSnap.data().items)
        ? (fallbackSnap.data().items as Array<Record<string, unknown>>)
        : [];
    const fallbackBlogs = fallbackItems.map((item) =>
      mapFirestoreBlog(String(item.id || ""), item)
    );

    const merged = new Map<string, BlogPost>();
    [...fallbackBlogs, ...primaryBlogs]
      .filter((b) => b.is_published && b.id)
      .forEach((b) => merged.set(b.id, b));

    const blogs = Array.from(merged.values()).sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    if (blogs.length === 0 && !(await hasLiveFirebaseDatabase(db))) {
      return {
        blogs: DEMO_BLOGS.filter((b) => b.is_published),
        usingDemoData: true,
      };
    }

    return { blogs, usingDemoData: false };
  } catch {
    return {
      blogs: DEMO_BLOGS.filter((b) => b.is_published),
      usingDemoData: true,
    };
  }
}

export async function getBlogBySlug(slug: string): Promise<BlogPost | null> {
  const { blogs } = await getPublishedBlogs();
  const normalized = slug.trim().toLowerCase();
  return (
    blogs.find(
      (b) =>
        b.slug.toLowerCase() === normalized || b.id.toLowerCase() === normalized
    ) || null
  );
}
