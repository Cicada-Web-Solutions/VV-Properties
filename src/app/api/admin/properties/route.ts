import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { propertySchema } from "@/lib/validations/schemas";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("properties")
    .select("*, property_images(*)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    properties: (data ?? []).map((row) => ({
      ...row,
      images: Array.isArray(row.property_images)
        ? [...row.property_images].sort((a, b) => a.display_order - b.display_order)
        : [],
    })),
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { galleryImages = [], ...rest } = body;
    const parsed = propertySchema.safeParse(rest);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid property data." },
        { status: 400 }
      );
    }

    const { data: created, error } = await admin.supabase
      .from("properties")
      .insert(parsed.data)
      .select()
      .single();

    if (error || !created) {
      return NextResponse.json(
        { error: error?.message || "Failed to create property." },
        { status: 500 }
      );
    }

    if (Array.isArray(galleryImages) && galleryImages.length > 0) {
      const imageRows = galleryImages.map(
        (img: { image_url: string; alt_text?: string; is_cover?: boolean }, idx: number) => ({
          property_id: created.id,
          image_url: img.image_url,
          alt_text: img.alt_text || created.title,
          is_cover: Boolean(img.is_cover),
          display_order: idx,
        })
      );
      await admin.supabase.from("property_images").insert(imageRows);
    }

    return NextResponse.json({ property: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}
