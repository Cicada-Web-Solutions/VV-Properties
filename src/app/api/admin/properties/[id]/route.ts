import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { propertySchema } from "@/lib/validations/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { galleryImages, ...rest } = body;
    const parsed = propertySchema.safeParse(rest);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid property data." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin.supabase
      .from("properties")
      .update(parsed.data)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (Array.isArray(galleryImages)) {
      await admin.supabase
        .from("property_images")
        .delete()
        .eq("property_id", id);

      if (galleryImages.length > 0) {
        const imageRows = galleryImages.map(
          (img: { image_url: string; alt_text?: string; is_cover?: boolean }, idx: number) => ({
            property_id: id,
            image_url: img.image_url,
            alt_text: img.alt_text || updated.title,
            is_cover: Boolean(img.is_cover),
            display_order: idx,
          })
        );
        await admin.supabase.from("property_images").insert(imageRows);
      }
    }

    return NextResponse.json({ property: updated });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { error } = await admin.supabase
    .from("properties")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
