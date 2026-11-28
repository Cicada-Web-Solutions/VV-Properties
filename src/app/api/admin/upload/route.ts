import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guard";

const ALLOWED_BUCKETS = new Set([
  "property-images",
  "reels-media",
  "brand-assets",
]);

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const bucket = String(formData.get("bucket") || "property-images");

    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json({ error: "Invalid bucket." }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadError } = await admin.supabase.storage
      .from(bucket)
      .upload(safeName, bytes, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const {
      data: { publicUrl },
    } = admin.supabase.storage.from(bucket).getPublicUrl(safeName);

    return NextResponse.json({ url: publicUrl, path: safeName });
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
