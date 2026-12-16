import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import {
  firebaseConfig,
  getFirebaseServices,
  isFirebaseConfigured,
} from "./config";
import { adminLogs } from "./logs";
import { compressImageForFirestore } from "./mediaCompression";

export interface FirebaseUploadResult {
  url: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export type MediaUploadScope =
  | "brand-assets"
  | "banners"
  | "testimonials"
  | "reels"
  | "avatars"
  | "tickets"
  | string;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/svg+xml",
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export const DOCUMENT_EXTENSION_MIME: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
};

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set(
  Object.values(DOCUMENT_EXTENSION_MIME)
);

export const TICKET_FILE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.svg,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/*";

export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_TICKET_DOCUMENT_SPARK_BYTES = 650 * 1024; // 650 KB (Spark Firestore base64 safe limit)
export const MAX_TICKET_DOCUMENT_STORAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export const USE_FIREBASE_STORAGE =
  (process.env.NEXT_PUBLIC_FIREBASE_USE_STORAGE ?? "").trim() === "true";

export function isTemporaryBlobUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.trim().toLowerCase().startsWith("blob:");
}

export function assertNoBlobUrl(
  url: string | null | undefined,
  fieldLabel = "Image URL"
): void {
  if (isTemporaryBlobUrl(url)) {
    throw new Error(
      `${fieldLabel} cannot use a temporary browser blob: URL. Please upload the file and wait for the upload to complete before saving.`
    );
  }
}

export function extractMediaLibraryId(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(/^\/api\/media\/([A-Za-z0-9_-]{1,128})(?:\?.*)?$/);
  return match ? match[1] : null;
}

export function extractFirebaseStoragePath(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith("http")) return null;
  try {
    const parsed = new URL(trimmed);
    const isFirebaseHost =
      parsed.hostname === "firebasestorage.googleapis.com" ||
      parsed.hostname.endsWith(".firebasestorage.app") ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "localhost";
    if (!isFirebaseHost) return null;
    const match = parsed.pathname.match(/\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (!match) return null;
    const bucket = decodeURIComponent(match[1]);
    if (
      firebaseConfig.storageBucket &&
      bucket !== firebaseConfig.storageBucket &&
      !bucket.startsWith(firebaseConfig.projectId)
    ) {
      return null;
    }
    return decodeURIComponent(match[2]);
  } catch {
    return null;
  }
}

/**
 * Bypass Next.js `/_next/image` re-encoding for already-compressed `/api/media/*`
 * Firestore assets, inline `data:` URLs, and arbitrary external URLs not in
 * `next.config.ts` `remotePatterns`. Static `/images/*`, `/assets/*`, and
 * Firebase Storage URLs still use full Next.js Image Optimization.
 */
export function shouldBypassImageOptimizer(
  src: string | null | undefined
): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (trimmed.startsWith("/api/media/") || trimmed.startsWith("data:")) {
    return true;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const host = new URL(trimmed).hostname;
      if (
        host === "firebasestorage.googleapis.com" ||
        host === "storage.googleapis.com" ||
        host.endsWith(".firebasestorage.app")
      ) {
        return false;
      }
      return true;
    } catch {
      return true;
    }
  }
  return false;
}

function resolveDocumentMimeType(file: File): string | null {
  const rawMime = (file.type || "").toLowerCase().trim();
  if (ALLOWED_DOCUMENT_MIME_TYPES.has(rawMime)) {
    return rawMime;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (ext && DOCUMENT_EXTENSION_MIME[ext]) {
    return DOCUMENT_EXTENSION_MIME[ext];
  }
  return null;
}

export const IMAGE_EXTENSION_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  pjpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
  bmp: "image/bmp",
};

function resolveImageMimeType(file: File): string | null {
  const rawMime = (file.type || "").toLowerCase().trim();
  if (ALLOWED_IMAGE_MIME_TYPES.has(rawMime)) {
    return rawMime;
  }
  if (rawMime === "image/pjpeg") return "image/jpeg";
  if (rawMime === "image/x-png") return "image/png";
  if (rawMime.startsWith("image/")) return rawMime;

  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (ext && IMAGE_EXTENSION_MIME[ext]) {
    return IMAGE_EXTENSION_MIME[ext];
  }
  return null;
}

export function validateUploadFile(
  file: File,
  allowVideo = false,
  allowDocument = false
): { kind: "image" | "video" | "document"; mimeType: string } {
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    throw new Error("The selected file is empty or unreadable.");
  }

  const imageMime = resolveImageMimeType(file);
  if (imageMime) {
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      throw new Error(
        `"${file.name}" exceeds the 10 MB image upload limit (${(
          file.size /
          (1024 * 1024)
        ).toFixed(1)} MB).`
      );
    }
    return { kind: "image", mimeType: imageMime };
  }

  const mime = (file.type || "").toLowerCase();

  if (allowVideo && ALLOWED_VIDEO_MIME_TYPES.has(mime)) {
    if (file.size > MAX_VIDEO_FILE_BYTES) {
      throw new Error(
        `"${file.name}" exceeds the 50 MB video upload limit (${(
          file.size /
          (1024 * 1024)
        ).toFixed(1)} MB).`
      );
    }
    return { kind: "video", mimeType: mime };
  }

  if (allowDocument) {
    const docMime = resolveDocumentMimeType(file);
    if (docMime) {
      if (file.size > MAX_TICKET_DOCUMENT_STORAGE_BYTES) {
        throw new Error(
          `"${file.name}" exceeds the 10 MB document upload limit (${(
            file.size /
            (1024 * 1024)
          ).toFixed(1)} MB).`
        );
      }
      return { kind: "document", mimeType: docMime };
    }
  }

  throw new Error(
    allowDocument
      ? `Unsupported file "${file.name}". Allowed formats: JPG, PNG, WebP, AVIF, GIF, SVG, PDF, DOC, DOCX, XLS, XLSX, CSV, or TXT.`
      : allowVideo
      ? `Unsupported file type "${file.type || file.name}". Upload JPG, PNG, WebP, AVIF, GIF, SVG, MP4, or WebM files.`
      : `Unsupported file type "${file.type || file.name}". Please upload a JPG, PNG, WebP, AVIF, GIF, or SVG image.`
  );
}

function generateCollisionResistantId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 12);
}

function buildStoragePath(
  scope: MediaUploadScope,
  fileName: string,
  uid?: string | null
): string {
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const uniqueName = `${Date.now()}_${generateCollisionResistantId()}_${sanitized}`;

  if (scope === "banners") return `banners/${uniqueName}`;
  if (scope === "testimonials") return `testimonials/${uniqueName}`;
  if (scope === "brand-assets") return `brand-assets/${uniqueName}`;
  if (scope === "reels") return `reels/${uniqueName}`;
  if (scope === "tickets") return `tickets/${uniqueName}`;
  if (scope === "avatars") return `users/${uid || "admin"}/${uniqueName}`;
  const safeScope = scope.replace(/[^a-zA-Z0-9._-]/g, "_") || "general";
  return `properties/${safeScope}/${uniqueName}`;
}

/**
 * Optional Firebase Cloud Storage upload (used ONLY when
 * `NEXT_PUBLIC_FIREBASE_USE_STORAGE=true` on a Blaze plan project).
 */
export async function uploadFileToFirebaseStorage(
  file: File,
  scope: MediaUploadScope,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  const validated = validateUploadFile(
    file,
    scope === "reels",
    scope === "tickets"
  );

  const { storage, auth } = getFirebaseServices();
  if (!storage) {
    throw new Error("Firebase Storage is not configured.");
  }

  const storagePath = buildStoragePath(scope, file.name, auth?.currentUser?.uid);
  const storageRef = ref(storage, storagePath);

  const task = uploadBytesResumable(storageRef, file, {
    contentType: validated.mimeType || file.type || "application/octet-stream",
    cacheControl: "public, max-age=31536000, immutable",
  });

  return new Promise<FirebaseUploadResult>((resolve, reject) => {
    task.on(
      "state_changed",
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(
            Math.min(
              99,
              Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
            )
          );
        }
      },
      (err) => {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        if (code === "storage/unauthorized") {
          reject(
            new Error(
              "Upload denied by Firebase Storage security rules. Sign in with an active admin account."
            )
          );
          return;
        }
        reject(err);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          if (onProgress) onProgress(100);
          void adminLogs.append(
            "MEDIA_UPLOADED",
            `${file.name} (${Math.round(file.size / 1024)} KB, Firebase Storage: ${storagePath})`
          );
          resolve({
            url,
            storagePath,
            fileName: file.name,
            mimeType: validated.mimeType || file.type || "application/octet-stream",
            sizeBytes: file.size,
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteFileFromFirebaseStorage(
  storagePath: string
): Promise<void> {
  const { storage } = getFirebaseServices();
  if (!storage || !storagePath) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef).catch((err) => {
    if (err?.code !== "storage/object-not-found") {
      throw err;
    }
  });
}

/**
 * Default Spark Free-Plan media pipeline: compresses uploaded images to WebP/JPEG
 * and stores them in Cloud Firestore `media_library/{id}`, served across all
 * devices via `/api/media/{id}`.
 *
 * When `NEXT_PUBLIC_FIREBASE_USE_STORAGE=true`, uploads directly to Firebase
 * Cloud Storage instead and returns a permanent Firebase Storage download URL.
 */
export async function uploadMediaAsset(
  file: File,
  scope: MediaUploadScope,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  if (USE_FIREBASE_STORAGE && isFirebaseConfigured) {
    return uploadFileToFirebaseStorage(file, scope, onProgress);
  }

  validateUploadFile(file, false);

  if (onProgress) onProgress(15);
  const compressed = await compressImageForFirestore(file, {
    maxDimension:
      scope === "brand-assets" || scope === "banners" ? 1600 : 1400,
    maxBytes: 320 * 1024,
  });

  if (compressed.dataUrl.length > 900_000) {
    throw new Error(
      `"${file.name}" could not be compressed below Firestore's 1 MiB document limit. Please upload a smaller image.`
    );
  }
  if (onProgress) onProgress(65);

  if (!isFirebaseConfigured) {
    if (onProgress) onProgress(100);
    return {
      url: compressed.dataUrl,
      storagePath: `preview/${scope}/${file.name}`,
      fileName: file.name,
      mimeType: compressed.mimeType,
      sizeBytes: compressed.sizeBytes,
    };
  }

  const { db, auth } = getFirebaseServices();
  if (!db) {
    throw new Error("Cloud Firestore is not available.");
  }

  const docRef = await addDoc(collection(db, "media_library"), {
    dataUrl: compressed.dataUrl,
    mimeType: compressed.mimeType,
    fileName: file.name,
    scope,
    sizeBytes: compressed.sizeBytes,
    uploadedBy: auth?.currentUser?.uid || null,
    createdAt: serverTimestamp(),
  });

  void adminLogs.append(
    "MEDIA_UPLOADED",
    `${file.name} (${Math.round(compressed.sizeBytes / 1024)} KB, scope: ${scope})`
  );

  if (onProgress) onProgress(100);
  return {
    url: `/api/media/${docRef.id}`,
    storagePath: `media_library/${docRef.id}`,
    fileName: file.name,
    mimeType: compressed.mimeType,
    sizeBytes: compressed.sizeBytes,
  };
}

function readBinaryAsDataUrl(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        const pct = Math.min(80, Math.max(15, Math.round((evt.loaded / evt.total) * 75)));
        onProgress(pct);
      }
    };
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an optional support ticket attachment (image or common document)
 * using the configured storage backend (Cloud Storage or Spark `media_library`)
 * with progressive progress callbacks.
 */
export async function uploadTicketAttachment(
  file: File,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  const validated = validateUploadFile(file, false, true);
  if (validated.kind === "image") {
    return uploadMediaAsset(file, "tickets", onProgress);
  }

  if (USE_FIREBASE_STORAGE && isFirebaseConfigured) {
    return uploadFileToFirebaseStorage(file, "tickets", onProgress);
  }

  if (file.size > MAX_TICKET_DOCUMENT_SPARK_BYTES) {
    throw new Error(
      `"${file.name}" is ${Math.round(
        file.size / 1024
      )} KB. Document uploads on the current database storage plan support files up to 650 KB.`
    );
  }

  if (onProgress) onProgress(15);
  const rawDataUrl = await readBinaryAsDataUrl(file, onProgress);
  const base64Part = rawDataUrl.includes(",") ? rawDataUrl.split(",")[1] || "" : "";
  const normalizedDataUrl = `data:${validated.mimeType};base64,${base64Part}`;
  if (onProgress) onProgress(85);

  if (!isFirebaseConfigured) {
    if (onProgress) onProgress(100);
    return {
      url: normalizedDataUrl,
      storagePath: `preview/tickets/${file.name}`,
      fileName: file.name,
      mimeType: validated.mimeType,
      sizeBytes: file.size,
    };
  }

  const { db, auth } = getFirebaseServices();
  if (!db) throw new Error("Cloud Firestore is not available.");

  const docRef = await addDoc(collection(db, "media_library"), {
    dataUrl: normalizedDataUrl,
    mimeType: validated.mimeType,
    fileName: file.name,
    scope: "tickets",
    sizeBytes: file.size,
    uploadedBy: auth?.currentUser?.uid || null,
    createdAt: serverTimestamp(),
  });

  void adminLogs.append(
    "TICKET_ATTACHMENT_UPLOADED",
    `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`
  );

  if (onProgress) onProgress(100);
  return {
    url: `/api/media/${docRef.id}`,
    storagePath: `media_library/${docRef.id}`,
    fileName: file.name,
    mimeType: validated.mimeType,
    sizeBytes: file.size,
  };
}

/**
 * Uploads a property video file either to Firebase Cloud Storage (when Blaze
 * Storage is enabled) or as a compact (< 680 KB) video clip in `media_library`.
 */
export async function uploadPropertyVideoAsset(
  file: File,
  scope: MediaUploadScope,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  if (USE_FIREBASE_STORAGE && isFirebaseConfigured) {
    return uploadFileToFirebaseStorage(file, scope, onProgress);
  }

  validateUploadFile(file, true);
  if (!ALLOWED_VIDEO_MIME_TYPES.has((file.type || "").toLowerCase())) {
    return uploadMediaAsset(file, scope, onProgress);
  }

  if (file.size > 680 * 1024) {
    throw new Error(
      `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(
        1
      )} MB. On the free Spark database plan, direct video uploads support clips up to 680 KB — please paste a YouTube, Instagram, or hosted MP4 URL instead.`
    );
  }

  if (onProgress) onProgress(30);
  const dataUrl = await readBinaryAsDataUrl(file);
  if (onProgress) onProgress(70);

  if (!isFirebaseConfigured) {
    if (onProgress) onProgress(100);
    return {
      url: dataUrl,
      storagePath: `preview/${scope}/${file.name}`,
      fileName: file.name,
      mimeType: file.type || "video/mp4",
      sizeBytes: file.size,
    };
  }

  const { db, auth } = getFirebaseServices();
  if (!db) throw new Error("Cloud Firestore is not available.");

  const docRef = await addDoc(collection(db, "media_library"), {
    dataUrl,
    mimeType: file.type || "video/mp4",
    fileName: file.name,
    scope,
    sizeBytes: file.size,
    uploadedBy: auth?.currentUser?.uid || null,
    createdAt: serverTimestamp(),
  });

  void adminLogs.append(
    "VIDEO_UPLOADED",
    `${file.name} (${Math.round(file.size / 1024)} KB, scope: ${scope})`
  );

  if (onProgress) onProgress(100);
  return {
    url: `/api/media/${docRef.id}`,
    storagePath: `media_library/${docRef.id}`,
    fileName: file.name,
    mimeType: file.type || "video/mp4",
    sizeBytes: file.size,
  };
}

/**
 * Safely deletes managed media URLs (either `/api/media/{id}` in Firestore
 * `media_library` or Firebase Storage download URLs) ONLY after verifying that
 * no remaining Firestore record still references them.
 *
 * Always call this ONLY AFTER the Firestore update/delete has already succeeded.
 */
export async function cleanupUnusedMediaUrls(
  candidateUrls: Array<string | null | undefined>
): Promise<number> {
  if (!isFirebaseConfigured) return 0;

  const uniqueCandidates = Array.from(
    new Set(
      candidateUrls
        .map((u) => (u ?? "").trim())
        .filter(
          (u) =>
            Boolean(extractMediaLibraryId(u)) ||
            Boolean(extractFirebaseStoragePath(u))
        )
    )
  );
  if (uniqueCandidates.length === 0) return 0;

  const { db } = getFirebaseServices();
  if (!db) return 0;

  // Gather every currently referenced media URL across collections so we never
  // delete a shared asset still referenced by another property, blog, banner, or profile.
  const referenced = new Set<string>();
  const addRefUrl = (val: unknown) => {
    if (typeof val !== "string") return;
    const trimmed = val.trim();
    if (!trimmed) return;
    referenced.add(trimmed);
    const mediaId = extractMediaLibraryId(trimmed);
    if (mediaId) referenced.add(`/api/media/${mediaId}`);
  };

  const [
    propsSnap,
    reelsSnap,
    testimonialsSnap,
    blogsSnap,
    settingsSnap,
    blogsStoreSnap,
    usersSnap,
    ticketsSnap,
    siteVisitsSnap,
  ] = await Promise.all([
    getDocs(collection(db, "properties")).catch(() => null),
    getDocs(collection(db, "reels")).catch(() => null),
    getDocs(collection(db, "testimonials")).catch(() => null),
    getDocs(collection(db, "blogs")).catch(() => null),
    getDoc(doc(db, "system_settings", "global")).catch(() => null),
    getDoc(doc(db, "system_settings", "blogs_store")).catch(() => null),
    getDocs(collection(db, "users")).catch(() => null),
    getDocs(collection(db, "tickets")).catch(() => null),
    getDocs(collection(db, "site_visits")).catch(() => null),
  ]);

  // If we couldn't inspect properties safely, skip cleanup rather than risk deleting live media.
  if (!propsSnap) return 0;

  propsSnap.docs.forEach((d) => {
    const data = d.data();
    addRefUrl(data.cover_image_url);
    if (Array.isArray(data.images)) {
      data.images.forEach((img: { image_url?: string }) => addRefUrl(img?.image_url));
    }
    if (Array.isArray(data.media)) {
      data.media.forEach((m: { url?: string }) => addRefUrl(m?.url));
    }
    if (Array.isArray(data.videos)) {
      data.videos.forEach((v: { url?: string }) => addRefUrl(v?.url));
    }
  });

  reelsSnap?.docs.forEach((d) => {
    const data = d.data();
    addRefUrl(data.thumbnail_url);
    addRefUrl(data.video_url);
  });

  testimonialsSnap?.docs.forEach((d) => {
    const data = d.data();
    addRefUrl(data.avatar_url);
  });

  blogsSnap?.docs.forEach((d) => {
    const data = d.data();
    if (Array.isArray(data.images)) {
      data.images.forEach((u: unknown) => addRefUrl(u));
    }
  });

  if (blogsStoreSnap?.exists()) {
    const storeData = blogsStoreSnap.data();
    const rawPosts = Array.isArray(storeData.items)
      ? storeData.items
      : storeData.posts;
    if (Array.isArray(rawPosts)) {
      rawPosts.forEach((post: { images?: unknown[] }) => {
        if (Array.isArray(post?.images)) {
          post.images.forEach((u) => addRefUrl(u));
        }
      });
    }
  }

  if (settingsSnap?.exists()) {
    const data = settingsSnap.data();
    addRefUrl(data.logo_url);
    if (Array.isArray(data.hero_images)) {
      data.hero_images.forEach((u: unknown) => addRefUrl(u));
    }
    if (Array.isArray(data.hero_banners)) {
      data.hero_banners.forEach((b: { image_url?: string }) =>
        addRefUrl(b?.image_url)
      );
    }
  }

  usersSnap?.docs.forEach((d) => {
    const data = d.data();
    addRefUrl(data.photoURL);
  });

  [...(ticketsSnap?.docs ?? []), ...(siteVisitsSnap?.docs ?? [])].forEach((d) => {
    const data = d.data();
    if (Array.isArray(data.attachments)) {
      data.attachments.forEach((att: { url?: string }) => addRefUrl(att?.url));
    }
  });

  let deletedCount = 0;
  for (const url of uniqueCandidates) {
    const mediaId = extractMediaLibraryId(url);
    const baseRef = mediaId ? `/api/media/${mediaId}` : url;
    if (referenced.has(url) || referenced.has(baseRef)) continue;

    if (mediaId) {
      try {
        await deleteDoc(doc(db, "media_library", mediaId));
        deletedCount++;
      } catch {
        // Non-blocking cleanup
      }
      continue;
    }

    const storagePath = extractFirebaseStoragePath(url);
    if (storagePath) {
      try {
        await deleteFileFromFirebaseStorage(storagePath);
        deletedCount++;
      } catch {
        // Non-blocking cleanup
      }
    }
  }

  return deletedCount;
}
