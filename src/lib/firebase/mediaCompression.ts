/**
 * Compresses an uploaded image in the browser to WebP (or JPEG fallback)
 * keeping every file comfortably below Firestore's 1 MiB document size limit
 * so images can be stored on the Firebase Spark (free) plan without Blaze.
 */
export async function compressImageForFirestore(
  file: File,
  options: { maxDimension?: number; maxBytes?: number } = {}
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  const maxDimension = options.maxDimension ?? 1600;
  const maxBytes = options.maxBytes ?? 320 * 1024;

  // Allow tiny SVG/PNG icons straight through if already small
  if (file.type === "image/svg+xml" && file.size <= 120 * 1024) {
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, mimeType: file.type, sizeBytes: file.size };
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(bitmapUrl);
    const scale = Math.min(
      1,
      maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to initialize browser image canvas.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    // Try WebP first; fallback to JPEG if browser returns PNG for WebP
    const formats: Array<"image/webp" | "image/jpeg"> = [
      "image/webp",
      "image/jpeg",
    ];
    for (const mime of formats) {
      for (const quality of [0.84, 0.72, 0.6, 0.48]) {
        const dataUrl = canvas.toDataURL(mime, quality);
        if (!dataUrl.startsWith(`data:${mime}`)) continue;
        const approxBytes = Math.ceil((dataUrl.length * 3) / 4);
        if (approxBytes <= maxBytes || quality === 0.48) {
          return { dataUrl, mimeType: mime, sizeBytes: approxBytes };
        }
      }
    }

    const fallbackUrl = canvas.toDataURL("image/jpeg", 0.6);
    return {
      dataUrl: fallbackUrl,
      mimeType: "image/jpeg",
      sizeBytes: Math.ceil((fallbackUrl.length * 3) / 4),
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Invalid or unsupported image file."));
    img.src = src;
  });
}
