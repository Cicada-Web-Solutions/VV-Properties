import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { getFirebaseServices, isFirebaseConfigured } from "./config";

export interface FirebaseUploadResult {
  url: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

/**
 * Uploads media files to Firebase Storage under `properties/<scope>/...`,
 * matching `admin-portal/backend/storage.rules`.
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
 * Uploads a media asset to Firebase Storage when configured, or converts
 * smaller images to Data URLs in local Preview Mode so admin changes appear immediately.
 */
export async function uploadMediaAsset(
  file: File,
  scope: "brand-assets" | "reels" | string,
  onProgress?: (percent: number) => void
): Promise<FirebaseUploadResult> {
  if (isFirebaseConfigured) {
    return uploadFileToFirebaseStorage(file, scope, onProgress);
  }

  if (!file.type.startsWith("image/") || file.size > 2.5 * 1024 * 1024) {
    throw new Error(
      "Large files or videos require Firebase Storage (.env.local). For Preview Mode, upload images under 2.5 MB or paste a URL."
    );
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });

  if (onProgress) onProgress(100);
  return {
    url: dataUrl,
    storagePath: `preview/${scope}/${file.name}`,
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  };
}
