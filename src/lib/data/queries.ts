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
  mapFirestoreProperty,
  mapFirestoreReel,
  mapFirestoreSettings,
  mapFirestoreTestimonial,
} from "@/lib/firebase/repository";
import {
  type Property,
  type PropertyFilterParams,
  type Reel,
  type SiteSettings,
  type Testimonial,
} from "@/types/database";
import {
  DEFAULT_SITE_SETTINGS,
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
    // Primary query matching hardened firestore.rules:
    // surfaces ALL published properties (Available, Booked, Sold)
    return await getDocs(
      query(collection(db, "properties"), where("is_published", "==", true))
    );
  } catch {
    // Backwards-compatible fallback when live Firebase Console still has older
    // `status == 'active' && is_published != false` rules deployed
    try {
      return await getDocs(
        query(
          collection(db, "properties"),
          where("status", "==", "active"),
          where("is_published", "==", true)
        )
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
    const locations = Array.from(
      new Set(DEMO_PROPERTIES.map((p) => p.location))
    ).sort();
    const { filtered, total } = filterAndSortProperties(
      DEMO_PROPERTIES,
      filters
    );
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
      .filter((p) => p.is_published !== false);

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
  return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
}

export const getPropertyBySlug = cache(
  async (slug: string): Promise<Property | null> => {
    if (!isFirebaseConfigured) {
      return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
    }

    await connection();

    try {
      const { db } = getFirebaseServices();
      if (!db) {
        return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
      }

      // 1. Primary slug query matching hardened rules (Available, Booked, Sold)
      let snap = await getDocs(
        query(
          collection(db, "properties"),
          where("slug", "==", slug),
          where("is_published", "==", true),
          fbLimit(1)
        )
      ).catch(() => null);

      // 2. Fallback for older deployed rules requiring status == 'active'
      if (!snap) {
        snap = await getDocs(
          query(
            collection(db, "properties"),
            where("slug", "==", slug),
            where("status", "==", "active"),
            where("is_published", "==", true),
            fbLimit(1)
          )
        ).catch(() => null);
      }

      if (snap && !snap.empty) {
        const docSnap = snap.docs[0];
        const prop = mapFirestoreProperty(docSnap.id, docSnap.data());
        if (prop.is_published) {
          return prop;
        }
      }

      // 3. Direct document ID fallback in case URL uses Firestore doc ID
      const byIdSnap = await getDoc(doc(db, "properties", slug)).catch(
        () => null
      );
      if (byIdSnap?.exists()) {
        const prop = mapFirestoreProperty(byIdSnap.id, byIdSnap.data());
        if (prop.is_published) {
          return prop;
        }
        return null;
      }

      // Only show demo listings if live Firestore has never been initialized
      if (await hasLiveFirebaseDatabase(db)) {
        return null;
      }
      return DEMO_PROPERTIES.find((p) => p.slug === slug) ?? null;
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
