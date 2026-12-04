import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { getFirebaseServices } from './config';

export interface UploadResult {
  url: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export async function uploadFileToStorage(
  file: File,
  storagePath: string,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const { storage } = getFirebaseServices();
  if (!storage) {
    throw new Error('Firebase Storage is not configured.');
  }

  const storageRef = ref(storage, storagePath);
  const uploadTask = uploadBytesResumable(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });

  return new Promise<UploadResult>((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({
            url,
            storagePath,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteFileFromStorage(storagePath: string): Promise<void> {
  const { storage } = getFirebaseServices();
  if (!storage || !storagePath) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef).catch((err) => {
    // Ignore not-found errors during cleanup
    if (err?.code !== 'storage/object-not-found') {
      throw err;
    }
  });
}
