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
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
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
} from "@/lib/firebase/repository";
import type { Property, Reel, SiteSettings } from "@/types/database";

interface LiveDataContextValue {
  settings: SiteSettings | null;
  properties: Property[] | null;
  reels: Reel[] | null;
  mode: "live" | "preview";
}

const LiveDataContext = createContext<LiveDataContextValue>({
  settings: null,
  properties: null,
  reels: null,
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
  const [properties, setProperties] = useState<Property[] | null>(null);
  const [reels, setReels] = useState<Reel[] | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const syncFromPreview = () => {
        const snap = previewStore.getSnapshot();
        setSettings(snap.settings);
        setProperties(snap.properties);
        setReels(snap.reels);
      };

      const unsub = previewStore.subscribe(syncFromPreview);
      // Schedule initial preview store hydration outside synchronous effect body
      const id = window.requestAnimationFrame(syncFromPreview);
      return () => {
        window.cancelAnimationFrame(id);
        unsub();
      };
    }

    const { db } = getFirebaseServices();
    if (!db) return;
    void initFirebaseAnalytics();

    if (
      typeof window !== "undefined" &&
      !window.location.pathname.startsWith("/admin")
    ) {
      const dateKey = new Date().toISOString().slice(0, 10);
      const visitSessionKey = `vv_visit_logged_${dateKey}`;
      if (!window.sessionStorage.getItem(visitSessionKey)) {
        window.sessionStorage.setItem(visitSessionKey, "1");
        void setDoc(
          doc(db, "site_analytics", dateKey),
          {
            date: dateKey,
            visits: increment(1),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => null);
      }
    }

    let hasGlobalSettings = false;

    const unsubSettings = onSnapshot(
      doc(db, "system_settings", "global"),
      (snap) => {
        if (snap.exists()) {
          hasGlobalSettings = true;
          setSettings(mapFirestoreSettings(snap.data()));
        }
      },
      () => {}
    );

    const propsQuery = query(
      collection(db, "properties"),
      where("status", "==", "active")
    );
    const unsubProps = onSnapshot(
      propsQuery,
      (snap) => {
        if (snap.empty && !hasGlobalSettings) return;
        const mapped = snap.docs
          .map((d) => mapFirestoreProperty(d.id, d.data()))
          .filter((p) => p.is_published && p.availability_status === "Available");
        if (mapped.length > 0 || hasGlobalSettings) {
          setProperties(mapped);
        }
      },
      () => {}
    );

    const reelsQuery = query(
      collection(db, "reels"),
      where("is_published", "==", true)
    );
    const unsubReels = onSnapshot(
      reelsQuery,
      (snap) => {
        if (snap.empty) return;
        const mapped = snap.docs
          .map((d) => mapFirestoreReel(d.id, d.data()))
          .filter((r) => r.is_published)
          .sort((a, b) => a.display_order - b.display_order);
        if (mapped.length > 0) {
          setReels(mapped);
        }
      },
      () => {}
    );

    return () => {
      unsubSettings();
      unsubProps();
      unsubReels();
    };
  }, []);

  return (
    <LiveDataContext.Provider
      value={{
        settings: settings ?? initialSettings,
        properties,
        reels,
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
    return ctx.properties.filter(
      (p) => p.is_published !== false && p.availability_status === "Available"
    );
  }
  return fallback;
}

export function useLivePropertiesRaw(): Property[] | null {
  return useContext(LiveDataContext).properties;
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
