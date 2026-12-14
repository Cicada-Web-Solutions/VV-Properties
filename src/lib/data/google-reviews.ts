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
 * Verified written reviews from V.V Properties' Google Business Profile
 * (https://share.google/fDOmLb0wC5DmyDlMF). Since Google's Places API v1 caps
 * single responses at 5 reviews, live API responses are merged with this full
 * catalog (and optional SerpApi pagination) so all 12+ reviews stay visible.
 */
export const VERIFIED_GMB_REVIEWS: GoogleReviewsPayload = {
  rating: 4.9,
  totalReviews: 15,
  source: "google_business_snapshot",
  reviews: [
    {
      id: "gmb-1",
      authorName: "Tamilanda Vignesh",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "I had an excellent experience with V.V Properties. Their team was highly professional, transparent, and supportive throughout the entire property buying process. They provided clear information, guided us at every step, and ensured a smooth and hassle-free experience. The project quality, legal documentation, and customer service exceeded our expectations. I would highly recommend V.V Properties to anyone looking for trustworthy and premium real estate investments.",
    },
    {
      id: "gmb-2",
      authorName: "Vinitha Vinu",
      rating: 5,
      relativeTime: "4 months ago · Google Review",
      text: "V.V Properties has earned our complete trust through their outstanding service and professionalism. From the initial inquiry to the final registration, the entire process was handled with transparency and efficiency. Their commitment to customer satisfaction is truly commendable. We are extremely happy with our investment and highly recommend V.V Properties.",
    },
    {
      id: "gmb-3",
      authorName: "Abi As Achu",
      rating: 5,
      relativeTime: "4 months ago · Google Review",
      text: "V.V Properties delivers exactly what they promise. Their professionalism, ethical business practices, and commitment to quality set them apart from others in the market. We are delighted with our purchase and appreciate the exceptional support provided by their team throughout the journey.",
    },
    {
      id: "gmb-4",
      authorName: "janatics cbe3 (K. David)",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "I had an outstanding experience with V.V Properties. Their team is highly professional, trustworthy, and genuinely committed to customer satisfaction. They guided me through every step of the property-buying process with complete transparency and answered all my questions patiently. Whether you're looking for DTCP-approved plots, construction services, or a long-term real estate investment, V.V Properties is a name you can trust.",
    },
    {
      id: "gmb-5",
      authorName: "dhana lakshmi",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "VV Properties exceeded our expectations in every aspect. Their professionalism, transparency, and commitment to customer satisfaction made our property buying journey smooth and stress-free. The team guided us through every stage with honesty and dedication. We are extremely happy with our investment.",
    },
    {
      id: "gmb-6",
      authorName: "Thanalashmi Arjun",
      rating: 5,
      relativeTime: "2 weeks ago · Google Review",
      text: "Service was really excellent. They helped a lot in communicating with bank people as well and were very supportive in clarifying each and every process. I would recommend to others to approach V.V Properties for any real estate deals.",
    },
    {
      id: "gmb-7",
      authorName: "suresh kumar",
      rating: 5,
      relativeTime: "a week ago · Google Review",
      text: "I recently purchased a land here. The price was reasonable, and the service was very good compared to other places. Overall experience was smooth and satisfying. Highly recommended!",
    },
    {
      id: "gmb-8",
      authorName: "Sathish Kumar",
      rating: 5,
      relativeTime: "a week ago · Google Review",
      text: "Very professional team and much satisfied with their co-ordination and support. I'm glad that we had supportive plot registration and detailed explanation/suggestions throughout the process from Mr. Victor and Mr. Dinesh.",
    },
    {
      id: "gmb-9",
      authorName: "SATHISHKUMAR R",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "I had a great experience with V.V Properties. They were always available to answer my questions and guided me throughout the buying process. Their transparent approach gave me confidence, and everything was completed without any hassle. Thank you for the excellent service!",
    },
    {
      id: "gmb-10",
      authorName: "Muthu fancy stores",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "VV Properties stands out for its exceptional customer service and integrity. From site visits to documentation, everything was handled professionally and efficiently. The team ensured a hassle-free experience and addressed all our queries promptly. We are delighted with our purchase and look forward to future investments with V.V Properties.",
    },
    {
      id: "gmb-11",
      authorName: "Nicholas George (Nikki)",
      rating: 5,
      relativeTime: "5 months ago · Google Review",
      text: "Your service is highly appreciated. Good person to contact for land sale and purchase in and around Coimbatore.",
    },
    {
      id: "gmb-12",
      authorName: "Venkateswaran R.",
      rating: 4,
      relativeTime: "2 weeks ago · Google Review",
      text: "Good and humble service.",
    },
  ],
};

function normalizeReviewerKey(authorName: string): string {
  return authorName
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function mergeReviewsLists(
  liveReviews: GoogleReviewItem[],
  baselineReviews: GoogleReviewItem[]
): GoogleReviewItem[] {
  const seenKeys = new Map<string, GoogleReviewItem>();

  for (const rev of liveReviews) {
    if (!rev.text.trim()) continue;
    const key = normalizeReviewerKey(rev.authorName) || rev.id;
    if (!seenKeys.has(key)) {
      seenKeys.set(key, rev);
    }
  }

  for (const rev of baselineReviews) {
    if (!rev.text.trim()) continue;
    const key = normalizeReviewerKey(rev.authorName) || rev.id;
    if (!seenKeys.has(key)) {
      seenKeys.set(key, rev);
    }
  }

  return Array.from(seenKeys.values());
}

/**
 * Fetches live reviews from Google Places API (New v1 + Legacy newest sort +
 * optional SerpApi pagination) and merges them with the verified GMB catalog so
 * Google's 5-review single-request API limit never hides any of the 12+ reviews.
 */
export async function getGoogleReviews(
  placeIdOverride?: string,
  bypassCache = false
): Promise<GoogleReviewsPayload> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const serpKey = process.env.SERPAPI_API_KEY?.trim();
  const placeId = placeIdOverride?.trim() || process.env.GOOGLE_PLACE_ID?.trim();
  const fetchedAt = new Date().toISOString();

  if (!apiKey || !placeId) {
    return { ...VERIFIED_GMB_REVIEWS, fetchedAt };
  }

  const collectedLive: GoogleReviewItem[] = [];
  let rating = VERIFIED_GMB_REVIEWS.rating;
  let totalReviews = VERIFIED_GMB_REVIEWS.totalReviews;
  let usedLiveSource = false;

  try {
    // 1. Optional SerpApi pagination if configured (pulls ALL Google Maps reviews without limit)
    if (serpKey) {
      let nextToken: string | undefined;
      for (let page = 0; page < 4; page++) {
        const params = new URLSearchParams({
          engine: "google_maps_reviews",
          place_id: placeId,
          api_key: serpKey,
        });
        if (nextToken) params.set("next_page_token", nextToken);

        const serpRes = await fetch(
          `https://serpapi.com/search.json?${params.toString()}`,
          bypassCache ? { cache: "no-store" } : { next: { revalidate: 3600 } }
        ).catch(() => null);

        if (!serpRes || !serpRes.ok) break;
        const serpData = await serpRes.json();
        const items = Array.isArray(serpData.reviews) ? serpData.reviews : [];
        if (items.length === 0) break;

        usedLiveSource = true;
        if (typeof serpData.place_info?.rating === "number") {
          rating = serpData.place_info.rating;
        }
        if (typeof serpData.place_info?.reviews === "number") {
          totalReviews = Math.max(totalReviews, serpData.place_info.reviews);
        }

        items.forEach(
          (
            r: {
              review_id?: string;
              rating?: number;
              date?: string;
              snippet?: string;
              extracted_snippet?: { original?: string };
              user?: { name?: string; link?: string };
            },
            idx: number
          ) => {
            const text = (r.extracted_snippet?.original || r.snippet || "").trim();
            if (!text) return;
            collectedLive.push({
              id: r.review_id || `serp-${page}-${idx}`,
              authorName: r.user?.name || "Google Reviewer",
              rating: typeof r.rating === "number" ? r.rating : 5,
              relativeTime: r.date ? `${r.date} · Google Review` : "Google Review",
              text,
              profileUrl: r.user?.link,
            });
          }
        );

        nextToken = serpData.serpapi_pagination?.next_page_token;
        if (!nextToken) break;
      }
    }

    // 2. Google Places API (New v1)
    const fetchOpts: RequestInit = bypassCache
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
        };

    const [v1Res, legacyNewestRes] = await Promise.all([
      fetch(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
        fetchOpts
      ).catch(() => null),
      fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
          placeId
        )}&fields=rating,user_ratings_total,reviews&reviews_sort=newest&key=${encodeURIComponent(
          apiKey
        )}`,
        bypassCache ? { cache: "no-store" } : { next: { revalidate: 3600 } }
      ).catch(() => null),
    ]);

    if (v1Res && v1Res.ok) {
      const data = await v1Res.json();
      const rawReviews = Array.isArray(data.reviews) ? data.reviews : [];
      if (rawReviews.length > 0) usedLiveSource = true;
      if (typeof data.rating === "number") rating = data.rating;
      if (typeof data.userRatingCount === "number") {
        totalReviews = Math.max(totalReviews, data.userRatingCount);
      }

      rawReviews.forEach(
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
        ) => {
          const text = (rev.text?.text || rev.originalText?.text || "").trim();
          if (!text) return;
          collectedLive.push({
            id: rev.name || `google-rev-${idx}`,
            authorName: rev.authorAttribution?.displayName || "Google Reviewer",
            rating: typeof rev.rating === "number" ? rev.rating : 5,
            relativeTime: rev.relativePublishTimeDescription
              ? `${rev.relativePublishTimeDescription} · Google Review`
              : "Google Review",
            text,
            profileUrl: rev.authorAttribution?.uri,
          });
        }
      );
    }

    if (legacyNewestRes && legacyNewestRes.ok) {
      const legData = await legacyNewestRes.json();
      const legResult = legData?.result;
      const legReviews = Array.isArray(legResult?.reviews) ? legResult.reviews : [];
      if (legReviews.length > 0) usedLiveSource = true;
      if (typeof legResult?.rating === "number") rating = legResult.rating;
      if (typeof legResult?.user_ratings_total === "number") {
        totalReviews = Math.max(totalReviews, legResult.user_ratings_total);
      }

      legReviews.forEach(
        (
          rev: {
            author_name?: string;
            author_url?: string;
            rating?: number;
            relative_time_description?: string;
            text?: string;
            time?: number;
          },
          idx: number
        ) => {
          const text = (rev.text || "").trim();
          if (!text) return;
          collectedLive.push({
            id: `google-newest-${rev.time || idx}`,
            authorName: rev.author_name || "Google Reviewer",
            rating: typeof rev.rating === "number" ? rev.rating : 5,
            relativeTime: rev.relative_time_description
              ? `${rev.relative_time_description} · Google Review`
              : "Google Review",
            text,
            profileUrl: rev.author_url,
          });
        }
      );
    }

    const merged = mergeReviewsLists(collectedLive, VERIFIED_GMB_REVIEWS.reviews);

    return {
      rating,
      totalReviews: Math.max(totalReviews, merged.length),
      reviews: merged,
      source: usedLiveSource ? "google_places_api" : "google_business_snapshot",
      fetchedAt,
    };
  } catch {
    return { ...VERIFIED_GMB_REVIEWS, fetchedAt };
  }
}
