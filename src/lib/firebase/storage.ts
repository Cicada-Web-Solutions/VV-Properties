import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import { adminLogs } from "./logs";
import { compressImageForFirestore } from "./mediaCompression";

export interface FirebaseUploadResult {
  url: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

const USE_FIREBASE_STORAGE =
  process.env.NEXT_PUBLIC_FIREBASE_USE_STORAGE === "true";

/**
 * Optional Firebase Cloud Storage upload (used only when Blaze Storage is enabled).
 */
export async function uploadFileToFirebaseStorage(
  file: File,
  scope: "brand-assets" | "reels" | string,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  const { storage } = getFirebaseServices();
  if (!storage) {
    throw new Error("Firebase Storage is not configured.");
  }

  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const storagePath = `properties/${scope}/${safeName}`;
  const storageRef = ref(storage, storagePath);

  const task = uploadBytesResumable(storageRef, file, {
    contentType: file.type || "application/octet-stream",
  });

  return new Promise<FirebaseUploadResult>((resolve, reject) => {
    task.on(
      "state_changed",
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            url,
            storagePath,
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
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
 * Uploads compressed images directly into Cloud Firestore `media_library/{id}`
 * so the website works 100% on the Firebase Spark (free) plan without needing
 * a paid Storage bucket. Falls back to Firebase Storage if NEXT_PUBLIC_FIREBASE_USE_STORAGE=true.
 */
export async function uploadMediaAsset(
  file: File,
  scope: "brand-assets" | "reels" | string,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  if (USE_FIREBASE_STORAGE && isFirebaseConfigured) {
    return uploadFileToFirebaseStorage(file, scope, onProgress);
  }

  if (!file.type.startsWith("image/")) {
    throw new Error(
      "Direct uploads on the free Firebase plan support image files only. Paste an MP4/Instagram URL for videos."
    );
  }

  if (onProgress) onProgress(25);
  const compressed = await compressImageForFirestore(file, {
    maxDimension: scope === "brand-assets" ? 1600 : 1400,
    maxBytes: 320 * 1024,
  });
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
