import { NextResponse } from "next/server";
import { getGoogleReviews } from "@/lib/data/google-reviews";
import { getSiteSettings } from "@/lib/data/queries";

export async function GET() {
  const settings = await getSiteSettings();
  const payload = await getGoogleReviews(settings.google_place_id);
  return NextResponse.json(payload);
}
