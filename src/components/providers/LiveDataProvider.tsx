"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import {
  getFirebaseServices,
  initFirebaseAnalytics,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import { previewStore } from "@/lib/firebase/previewStore";
import {
  mapFirestoreProperty,
  mapFirestoreReel,
  mapFirestoreSettings,
  mapFirestoreTestimonial,
} from "@/lib/firebase/repository";
import type {
  Property,
  Reel,
  SiteSettings,
  Testimonial,
} from "@/types/database";

interface LiveDataContextValue {
  settings: SiteSettings | null;
  properties: Property[] | null;
  reels: Reel[] | null;
  testimonials: Testimonial[] | null;
  mode: "live" | "preview";
}

const LiveDataContext = createContext<LiveDataContextValue>({
  settings: null,
  properties: null,
  reels: null,
  testimonials: null,
  mode: isFirebaseConfigured ? "live" : "preview",
});

export function LiveDataProvider({
  initialSettings,
  children,
}: {
  initialSettings: SiteSettings;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [hasGlobalSettings, setHasGlobalSettings] = useState(false);
  const [rawProperties, setRawProperties] = useState<Property[] | null>(null);
  const [rawReels, setRawReels] = useState<Reel[] | null>(null);
  const [rawTestimonials, setRawTestimonials] = useState<Testimonial[] | null>(
    null
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const syncFromPreview = () => {
        const snap = previewStore.getSnapshot();
        setSettings(snap.settings);
        setHasGlobalSettings(true);
        setRawProperties(snap.properties);
        setRawReels(snap.reels);
        setRawTestimonials(snap.testimonials);
      };

      const unsub = previewStore.subscribe(syncFromPreview);
      const id = window.requestAnimationFrame(syncFromPreview);
      return () => {
        window.cancelAnimationFrame(id);
        unsub();
      };
    }

    const { db } = getFirebaseServices();
    if (!db) return;
    void initFirebaseAnalytics();

    let active = true;
    let unsubPropsFallback: Unsubscribe | null = null;
    let unsubTestimonialsFallback: Unsubscribe | null = null;

    // 1. Live Site Settings & Hero Banners
    const unsubSettings = onSnapshot(
      doc(db, "system_settings", "global"),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          setHasGlobalSettings(true);
          setSettings(mapFirestoreSettings(snap.data()));
        } else {
          setHasGlobalSettings(false);
        }
      },
      (err) => {
        console.warn("[LiveDataProvider] Settings listener error:", err.code);
      }
    );

    // 2. Live Published Properties (Available, Booked, Sold; Drafts excluded)
    const subscribePropertiesFallback = () => {
      if (!active || unsubPropsFallback) return;
      const fallbackQuery = query(
        collection(db, "properties"),
        where("status", "==", "active"),
        where("is_published", "==", true)
      );
      unsubPropsFallback = onSnapshot(
        fallbackQuery,
        (snap) => {
          if (!active) return;
          const mapped = snap.docs
            .map((d) => mapFirestoreProperty(d.id, d.data()))
            .filter((p) => p.is_published !== false);
          setRawProperties(mapped);
        },
        (err) => {
          console.warn(
            "[LiveDataProvider] Fallback properties listener error:",
            err.code
          );
        }
      );
    };

    const propsQuery = query(
      collection(db, "properties"),
      where("is_published", "==", true)
    );
    const unsubProps = onSnapshot(
      propsQuery,
      (snap) => {
        if (!active) return;
        const mapped = snap.docs
          .map((d) => mapFirestoreProperty(d.id, d.data()))
          .filter((p) => p.is_published !== false);
        setRawProperties(mapped);
      },
      (err) => {
        if (err.code === "permission-denied") {
          // Gracefully fall back if older Console rules requiring status == 'active' are still active
          subscribePropertiesFallback();
        } else {
          console.warn(
            "[LiveDataProvider] Properties listener error:",
            err.code
          );
        }
      }
    );

    // 3. Live Published Reels
    const reelsQuery = query(
      collection(db, "reels"),
      where("is_published", "==", true)
    );
    const unsubReels = onSnapshot(
      reelsQuery,
      (snap) => {
        if (!active) return;
        const mapped = snap.docs
          .map((d) => mapFirestoreReel(d.id, d.data()))
          .filter((r) => r.is_published)
          .sort((a, b) => a.display_order - b.display_order);
        setRawReels(mapped);
      },
      (err) => {
        console.warn("[LiveDataProvider] Reels listener error:", err.code);
      }
    );

    // 4. Live Published Testimonials
    const subscribeTestimonialsFallback = () => {
      if (!active || unsubTestimonialsFallback) return;
      const fallbackQuery = query(
        collection(db, "testimonials"),
        where("status", "==", "published")
      );
      unsubTestimonialsFallback = onSnapshot(
        fallbackQuery,
        (snap) => {
          if (!active) return;
          const mapped = snap.docs
            .map((d) => mapFirestoreTestimonial(d.id, d.data()))
            .filter((t) => t.is_published)
            .sort((a, b) => a.display_order - b.display_order);
          setRawTestimonials(mapped);
        },
        (err) => {
          console.warn(
            "[LiveDataProvider] Fallback testimonials listener error:",
            err.code
          );
        }
      );
    };

    const testimonialsQuery = query(
      collection(db, "testimonials"),
      where("is_published", "==", true)
    );
    const unsubTestimonials = onSnapshot(
      testimonialsQuery,
      (snap) => {
        if (!active) return;
        const mapped = snap.docs
          .map((d) => mapFirestoreTestimonial(d.id, d.data()))
          .filter((t) => t.is_published)
          .sort((a, b) => a.display_order - b.display_order);
        setRawTestimonials(mapped);
      },
      (err) => {
        if (err.code === "permission-denied") {
          subscribeTestimonialsFallback();
        } else {
          console.warn(
            "[LiveDataProvider] Testimonials listener error:",
            err.code
          );
        }
      }
    );

    return () => {
      active = false;
      unsubSettings();
      unsubProps();
      unsubReels();
      unsubTestimonials();
      if (unsubPropsFallback) unsubPropsFallback();
      if (unsubTestimonialsFallback) unsubTestimonialsFallback();
    };
  }, []);

  // Avoid overriding demo fallback ONLY if Firebase is live but has never been initialized
  // (no system_settings/global doc and zero properties). Once initialized, empty arrays are authoritative!
  const effectiveProperties =
    rawProperties === null
      ? null
      : rawProperties.length > 0 || hasGlobalSettings
      ? rawProperties
      : null;

  const effectiveReels =
    rawReels === null
      ? null
      : rawReels.length > 0 || hasGlobalSettings
      ? rawReels
      : null;

  return (
    <LiveDataContext.Provider
      value={{
        settings: settings ?? initialSettings,
        properties: effectiveProperties,
        reels: effectiveReels,
        testimonials: rawTestimonials,
        mode: isFirebaseConfigured ? "live" : "preview",
      }}
    >
      {children}
    </LiveDataContext.Provider>
  );
}

export function useLiveSettings(fallback: SiteSettings): SiteSettings {
  const ctx = useContext(LiveDataContext);
  return ctx.settings ?? fallback;
}

export function useLiveProperties(fallback: Property[]): Property[] {
  const ctx = useContext(LiveDataContext);
  if (ctx.properties !== null) {
    return ctx.properties.filter((p) => p.is_published !== false);
  }
  return fallback;
}

export function useLivePropertiesRaw(): Property[] | null {
  return useContext(LiveDataContext).properties;
}

export function useLivePropertyBySlug(
  slug: string,
  fallback: Property
): { property: Property; removed: boolean } {
  const ctx = useContext(LiveDataContext);
  if (ctx.properties === null) {
    return { property: fallback, removed: false };
  }
  const match = ctx.properties.find(
    (p) => p.slug === slug || p.id === slug || p.id === fallback.id
  );
  if (match) {
    return { property: match, removed: false };
  }
  // If live properties loaded from Firebase and this non-demo property is no longer published/present
  if (!fallback.is_demo) {
    return { property: fallback, removed: true };
  }
  return { property: fallback, removed: false };
}

export function useLiveReels(fallback: Reel[]): Reel[] {
  const ctx = useContext(LiveDataContext);
  if (ctx.reels !== null) {
    return ctx.reels
      .filter((r) => r.is_published !== false)
      .sort((a, b) => a.display_order - b.display_order);
  }
  return fallback;
}

export function useLiveTestimonials(fallback: Testimonial[]): Testimonial[] {
  const ctx = useContext(LiveDataContext);
  if (ctx.testimonials !== null) {
    return ctx.testimonials
      .filter((t) => t.is_published !== false)
      .sort((a, b) => a.display_order - b.display_order);
  }
  return fallback;
}
