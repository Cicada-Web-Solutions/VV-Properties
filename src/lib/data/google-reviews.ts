export interface GoogleReviewItem {
  id: string;
  authorName: string;
  rating: number;
  relativeTime: string;
  text: string;
  profileUrl?: string;
}

export interface GoogleReviewsPayload {
  rating: number;
  totalReviews: number;
  reviews: GoogleReviewItem[];
  source: "google_places_api" | "google_business_snapshot";
  fetchedAt?: string;
}

/**
 * Publicly visible reviews from V.V Properties' Google Business Profile
 * (https://share.google/fDOmLb0wC5DmyDlMF). Used automatically when
 * GOOGLE_PLACES_API_KEY + GOOGLE_PLACE_ID are not yet configured.
 */
export const VERIFIED_GMB_REVIEWS: GoogleReviewsPayload = {
  rating: 4.9,
  totalReviews: 12,
  source: "google_business_snapshot",
  reviews: [
    {
      id: "gmb-1",
      authorName: "Tamilanda Vignesh",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "I had an excellent experience with V.V Properties. Their team was highly professional, transparent, and supportive throughout the entire property buying process. They provided clear information, guided us at every step, and ensured a smooth and hassle-free experience. The project quality, legal documentation, and customer service exceeded our expectations.",
    },
    {
      id: "gmb-2",
      authorName: "Vinitha Vinu",
      rating: 5,
      relativeTime: "3 months ago · Google Review",
      text: "V.V Properties has earned our complete trust through their outstanding service and professionalism. From the initial inquiry to the final registration, the entire process was handled with transparency and efficiency. Their commitment to customer satisfaction is truly commendable.",
    },
    {
      id: "gmb-3",
      authorName: "Abi As Achu",
      rating: 5,
      relativeTime: "3 months ago · Google Review",
      text: "V.V Properties delivers exactly what they promise. Their professionalism, ethical business practices, and commitment to quality set them apart from others in the market. We are delighted with our purchase and appreciate the exceptional support provided by their team throughout the journey.",
    },
    {
      id: "gmb-4",
      authorName: "janatics cbe3 (K. David)",
      rating: 5,
      relativeTime: "4 months ago · Google Review",
      text: "I had an outstanding experience with V.V Properties. Their team is highly professional, trustworthy, and genuinely committed to customer satisfaction. They guided me through every step of the property-buying process with complete transparency and answered all my questions patiently.",
    },
    {
      id: "gmb-5",
      authorName: "dhana lakshmi",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "VV Properties exceeded our expectations in every aspect. Their professionalism, transparency, and commitment to customer satisfaction made our property buying journey smooth and stress-free. The team guided us through every stage with honesty and dedication.",
    },
  ],
};

/**
 * Fetches live reviews from Google Places API (New v1) if GOOGLE_PLACES_API_KEY
 * and a Place ID are configured; falls back gracefully to verified GMB reviews.
 */
export async function getGoogleReviews(
  placeIdOverride?: string,
  bypassCache = false
): Promise<GoogleReviewsPayload> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = placeIdOverride?.trim() || process.env.GOOGLE_PLACE_ID?.trim();
  const fetchedAt = new Date().toISOString();

  if (!apiKey || !placeId) {
    return { ...VERIFIED_GMB_REVIEWS, fetchedAt };
  }

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      bypassCache
        ? {
            headers: {
              "X-Goog-Api-Key": apiKey,
              "X-Goog-FieldMask": "rating,userRatingCount,reviews",
            },
            cache: "no-store",
          }
        : {
            headers: {
              "X-Goog-Api-Key": apiKey,
              "X-Goog-FieldMask": "rating,userRatingCount,reviews",
            },
            next: { revalidate: 3600 },
          }
    );

    if (!res.ok) {
      return { ...VERIFIED_GMB_REVIEWS, fetchedAt };
    }

    const data = await res.json();
    const rawReviews = Array.isArray(data.reviews) ? data.reviews : [];

    if (rawReviews.length === 0) {
      return { ...VERIFIED_GMB_REVIEWS, fetchedAt };
    }

    const mapped: GoogleReviewItem[] = rawReviews.map(
      (
        rev: {
          name?: string;
          rating?: number;
          relativePublishTimeDescription?: string;
          text?: { text?: string };
          originalText?: { text?: string };
          authorAttribution?: { displayName?: string; uri?: string };
        },
        idx: number
      ) => ({
        id: rev.name || `google-rev-${idx}`,
        authorName: rev.authorAttribution?.displayName || "Google Reviewer",
        rating: typeof rev.rating === "number" ? rev.rating : 5,
        relativeTime: rev.relativePublishTimeDescription
          ? `${rev.relativePublishTimeDescription} · Google Review`
          : "Google Review",
        text: rev.text?.text || rev.originalText?.text || "",
        profileUrl: rev.authorAttribution?.uri,
      })
    );

    return {
      rating: typeof data.rating === "number" ? data.rating : 4.9,
      totalReviews:
        typeof data.userRatingCount === "number"
          ? data.userRatingCount
          : mapped.length,
      reviews: mapped.filter((r) => r.text.trim().length > 0),
      source: "google_places_api",
      fetchedAt,
    };
  } catch {
    return { ...VERIFIED_GMB_REVIEWS, fetchedAt };
  }
}
