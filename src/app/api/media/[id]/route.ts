import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import {
  getFirebaseServices,
  isFirebaseConfigured,
} from "@/lib/firebase/config";

const VALID_MEDIA_ID = /^[A-Za-z0-9_-]{1,128}$/;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !VALID_MEDIA_ID.test(id)) {
    return NextResponse.json({ error: "Invalid media ID" }, { status: 400 });
  }
  if (!isFirebaseConfigured) {
    return NextResponse.json({ error: "Media service unavailable" }, { status: 503 });
  }

  try {
    const { db } = getFirebaseServices();
    if (!db) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }

    const snap = await getDoc(doc(db, "media_library", id));
    if (!snap.exists()) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    const data = snap.data();
    const versionTag =
      data.version ||
      (data.updatedAt &&
      typeof data.updatedAt === "object" &&
      "seconds" in data.updatedAt
        ? (data.updatedAt as { seconds: number }).seconds
        : null) ||
      data.sizeBytes ||
      "1";
    const etag = `"vv-media-${id}-${versionTag}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": "public, max-age=60, stale-while-revalidate=3600",
        },
      });
    }

    const dataUrl = String(data.dataUrl || "");
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: "Invalid media payload" }, { status: 422 });
    }

    const mimeType = match[1] || String(data.mimeType || "image/webp");
    if (!mimeType.startsWith("image/") && !mimeType.startsWith("video/")) {
      return NextResponse.json({ error: "Unsupported media type" }, { status: 415 });
    }

    const buffer = Buffer.from(match[2], "base64");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(buffer.byteLength),
        ETag: etag,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    console.error("[api/media] Failed to load media document:", id, err);
    return NextResponse.json({ error: "Unable to load media" }, { status: 500 });
  }
}
