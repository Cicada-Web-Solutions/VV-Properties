import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import { adminLogs } from "./logs";
import { compressImageForFirestore } from "./mediaCompression";
import { previewStore } from "./previewStore";
import { extractMediaLibraryId, uploadMediaAsset } from "./storage";

// Firebase Spark (Free) Plan Cloud Firestore storage quota: 1 GiB
export const SPARK_FIRESTORE_QUOTA_BYTES = 1024 * 1024 * 1024;

export interface MediaUsageRef {
  collection:
    | "properties"
    | "reels"
    | "testimonials"
    | "blogs"
    | "tickets"
    | "system_settings"
    | "users";
  docId: string;
  label: string;
}

export interface MediaLibraryItem {
  id: string;
  url: string;
  fileName: string;
  scope: string;
  mimeType: string;
  sizeBytes: number;
  version?: number;
  createdAt: string;
  usages: MediaUsageRef[];
  usageCount: number;
  isUnused: boolean;
}

export interface SiteReferencedMediaItem {
  key: string;
  url: string;
  label: string;
  source: "local_asset" | "external_url";
  usages: MediaUsageRef[];
  usageCount: number;
}

export interface StorageUsageStats {
  usedBytes: number;
  quotaBytes: number;
  availableBytes: number;
  percentUsed: number;
  mediaBytes: number;
  mediaCount: number;
  unusedMediaCount: number;
  dataBytes: number;
  dataDocCount: number;
}

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

function estimateJsonBytes(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return JSON.stringify(obj || "").length;
  }
}

function normalizeUrlKey(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const mediaId = extractMediaLibraryId(trimmed);
  if (mediaId) return `media:${mediaId}`;
  return `url:${trimmed}`;
}

function addUsage(
  usageMap: Map<string, { rawUrl: string; refs: MediaUsageRef[] }>,
  url: unknown,
  ref: MediaUsageRef
): void {
  if (typeof url !== "string") return;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return;
  }
  const key = normalizeUrlKey(trimmed);
  const existing = usageMap.get(key);
  if (existing) {
    if (
      !existing.refs.some(
        (r) =>
          r.collection === ref.collection &&
          r.docId === ref.docId &&
          r.label === ref.label
      )
    ) {
      existing.refs.push(ref);
    }
  } else {
    usageMap.set(key, { rawUrl: trimmed, refs: [ref] });
  }
}

export async function fetchMediaAndStorageStats(): Promise<{
  mediaItems: MediaLibraryItem[];
  siteMediaItems: SiteReferencedMediaItem[];
  stats: StorageUsageStats;
}> {
  if (!isFirebaseConfigured) {
    const snap = previewStore.getSnapshot();
    const usedBytes = estimateJsonBytes(snap);
    const availableBytes = Math.max(0, SPARK_FIRESTORE_QUOTA_BYTES - usedBytes);
    const usageMap = new Map<
      string,
      { rawUrl: string; refs: MediaUsageRef[] }
    >();

    snap.properties.forEach((p) => {
      if (p.cover_image_url) {
        addUsage(usageMap, p.cover_image_url, {
          collection: "properties",
          docId: p.id,
          label: `Property Cover: ${p.title}`,
        });
      }
      p.images?.forEach((img) =>
        addUsage(usageMap, img.image_url, {
          collection: "properties",
          docId: p.id,
          label: `Property: ${p.title}`,
        })
      );
    });
    snap.reels.forEach((r) => {
      addUsage(usageMap, r.thumbnail_url, {
        collection: "reels",
        docId: r.id,
        label: `Reel: ${r.title}`,
      });
    });
    snap.testimonials.forEach((t) => {
      addUsage(usageMap, t.avatar_url, {
        collection: "testimonials",
        docId: t.id,
        label: `Testimonial: ${t.author_name}`,
      });
    });
    addUsage(usageMap, snap.settings.logo_url, {
      collection: "system_settings",
      docId: "global",
      label: "Site Logo",
    });
    snap.settings.hero_images?.forEach((u, idx) =>
      addUsage(usageMap, u, {
        collection: "system_settings",
        docId: "global",
        label: `Hero Slide #${idx + 1}`,
      })
    );

    const siteMediaItems: SiteReferencedMediaItem[] = Array.from(
      usageMap.entries()
    ).map(([key, entry]) => ({
      key,
      url: entry.rawUrl,
      label: entry.rawUrl.split("/").pop() || entry.rawUrl,
      source: entry.rawUrl.startsWith("/") ? "local_asset" : "external_url",
      usages: entry.refs,
      usageCount: entry.refs.length,
    }));

    return {
      mediaItems: [],
      siteMediaItems,
      stats: {
        usedBytes,
        quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
        availableBytes,
        percentUsed: (usedBytes / SPARK_FIRESTORE_QUOTA_BYTES) * 100,
        mediaBytes: 0,
        mediaCount: 0,
        unusedMediaCount: 0,
        dataBytes: usedBytes,
        dataDocCount:
          snap.properties.length + snap.reels.length + snap.enquiries.length + 1,
      },
    };
  }

  const { db } = getFirebaseServices();
  if (!db) {
    return {
      mediaItems: [],
      siteMediaItems: [],
      stats: {
        usedBytes: 0,
        quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
        availableBytes: SPARK_FIRESTORE_QUOTA_BYTES,
        percentUsed: 0,
        mediaBytes: 0,
        mediaCount: 0,
        unusedMediaCount: 0,
        dataBytes: 0,
        dataDocCount: 0,
      },
    };
  }

  const [
    mediaSnap,
    propsSnap,
    reelsSnap,
    enqSnap,
    testimonialsSnap,
    blogsSnap,
    logsSnap,
    settingsSnap,
    usersSnap,
    ticketsSnap,
    siteVisitsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, "media_library"), orderBy("createdAt", "desc")))
      .catch(() => getDocs(collection(db, "media_library")))
      .catch(() => null),
    getDocs(collection(db, "properties")).catch(() => null),
    getDocs(collection(db, "reels")).catch(() => null),
    getDocs(collection(db, "enquiries")).catch(() => null),
    getDocs(collection(db, "testimonials")).catch(() => null),
    getDocs(collection(db, "blogs")).catch(() => null),
    getDocs(collection(db, "activity_logs")).catch(() => null),
    getDocs(collection(db, "system_settings")).catch(() => null),
    getDocs(collection(db, "users")).catch(() => null),
    getDocs(collection(db, "tickets")).catch(() => null),
    getDocs(collection(db, "site_visits")).catch(() => null),
  ]);

  const usageMap = new Map<string, { rawUrl: string; refs: MediaUsageRef[] }>();

  propsSnap?.docs.forEach((d) => {
    const data = d.data();
    const title = String(data.title || d.id);
    addUsage(usageMap, data.cover_image_url, {
      collection: "properties",
      docId: d.id,
      label: `Property Cover: ${title}`,
    });
    if (Array.isArray(data.images)) {
      data.images.forEach((img: { image_url?: string }) =>
        addUsage(usageMap, img?.image_url, {
          collection: "properties",
          docId: d.id,
          label: `Property: ${title}`,
        })
      );
    }
    if (Array.isArray(data.media)) {
      data.media.forEach((m: { url?: string }) =>
        addUsage(usageMap, m?.url, {
          collection: "properties",
          docId: d.id,
          label: `Property Media: ${title}`,
        })
      );
    }
    if (Array.isArray(data.videos)) {
      data.videos.forEach((v: { url?: string }) =>
        addUsage(usageMap, v?.url, {
          collection: "properties",
          docId: d.id,
          label: `Property Video: ${title}`,
        })
      );
    }
  });

  blogsSnap?.docs.forEach((d) => {
    const data = d.data();
    const title = String(data.title || d.id);
    if (Array.isArray(data.images)) {
      data.images.forEach((u: unknown) =>
        addUsage(usageMap, u, {
          collection: "blogs",
          docId: d.id,
          label: `Blog: ${title}`,
        })
      );
    }
  });

  reelsSnap?.docs.forEach((d) => {
    const data = d.data();
    const title = String(data.title || d.id);
    addUsage(usageMap, data.thumbnail_url, {
      collection: "reels",
      docId: d.id,
      label: `Reel Thumbnail: ${title}`,
    });
    addUsage(usageMap, data.video_url || data.url, {
      collection: "reels",
      docId: d.id,
      label: `Reel Video: ${title}`,
    });
  });

  testimonialsSnap?.docs.forEach((d) => {
    const data = d.data();
    const author = String(data.author_name || data.authorName || d.id);
    addUsage(usageMap, data.avatar_url || data.avatarUrl, {
      collection: "testimonials",
      docId: d.id,
      label: `Testimonial: ${author}`,
    });
  });

  settingsSnap?.docs.forEach((d) => {
    if (d.id === "blogs_store") {
      const posts = Array.isArray(d.data().items)
        ? d.data().items
        : d.data().posts;
      if (Array.isArray(posts)) {
        posts.forEach((post: { id?: string; title?: string; images?: unknown[] }) => {
          const bTitle = String(post?.title || post?.id || "Blog Post");
          post?.images?.forEach((u) =>
            addUsage(usageMap, u, {
              collection: "blogs",
              docId: String(post?.id || "blogs_store"),
              label: `Blog: ${bTitle}`,
            })
          );
        });
      }
      return;
    }
    if (d.id !== "global") return;
    const data = d.data();
    addUsage(usageMap, data.logo_url || data.logoUrl, {
      collection: "system_settings",
      docId: "global",
      label: "Site Logo",
    });
    if (Array.isArray(data.hero_images)) {
      data.hero_images.forEach((u: unknown, idx: number) =>
        addUsage(usageMap, u, {
          collection: "system_settings",
          docId: "global",
          label: `Hero Slide #${idx + 1}`,
        })
      );
    }
    if (Array.isArray(data.hero_banners)) {
      data.hero_banners.forEach((b: { image_url?: string }, idx: number) =>
        addUsage(usageMap, b?.image_url, {
          collection: "system_settings",
          docId: "global",
          label: `Hero Banner #${idx + 1}`,
        })
      );
    }
  });

  usersSnap?.docs.forEach((d) => {
    const data = d.data();
    const label = String(data.email || data.displayName || d.id);
    addUsage(usageMap, data.photoURL || data.photoUrl, {
      collection: "users",
      docId: d.id,
      label: `Admin Avatar: ${label}`,
    });
  });

  [...(ticketsSnap?.docs ?? []), ...(siteVisitsSnap?.docs ?? [])].forEach((d) => {
    const data = d.data();
    if (!Array.isArray(data.attachments)) return;
    const tTitle = String(data.title || d.id);
    data.attachments.forEach((att: { url?: string; name?: string }) =>
      addUsage(usageMap, att?.url, {
        collection: "tickets",
        docId: d.id,
        label: `Ticket: ${tTitle}${att?.name ? ` (${att.name})` : ""}`,
      })
    );
  });

  let mediaBytes = 0;
  const mediaItems: MediaLibraryItem[] = [];

  if (mediaSnap) {
    mediaSnap.docs.forEach((d) => {
      const data = d.data();
      const rawLen =
        typeof data.dataUrl === "string"
          ? data.dataUrl.length
          : Number(data.sizeBytes || 0);
      const docFootprint = Math.max(Number(data.sizeBytes || 0), rawLen) + 256;
      mediaBytes += docFootprint;

      const createdRaw = data.createdAt;
      const createdAt =
        createdRaw && typeof createdRaw === "object" && "toDate" in createdRaw
          ? (createdRaw as { toDate: () => Date }).toDate().toISOString()
          : new Date().toISOString();

      const version =
        typeof data.version === "number" ? data.version : undefined;
      const refs = usageMap.get(`media:${d.id}`)?.refs ?? [];
      const displayUrl = version
        ? `/api/media/${d.id}?v=${version}`
        : `/api/media/${d.id}`;

      mediaItems.push({
        id: d.id,
        url: displayUrl,
        fileName: String(data.fileName || "image.webp"),
        scope: String(data.scope || "general"),
        mimeType: String(data.mimeType || "image/webp"),
        sizeBytes: docFootprint,
        version,
        createdAt,
        usages: refs,
        usageCount: refs.length,
        isUnused: refs.length === 0,
      });
    });
  }

  const siteMediaItems: SiteReferencedMediaItem[] = [];
  usageMap.forEach((entry, key) => {
    if (key.startsWith("media:")) return;
    siteMediaItems.push({
      key,
      url: entry.rawUrl,
      label: entry.rawUrl.split("/").pop() || entry.rawUrl,
      source: entry.rawUrl.startsWith("/") ? "local_asset" : "external_url",
      usages: entry.refs,
      usageCount: entry.refs.length,
    });
  });

  let dataBytes = 0;
  let dataDocCount = 0;
  for (const snap of [
    propsSnap,
    reelsSnap,
    enqSnap,
    testimonialsSnap,
    logsSnap,
    settingsSnap,
  ]) {
    if (!snap) continue;
    snap.docs.forEach((d) => {
      dataDocCount++;
      dataBytes += estimateJsonBytes(d.data()) + 128;
    });
  }

  const usedBytes = mediaBytes + dataBytes;
  const availableBytes = Math.max(0, SPARK_FIRESTORE_QUOTA_BYTES - usedBytes);
  const unusedMediaCount = mediaItems.filter((m) => m.isUnused).length;

  return {
    mediaItems,
    siteMediaItems,
    stats: {
      usedBytes,
      quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
      availableBytes,
      percentUsed: (usedBytes / SPARK_FIRESTORE_QUOTA_BYTES) * 100,
      mediaBytes,
      mediaCount: mediaItems.length,
      unusedMediaCount,
      dataBytes,
      dataDocCount,
    },
  };
}

export async function renameMediaLibraryItem(
  id: string,
  newFileName: string
): Promise<void> {
  const cleanName = newFileName.trim();
  if (!cleanName) throw new Error("File name cannot be empty.");
  if (!isFirebaseConfigured) return;

  const { db } = getFirebaseServices();
  if (!db) throw new Error("Firestore is not configured.");

  await updateDoc(doc(db, "media_library", id), {
    fileName: cleanName.slice(0, 140),
    updatedAt: serverTimestamp(),
  });
  void adminLogs.append("MEDIA_RENAMED", `${id} -> ${cleanName}`);
}

function matchesTargetUrl(
  candidate: unknown,
  matchMediaId: string | null,
  oldUrlTrimmed: string
): boolean {
  if (typeof candidate !== "string") return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (matchMediaId) {
    return extractMediaLibraryId(trimmed) === matchMediaId;
  }
  return trimmed === oldUrlTrimmed;
}

/**
 * Replaces every occurrence of `oldUrl` (or base `/api/media/{id}`) with `newUrl`
 * across properties, reels, testimonials, system_settings/global, and users.
 */
export async function replaceMediaReferencesEverywhere(
  oldUrl: string,
  newUrl: string
): Promise<number> {
  const trimmedOld = oldUrl.trim();
  const matchMediaId = extractMediaLibraryId(trimmedOld);

  if (!isFirebaseConfigured) {
    previewStore.mutate((draft) => {
      draft.properties.forEach((p) => {
        if (matchesTargetUrl(p.cover_image_url, matchMediaId, trimmedOld)) {
          p.cover_image_url = newUrl;
        }
        p.images?.forEach((img) => {
          if (matchesTargetUrl(img.image_url, matchMediaId, trimmedOld)) {
            img.image_url = newUrl;
          }
        });
      });
      draft.reels.forEach((r) => {
        if (matchesTargetUrl(r.thumbnail_url, matchMediaId, trimmedOld)) {
          r.thumbnail_url = newUrl;
        }
      });
      draft.testimonials.forEach((t) => {
        if (matchesTargetUrl(t.avatar_url, matchMediaId, trimmedOld)) {
          t.avatar_url = newUrl;
        }
      });
      if (matchesTargetUrl(draft.settings.logo_url, matchMediaId, trimmedOld)) {
        draft.settings.logo_url = newUrl;
      }
      draft.settings.hero_images = (draft.settings.hero_images || []).map((u) =>
        matchesTargetUrl(u, matchMediaId, trimmedOld) ? newUrl : u
      );
      if (draft.settings.hero_banners) {
        draft.settings.hero_banners = draft.settings.hero_banners.map((b) =>
          matchesTargetUrl(b.image_url, matchMediaId, trimmedOld)
            ? { ...b, image_url: newUrl }
            : b
        );
      }
    });
    return 1;
  }

  const { db } = getFirebaseServices();
  if (!db) throw new Error("Firestore is not configured.");

  const [
    propsSnap,
    reelsSnap,
    testimonialsSnap,
    settingsSnap,
    usersSnap,
    ticketsSnap,
  ] = await Promise.all([
    getDocs(collection(db, "properties")).catch(() => null),
    getDocs(collection(db, "reels")).catch(() => null),
    getDocs(collection(db, "testimonials")).catch(() => null),
    getDocs(collection(db, "system_settings")).catch(() => null),
    getDocs(collection(db, "users")).catch(() => null),
    getDocs(collection(db, "tickets")).catch(() => null),
  ]);

  let updatedCount = 0;
  const updates: Promise<unknown>[] = [];

  propsSnap?.docs.forEach((d) => {
    const data = d.data();
    const patch: DocumentData = {};
    let changed = false;

    if (matchesTargetUrl(data.cover_image_url, matchMediaId, trimmedOld)) {
      patch.cover_image_url = newUrl;
      changed = true;
    }
    if (Array.isArray(data.images)) {
      let arrChanged = false;
      const nextImages = data.images.map((img: Record<string, unknown>) => {
        if (matchesTargetUrl(img?.image_url, matchMediaId, trimmedOld)) {
          arrChanged = true;
          return { ...img, image_url: newUrl };
        }
        return img;
      });
      if (arrChanged) {
        patch.images = nextImages;
        changed = true;
      }
    }
    if (Array.isArray(data.media)) {
      let arrChanged = false;
      const nextMedia = data.media.map((m: Record<string, unknown>) => {
        if (matchesTargetUrl(m?.url, matchMediaId, trimmedOld)) {
          arrChanged = true;
          return { ...m, url: newUrl };
        }
        return m;
      });
      if (arrChanged) {
        patch.media = nextMedia;
        changed = true;
      }
    }

    if (changed) {
      updatedCount++;
      patch.updatedAt = serverTimestamp();
      updates.push(updateDoc(doc(db, "properties", d.id), patch));
    }
  });

  reelsSnap?.docs.forEach((d) => {
    const data = d.data();
    const patch: DocumentData = {};
    let changed = false;
    if (matchesTargetUrl(data.thumbnail_url, matchMediaId, trimmedOld)) {
      patch.thumbnail_url = newUrl;
      changed = true;
    }
    if (matchesTargetUrl(data.video_url, matchMediaId, trimmedOld)) {
      patch.video_url = newUrl;
      changed = true;
    }
    if (changed) {
      updatedCount++;
      patch.updatedAt = serverTimestamp();
      updates.push(updateDoc(doc(db, "reels", d.id), patch));
    }
  });

  testimonialsSnap?.docs.forEach((d) => {
    const data = d.data();
    if (matchesTargetUrl(data.avatar_url, matchMediaId, trimmedOld)) {
      updatedCount++;
      updates.push(
        updateDoc(doc(db, "testimonials", d.id), {
          avatar_url: newUrl,
          updatedAt: serverTimestamp(),
        })
      );
    }
  });

  settingsSnap?.docs.forEach((d) => {
    if (d.id === "blogs_store") {
      const bData = d.data();
      const rawKey = Array.isArray(bData.items)
        ? "items"
        : Array.isArray(bData.posts)
        ? "posts"
        : null;
      if (!rawKey) return;
      const list = bData[rawKey] as Array<Record<string, unknown>>;
      let listChanged = false;
      const nextList = list.map((post) => {
        if (!Array.isArray(post.images)) return post;
        let imgsChanged = false;
        const nextImgs = post.images.map((u: unknown) => {
          if (matchesTargetUrl(u, matchMediaId, trimmedOld)) {
            imgsChanged = true;
            return newUrl;
          }
          return u;
        });
        if (!imgsChanged) return post;
        listChanged = true;
        return { ...post, images: nextImgs };
      });
      if (listChanged) {
        updatedCount++;
        updates.push(
          updateDoc(doc(db, "system_settings", "blogs_store"), {
            [rawKey]: nextList,
            updatedAt: serverTimestamp(),
          })
        );
      }
      return;
    }
    if (d.id !== "global") return;
    const data = d.data();
    const patch: DocumentData = {};
    let changed = false;

    if (matchesTargetUrl(data.logo_url, matchMediaId, trimmedOld)) {
      patch.logo_url = newUrl;
      patch.logoUrl = newUrl;
      changed = true;
    } else if (matchesTargetUrl(data.logoUrl, matchMediaId, trimmedOld)) {
      patch.logo_url = newUrl;
      patch.logoUrl = newUrl;
      changed = true;
    }

    if (Array.isArray(data.hero_images)) {
      let arrChanged = false;
      const nextHero = data.hero_images.map((u: unknown) => {
        if (matchesTargetUrl(u, matchMediaId, trimmedOld)) {
          arrChanged = true;
          return newUrl;
        }
        return u;
      });
      if (arrChanged) {
        patch.hero_images = nextHero;
        patch.heroImages = nextHero;
        changed = true;
      }
    }

    if (Array.isArray(data.hero_banners)) {
      let arrChanged = false;
      const nextBanners = data.hero_banners.map((b: Record<string, unknown>) => {
        if (matchesTargetUrl(b?.image_url, matchMediaId, trimmedOld)) {
          arrChanged = true;
          return { ...b, image_url: newUrl };
        }
        return b;
      });
      if (arrChanged) {
        patch.hero_banners = nextBanners;
        changed = true;
      }
    }

    if (changed) {
      updatedCount++;
      patch.updatedAt = serverTimestamp();
      updates.push(setDoc(doc(db, "system_settings", "global"), patch, { merge: true }));
    }
  });

  usersSnap?.docs.forEach((d) => {
    const data = d.data();
    if (matchesTargetUrl(data.photoURL, matchMediaId, trimmedOld)) {
      updatedCount++;
      updates.push(
        updateDoc(doc(db, "users", d.id), {
          photoURL: newUrl,
          updatedAt: serverTimestamp(),
        })
      );
    }
  });

  ticketsSnap?.docs.forEach((d) => {
    const data = d.data();
    if (!Array.isArray(data.attachments)) return;
    let arrChanged = false;
    const nextAttachments = data.attachments.map(
      (att: Record<string, unknown>) => {
        if (matchesTargetUrl(att?.url, matchMediaId, trimmedOld)) {
          arrChanged = true;
          return { ...att, url: newUrl };
        }
        return att;
      }
    );
    if (arrChanged) {
      updatedCount++;
      updates.push(
        updateDoc(doc(db, "tickets", d.id), {
          attachments: nextAttachments,
          updatedAt: serverTimestamp(),
        })
      );
    }
  });

  await Promise.all(updates);
  return updatedCount;
}

/**
 * Replaces an existing Firebase `media_library/{id}` asset in place and
 * updates cache-busted references everywhere across the site.
 */
export async function replaceMediaLibraryItem(
  id: string,
  file: File
): Promise<{ newUrl: string; updatedDocs: number }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file to replace this asset.");
  }
  if (!isFirebaseConfigured) {
    throw new Error("Firebase is required to replace cloud media assets.");
  }

  const { db } = getFirebaseServices();
  if (!db) throw new Error("Firestore is not configured.");

  const compressed = await compressImageForFirestore(file, {
    maxDimension: 1600,
    maxBytes: 320 * 1024,
  });

  const version = Date.now();
  await updateDoc(doc(db, "media_library", id), {
    dataUrl: compressed.dataUrl,
    mimeType: compressed.mimeType,
    sizeBytes: compressed.sizeBytes,
    fileName: file.name,
    version,
    updatedAt: serverTimestamp(),
  });

  const newUrl = `/api/media/${id}?v=${version}`;
  const updatedDocs = await replaceMediaReferencesEverywhere(
    `/api/media/${id}`,
    newUrl
  );

  void adminLogs.append(
    "MEDIA_REPLACED",
    `${id} -> ${file.name} (${Math.round(compressed.sizeBytes / 1024)} KB, updated ${updatedDocs} records)`
  );

  return { newUrl, updatedDocs };
}

/**
 * Uploads a replacement image and swaps a static/external image URL across all
 * website records (hero slides, properties, reels, testimonials, site logo).
 */
export async function replaceStaticSiteMedia(
  oldUrl: string,
  file: File
): Promise<{ newUrl: string; updatedDocs: number }> {
  const uploaded = await uploadMediaAsset(file, "brand-assets");
  const updatedDocs = await replaceMediaReferencesEverywhere(
    oldUrl,
    uploaded.url
  );
  void adminLogs.append(
    "SITE_MEDIA_REPLACED",
    `${oldUrl} -> ${uploaded.url} (${updatedDocs} records updated)`
  );
  return { newUrl: uploaded.url, updatedDocs };
}

export async function deleteMediaLibraryItem(id: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const { db } = getFirebaseServices();
  if (!db) throw new Error("Firestore is not configured.");
  await deleteDoc(doc(db, "media_library", id));
  void adminLogs.append("MEDIA_DELETED", `Deleted media_library/${id}`);
}

/**
 * Automatically deletes any uploaded Firebase `media_library` assets that are
 * referenced nowhere across Properties, Blogs, Reels, Testimonials, Hero/Logo,
 * or Admin Profiles — skipping newly uploaded files within `graceMs` (default 5 min)
 * so drafts currently being composed are never accidentally wiped.
 */
export async function autoPruneUnusedMedia(options?: {
  graceMs?: number;
}): Promise<{ deletedCount: number; freedBytes: number }> {
  if (!isFirebaseConfigured) return { deletedCount: 0, freedBytes: 0 };
  const graceMs = options?.graceMs ?? 5 * 60 * 1000;
  const cutoff = Date.now() - graceMs;

  const { mediaItems } = await fetchMediaAndStorageStats();
  const candidates = mediaItems.filter((item) => {
    if (!item.isUnused) return false;
    const createdMs = new Date(item.createdAt).getTime();
    return Number.isFinite(createdMs) ? createdMs < cutoff : true;
  });

  if (candidates.length === 0) {
    return { deletedCount: 0, freedBytes: 0 };
  }

  let freedBytes = 0;
  let deletedCount = 0;
  const { db } = getFirebaseServices();
  if (!db) return { deletedCount: 0, freedBytes: 0 };

  for (const item of candidates) {
    try {
      await deleteDoc(doc(db, "media_library", item.id));
      deletedCount++;
      freedBytes += item.sizeBytes;
    } catch {
      // Stop if non-super-admin lacks delete permission
    }
  }

  if (deletedCount > 0) {
    void adminLogs.append(
      "AUTO_PRUNE_UNUSED_MEDIA",
      `Auto-deleted ${deletedCount} unused image(s), freed ${formatStorageBytes(
        freedBytes
      )}`
    );
  }

  return { deletedCount, freedBytes };
}
