import { NextResponse } from "next/server";
import { enquirySchema } from "@/lib/validations/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = enquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid enquiry submission.",
        },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        persisted: false,
        message: "Preview mode: Supabase is not configured yet.",
      });
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ ok: true, persisted: false });
    }

    const data = parsed.data;
    const { error } = await supabase.from("enquiries").insert({
      name: data.name,
      phone: data.phone,
      email: data.email || null,
      property_id: data.property_id || null,
      property_title: data.property_title || null,
      interested_property_type: data.interested_property_type || null,
      preferred_location: data.preferred_location || null,
      budget_range: data.budget_range || null,
      message: data.message || "",
      source_page: data.source_page || "/",
      status: "New",
    });

    if (error) {
      return NextResponse.json(
        { error: "Unable to save enquiry. Please verify database schema." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, persisted: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Malformed request payload." },
      { status: 400 }
    );
  }
}
