import { NextResponse } from "next/server";
import { enquirySchema } from "@/lib/validations/schemas";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { firebaseRepo } from "@/lib/firebase/repository";
import { dispatchEnquiryNotifications } from "@/lib/notifications/enquiryAlert";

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

    if (!isFirebaseConfigured) {
      return NextResponse.json({
        ok: true,
        persisted: false,
        message: "Preview mode: Firebase keys are not configured yet.",
      });
    }

    const data = parsed.data;
    const result = await firebaseRepo.createEnquiry({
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
    });

    const notifications = await dispatchEnquiryNotifications({
      enquiryId: result.id,
      name: data.name,
      phone: data.phone,
      email: data.email || null,
      property_title: data.property_title || null,
      preferred_location: data.preferred_location || null,
      budget_range: data.budget_range || null,
      message: data.message || "",
      source_page: data.source_page || "/",
    }).catch(() => ({ emailed: false, mobilePush: false }));

    return NextResponse.json(
      { ok: true, id: result.id, persisted: result.persisted, notifications },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process enquiry submission." },
      { status: 400 }
    );
  }
}
