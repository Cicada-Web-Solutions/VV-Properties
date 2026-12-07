import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import { adminLogs } from "./logs";
import { previewStore } from "./previewStore";

// Firebase Spark (Free) Plan Cloud Firestore storage quota: 1 GiB
export const SPARK_FIRESTORE_QUOTA_BYTES = 1024 * 1024 * 1024;

export interface MediaLibraryItem {
  id: string;
  url: string;
  fileName: string;
  scope: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface StorageUsageStats {
  usedBytes: number;
  quotaBytes: number;
  availableBytes: number;
  percentUsed: number;
  mediaBytes: number;
  mediaCount: number;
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

export async function fetchMediaAndStorageStats(): Promise<{
  mediaItems: MediaLibraryItem[];
  stats: StorageUsageStats;
}> {
  if (!isFirebaseConfigured) {
    const snap = previewStore.getSnapshot();
    const usedBytes = estimateJsonBytes(snap);
    const availableBytes = Math.max(0, SPARK_FIRESTORE_QUOTA_BYTES - usedBytes);
    return {
      mediaItems: [],
      stats: {
        usedBytes,
        quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
        availableBytes,
        percentUsed: (usedBytes / SPARK_FIRESTORE_QUOTA_BYTES) * 100,
        mediaBytes: 0,
        mediaCount: 0,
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
      stats: {
        usedBytes: 0,
        quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
        availableBytes: SPARK_FIRESTORE_QUOTA_BYTES,
        percentUsed: 0,
        mediaBytes: 0,
        mediaCount: 0,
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
    logsSnap,
    settingsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, "media_library"), orderBy("createdAt", "desc")))
      .catch(() => getDocs(collection(db, "media_library")))
      .catch(() => null),
    getDocs(collection(db, "properties")).catch(() => null),
    getDocs(collection(db, "reels")).catch(() => null),
    getDocs(collection(db, "enquiries")).catch(() => null),
    getDocs(collection(db, "testimonials")).catch(() => null),
    getDocs(collection(db, "activity_logs")).catch(() => null),
    getDocs(collection(db, "system_settings")).catch(() => null),
  ]);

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

      mediaItems.push({
        id: d.id,
        url: `/api/media/${d.id}`,
        fileName: String(data.fileName || "image.webp"),
        scope: String(data.scope || "general"),
        mimeType: String(data.mimeType || "image/webp"),
        sizeBytes: docFootprint,
        createdAt,
      });
    });
  }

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

  return {
    mediaItems,
    stats: {
      usedBytes,
      quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
      availableBytes,
      percentUsed: (usedBytes / SPARK_FIRESTORE_QUOTA_BYTES) * 100,
      mediaBytes,
      mediaCount: mediaItems.length,
      dataBytes,
      dataDocCount,
    },
  };
}

export async function deleteMediaLibraryItem(id: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const { db } = getFirebaseServices();
  if (!db) throw new Error("Firestore is not configured.");
  await deleteDoc(doc(db, "media_library", id));
  void adminLogs.append("MEDIA_DELETED", `Deleted media_library/${id}`);
}
