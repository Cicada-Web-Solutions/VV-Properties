import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase/config";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !isFirebaseConfigured) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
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
    const dataUrl = String(data.dataUrl || "");
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json({ error: "Invalid media payload" }, { status: 422 });
    }

    const mimeType = match[1] || String(data.mimeType || "image/webp");
    const buffer = Buffer.from(match[2], "base64");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load media" }, { status: 500 });
  }
}
