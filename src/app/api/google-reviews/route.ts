import { NextResponse, type NextRequest } from "next/server";
import { getGoogleReviews } from "@/lib/data/google-reviews";
import { getSiteSettings } from "@/lib/data/queries";

export async function GET(request: NextRequest) {
  const settings = await getSiteSettings();
  const placeId =
    request.nextUrl.searchParams.get("placeId")?.trim() ||
    settings.google_place_id;
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const payload = await getGoogleReviews(placeId, fresh);
  return NextResponse.json({
    ...payload,
    fetchedAt: new Date().toISOString(),
  });
}
