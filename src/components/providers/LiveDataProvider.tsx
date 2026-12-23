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
import { DEFAULT_SITE_COPY } from "@/lib/data/demo-data";
import { previewStore } from "@/lib/firebase/previewStore";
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
  type Reel,
  type SiteCopy,
  type SiteSettings,
  type Testimonial,
} from "@/types/database";

interface LiveDataContextValue {
  settings: SiteSettings | null;
  siteCopy: SiteCopy | null;
  properties: Property[] | null;
  reels: Reel[] | null;
  testimonials: Testimonial[] | null;
  blogs: BlogPost[] | null;
  mode: "live" | "preview";
}

const LiveDataContext = createContext<LiveDataContextValue>({
  settings: null,
  siteCopy: null,
  properties: null,
  reels: null,
  testimonials: null,
  blogs: null,
  mode: isFirebaseConfigured ? "live" : "preview",
});

export function LiveDataProvider({
  initialSettings,
  initialCopy,
  children,
}: {
  initialSettings: SiteSettings;
  initialCopy?: SiteCopy;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [siteCopy, setSiteCopy] = useState<SiteCopy | null>(null);
  const [hasGlobalSettings, setHasGlobalSettings] = useState(false);
  const [rawProperties, setRawProperties] = useState<Property[] | null>(null);
  const [rawReels, setRawReels] = useState<Reel[] | null>(null);
  const [rawTestimonials, setRawTestimonials] = useState<Testimonial[] | null>(
    null
  );
  const [rawBlogs, setRawBlogs] = useState<BlogPost[] | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const syncFromPreview = () => {
        const snap = previewStore.getSnapshot();
        setSettings(snap.settings);
        setSiteCopy(snap.siteCopy);
        setHasGlobalSettings(true);
        setRawProperties(snap.properties.filter(isPropertyPubliclyVisible));
        setRawReels(snap.reels);
        setRawTestimonials(snap.testimonials);
        setRawBlogs(snap.blogs);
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

    const unsubCopy = onSnapshot(
      doc(db, "system_settings", "copy"),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          setSiteCopy(mapFirestoreSiteCopy(snap.data()));
        }
      },
      () => {}
    );

    // 2. Live Publicly Visible Properties (Ongoing, Prelaunch, Upcoming; Sold Out & Drafts excluded)
    const subscribePropertiesFallback = () => {
      if (!active || unsubPropsFallback) return;
      const fallbackQuery = query(
        collection(db, "properties"),
        where("is_published", "==", true)
      );
      unsubPropsFallback = onSnapshot(
        fallbackQuery,
        (snap) => {
          if (!active) return;
          const mapped = snap.docs
            .map((d) => mapFirestoreProperty(d.id, d.data()))
            .filter(isPropertyPubliclyVisible);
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
      where("status", "==", "active"),
      where("is_published", "==", true)
    );
    const unsubProps = onSnapshot(
      propsQuery,
      (snap) => {
        if (!active) return;
        const mapped = snap.docs
          .map((d) => mapFirestoreProperty(d.id, d.data()))
          .filter(isPropertyPubliclyVisible);
        setRawProperties(mapped);
      },
      (err) => {
        if (err.code === "permission-denied") {
          // Gracefully fall back if rules allow `is_published == true` directly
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

    // 5. Live Published Blogs (primary collection + blogs_store fallback)
    let primaryBlogsCache: BlogPost[] = [];
    let fallbackBlogsCache: BlogPost[] = [];
    let hasBlogSignal = false;
    const emitBlogs = () => {
      if (!active || !hasBlogSignal) return;
      const merged = new Map<string, BlogPost>();
      [...fallbackBlogsCache, ...primaryBlogsCache]
        .filter((b) => b.is_published && b.id)
        .forEach((b) => merged.set(b.id, b));
      setRawBlogs(
        Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      );
    };

    const unsubBlogs = onSnapshot(
      query(collection(db, "blogs"), where("is_published", "==", true)),
      (snap) => {
        hasBlogSignal = true;
        primaryBlogsCache = snap.docs.map((d) =>
          mapFirestoreBlog(d.id, d.data())
        );
        emitBlogs();
      },
      () => {}
    );

    const unsubBlogsFallback = onSnapshot(
      doc(db, "system_settings", "blogs_store"),
      (snap) => {
        hasBlogSignal = true;
        const items =
          snap.exists() && Array.isArray(snap.data().items)
            ? (snap.data().items as Array<Record<string, unknown>>)
            : [];
        fallbackBlogsCache = items.map((it) =>
          mapFirestoreBlog(String(it.id || ""), it)
        );
        emitBlogs();
      },
      () => {}
    );

    return () => {
      active = false;
      unsubSettings();
      unsubCopy();
      unsubProps();
      unsubReels();
      unsubTestimonials();
      unsubBlogs();
      unsubBlogsFallback();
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

  const effectiveBlogs =
    rawBlogs === null
      ? null
      : rawBlogs.length > 0 || hasGlobalSettings
      ? rawBlogs
      : null;

  return (
    <LiveDataContext.Provider
      value={{
        settings: settings ?? initialSettings,
        siteCopy: siteCopy ?? initialCopy ?? DEFAULT_SITE_COPY,
        properties: effectiveProperties,
        reels: effectiveReels,
        testimonials: rawTestimonials,
        blogs: effectiveBlogs,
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

export function useLiveCopy(fallback?: SiteCopy): SiteCopy {
  const ctx = useContext(LiveDataContext);
  return ctx.siteCopy ?? fallback ?? DEFAULT_SITE_COPY;
}

export function useLiveBlogs(fallback: BlogPost[]): BlogPost[] {
  const ctx = useContext(LiveDataContext);
  if (ctx.blogs !== null) {
    return ctx.blogs.filter((b) => b.is_published);
  }
  return fallback;
}

export function useLiveProperties(fallback: Property[]): Property[] {
  const ctx = useContext(LiveDataContext);
  if (ctx.properties !== null) {
    return ctx.properties.filter(isPropertyPubliclyVisible);
  }
  return fallback.filter(isPropertyPubliclyVisible);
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
    if (!isPropertyPubliclyVisible(fallback)) {
      return { property: fallback, removed: true };
    }
    return { property: fallback, removed: false };
  }
  const match = ctx.properties.find(
    (p) =>
      isPropertyPubliclyVisible(p) &&
      (p.slug === slug || p.id === slug || p.id === fallback.id)
  );
  if (match) {
    return { property: match, removed: false };
  }
  // If live properties loaded from Firebase and this non-demo property is sold out, unpublished, or deleted
  if (!fallback.is_demo) {
    return { property: fallback, removed: true };
  }
  if (!isPropertyPubliclyVisible(fallback)) {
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
