import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import { adminLogs } from "./logs";
import { previewStore } from "./previewStore";
import { assertNoBlobUrl, cleanupUnusedMediaUrls } from "./storage";
import {
  DEFAULT_SITE_COPY,
  DEFAULT_SITE_SETTINGS,
  DEMO_BLOGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "@/lib/data/demo-data";
import { slugify } from "@/lib/utils/format";
import {
  ENQUIRY_NOTIFICATION_EMAILS,
  normalizeAvailabilityStatus,
  type AvailabilityStatus,
  BlogPost,
  Enquiry,
  EnquiryStatus,
  HeroBannerItem,
  Property,
  PropertyImage,
  PropertyType,
  PropertyVideo,
  Reel,
  ReelCategory,
  ReelSourceType,
  SiteCopy,
  SiteSettings,
  SupportTicket,
  Testimonial,
  TicketAttachment,
  TicketPriority,
  TicketStatus,
} from "@/types/database";

const PROPERTIES_COL = "properties";
const REELS_COL = "reels";
const BLOGS_COL = "blogs";
const TICKETS_COL = "tickets";
const TICKETS_FALLBACK_COL = "site_visits";
const TICKET_FALLBACK_KIND = "support_ticket";
const ENQUIRIES_COL = "enquiries";
const TESTIMONIALS_COL = "testimonials";
const SETTINGS_COL = "system_settings";

function toIsoDate(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  if (typeof val === "number") return new Date(val).toISOString();
  if (typeof val === "object" && val !== null && "toDate" in val) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function mapTeamPropertyType(raw: unknown): PropertyType {
  const val = String(raw || "").toLowerCase();
  if (val === "plot" || val === "residential plot") return "Residential Plot";
  if (val === "villa") return "Villa";
  if (val === "independent_house" || val === "house") return "House";
  if (val === "apartment") return "Apartment";
  if (val === "commercial" || val === "commercial property") {
    return "Commercial Property";
  }
  if (val === "farmland") return "Farmland";
  if (val === "agricultural land") return "Agricultural Land";
  return (raw as PropertyType) || "Residential Plot";
}

function toTeamPropertyType(type: PropertyType): string {
  switch (type) {
    case "Residential Plot":
      return "plot";
    case "Villa":
      return "villa";
    case "House":
      return "independent_house";
    case "Apartment":
      return "apartment";
    case "Commercial Property":
      return "commercial";
    case "Farmland":
    case "Agricultural Land":
      return "farmland";
    default:
      return "plot";
  }
}

export function toFirestorePropertyStatus(
  isPublished: boolean,
  availability: AvailabilityStatus
): "active" | "sold_out" | "draft" {
  if (!isPublished) return "draft";
  return normalizeAvailabilityStatus(availability) === "Sold Out"
    ? "sold_out"
    : "active";
}

function mapStatusFromFirestore(data: DocumentData): {
  availability: AvailabilityStatus;
  published: boolean;
} {
  const rawStatus = String(data.status ?? "").trim().toLowerCase();
  const published =
    typeof data.is_published === "boolean"
      ? data.is_published
      : rawStatus !== "draft";

  if (
    data.availability_status !== undefined &&
    data.availability_status !== null &&
    String(data.availability_status).trim() !== ""
  ) {
    const rawAvail = String(data.availability_status).trim().toLowerCase();
    if (
      rawAvail === "available" &&
      (rawStatus === "sold_out" || rawStatus === "sold")
    ) {
      return { availability: "Sold Out", published };
    }
    return {
      availability: normalizeAvailabilityStatus(
        data.availability_status,
        data.status
      ),
      published,
    };
  }

  return {
    availability: normalizeAvailabilityStatus(data.status),
    published,
  };
}

export function mapFirestoreProperty(id: string, data: DocumentData): Property {
  const { availability, published } = mapStatusFromFirestore(data);

  // Support both root website `images[]` and admin-portal `media[]` + `location{}` shapes
  const rawImages: PropertyImage[] = Array.isArray(data.images) && data.images.length > 0
    ? data.images.map((img: DocumentData, idx: number) => ({
        id: String(img.id || `${id}-img-${idx}`),
        property_id: id,
        image_url: String(img.image_url || ""),
        alt_text: String(img.alt_text || data.title || ""),
        is_cover: Boolean(img.is_cover),
        display_order: Number(img.display_order ?? idx),
      }))
    : Array.isArray(data.media)
    ? data.media.map((m: DocumentData, idx: number) => ({
        id: String(m.mediaId || `${id}-media-${idx}`),
        property_id: id,
        image_url: String(m.url || ""),
        alt_text: String(m.name || data.title || ""),
        is_cover: Boolean(m.isPrimary),
        display_order: idx,
      }))
    : [];

  const mediaList = rawImages.filter((m) => Boolean(m.image_url));

  const coverUrl =
    data.cover_image_url ||
    mediaList.find((m) => m.is_cover)?.image_url ||
    mediaList[0]?.image_url ||
    "/images/villa-duplex.jpg";

  const locString =
    typeof data.location === "string"
      ? data.location
      : [data.location?.address, data.location?.city]
          .filter(Boolean)
          .join(", ") || "Coimbatore, Tamil Nadu";

  const nearbyLandmarks: string[] = Array.isArray(data.nearby_landmarks)
    ? data.nearby_landmarks
    : Array.isArray(data.location?.nearbyFacilities)
    ? data.location.nearbyFacilities
    : [];

  const areaVal =
    data.area_value ??
    data.specifications?.areaSqFt ??
    data.typeDetails?.plotAreaSqFt ??
    data.typeDetails?.builtUpAreaSqFt ??
    null;

  return {
    id,
    title: data.title || "",
    slug: data.slug || slugify(data.title || id) || id,
    description: data.description || "",
    short_description:
      data.short_description ||
      (typeof data.description === "string"
        ? data.description.slice(0, 160)
        : ""),
    property_type: mapTeamPropertyType(data.property_type || data.propertyType),
    location: locString,
    micro_location: data.micro_location || data.location?.city || null,
    price:
      data.price !== undefined && data.price !== null && data.price !== ""
        ? Number(data.price)
        : null,
    price_label: data.price_label || data.priceDisplay || null,
    price_on_request: Boolean(data.price_on_request ?? !data.price),
    area_value:
      areaVal !== null && areaVal !== undefined && areaVal !== ""
        ? Number(areaVal)
        : null,
    area_unit: data.area_unit || data.typeDetails?.areaUnit || "sq ft",
    plot_dimensions:
      data.plot_dimensions || data.typeDetails?.plotDimensions || null,
    availability_status: availability,
    is_featured: Boolean(data.is_featured ?? data.featured),
    is_published: published,
    amenities: Array.isArray(data.amenities) ? data.amenities : [],
    nearby_landmarks: nearbyLandmarks,
    approval_details:
      data.approval_details ||
      data.typeDetails?.approvalType ||
      data.legalInfo ||
      null,
    map_url: data.map_url || null,
    latitude: data.latitude ?? data.location?.geo?.latitude ?? null,
    longitude: data.longitude ?? data.location?.geo?.longitude ?? null,
    cover_image_url: coverUrl,
    images: mediaList,
    videos: Array.isArray(data.videos)
      ? data.videos.map((v: DocumentData, idx: number) => ({
          id: String(v.id || `${id}-vid-${idx}`),
          title: String(v.title || data.title || `Video ${idx + 1}`),
          url: String(v.url || ""),
          source_type:
            (v.source_type as PropertyVideo["source_type"]) || "url",
          display_order: Number(v.display_order ?? idx),
        }))
      : [],
    is_demo: Boolean(data.is_demo ?? data.isDemo),
    created_at: toIsoDate(data.created_at || data.createdAt),
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

export function mapFirestoreBlog(id: string, data: DocumentData): BlogPost {
  const rawImages = Array.isArray(data.images)
    ? data.images
        .filter((u: unknown): u is string => typeof u === "string" && Boolean(u.trim()))
        .slice(0, 5)
    : [];
  const isPublished = data.is_published !== false;
  const createdAtIso = toIsoDate(data.created_at || data.createdAt);
  const rawPublished = data.published_at || data.publishedAt;

  return {
    id,
    title: String(data.title || ""),
    slug: String(data.slug || slugify(String(data.title || id)) || id),
    excerpt: String(
      data.excerpt ||
        (typeof data.content === "string" ? data.content.slice(0, 180) : "")
    ),
    content: String(data.content || ""),
    category: String(data.category || "Development Insights"),
    author_name: String(data.author_name || "V.V Properties"),
    images: rawImages,
    seo_title: typeof data.seo_title === "string" ? data.seo_title : "",
    seo_description:
      typeof data.seo_description === "string" ? data.seo_description : "",
    is_published: isPublished,
    is_featured: Boolean(data.is_featured),
    published_at: rawPublished
      ? toIsoDate(rawPublished)
      : isPublished
      ? createdAtIso
      : null,
    created_at: createdAtIso,
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

export function mapFirestoreTicket(id: string, data: DocumentData): SupportTicket {
  const rawAttachments = Array.isArray(data.attachments)
    ? data.attachments
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        .map((item, idx) => ({
          id: String(item.id || `att-${idx}`),
          name: String(item.name || "Attachment"),
          url: String(item.url || ""),
          mimeType: String(item.mimeType || "application/octet-stream"),
          sizeBytes: Number(item.sizeBytes || 0),
        }))
        .filter((item) => item.url.trim().length > 0)
    : [];

  return {
    id,
    title: String(data.title || ""),
    description: String(data.description || ""),
    priority: (data.priority as TicketPriority) || "Medium",
    status: (data.status as TicketStatus) || "Open",
    created_by_email: String(data.created_by_email || data.actor || "admin"),
    developer_notes:
      typeof data.developer_notes === "string" ? data.developer_notes : "",
    attachments: rawAttachments,
    created_at: toIsoDate(data.created_at || data.createdAt),
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

export function mapFirestoreSiteCopy(data?: DocumentData): SiteCopy {
  if (!data) return { ...DEFAULT_SITE_COPY };
  const result: SiteCopy = {
    ...DEFAULT_SITE_COPY,
    why_pillars: DEFAULT_SITE_COPY.why_pillars.map((p) => ({ ...p })),
    category_cards: DEFAULT_SITE_COPY.category_cards.map((c) => ({ ...c })),
    about_principles: DEFAULT_SITE_COPY.about_principles.map((a) => ({ ...a })),
    service_cards: DEFAULT_SITE_COPY.service_cards.map((s) => ({
      ...s,
      deliverables: [...s.deliverables],
    })),
    asset_sectors: DEFAULT_SITE_COPY.asset_sectors.map((s) => ({ ...s })),
  };

  (Object.keys(DEFAULT_SITE_COPY) as Array<keyof SiteCopy>).forEach((key) => {
    const val = data[key];
    if (typeof DEFAULT_SITE_COPY[key] === "string" && typeof val === "string" && val.trim().length > 0) {
      (result as unknown as Record<string, unknown>)[key] = val;
    }
  });

  if (Array.isArray(data.why_pillars) && data.why_pillars.length > 0) {
    result.why_pillars = DEFAULT_SITE_COPY.why_pillars.map((def, idx) => ({
      title: String(data.why_pillars[idx]?.title || def.title),
      subtitle: String(data.why_pillars[idx]?.subtitle || def.subtitle),
      detail: String(data.why_pillars[idx]?.detail ?? def.detail ?? ""),
    }));
  }
  if (Array.isArray(data.category_cards) && data.category_cards.length > 0) {
    result.category_cards = DEFAULT_SITE_COPY.category_cards.map((def, idx) => ({
      title: String(data.category_cards[idx]?.title || def.title),
      subtitle: String(data.category_cards[idx]?.subtitle || def.subtitle),
    }));
  }
  if (Array.isArray(data.about_principles) && data.about_principles.length > 0) {
    result.about_principles = DEFAULT_SITE_COPY.about_principles.map((def, idx) => ({
      title: String(data.about_principles[idx]?.title || def.title),
      subtitle: String(data.about_principles[idx]?.subtitle || def.subtitle),
    }));
  }
  if (Array.isArray(data.asset_sectors) && data.asset_sectors.length > 0) {
    result.asset_sectors = DEFAULT_SITE_COPY.asset_sectors.map((def, idx) => ({
      title: String(data.asset_sectors[idx]?.title || def.title),
      subtitle: String(data.asset_sectors[idx]?.subtitle || def.subtitle),
    }));
  }
  if (Array.isArray(data.service_cards) && data.service_cards.length > 0) {
    result.service_cards = DEFAULT_SITE_COPY.service_cards.map((def, idx) => {
      const incoming = data.service_cards[idx] as Record<string, unknown> | undefined;
      return {
        slug: String(incoming?.slug || def.slug),
        index: String(incoming?.index || def.index),
        title: String(incoming?.title || def.title),
        shortTitle: String(incoming?.shortTitle || def.shortTitle),
        tagline: String(incoming?.tagline || def.tagline),
        summary: String(incoming?.summary || def.summary),
        deliverables: Array.isArray(incoming?.deliverables)
          ? (incoming.deliverables as unknown[]).map(String).filter(Boolean)
          : [...def.deliverables],
      };
    });
  }
  if (typeof data.updated_at === "string") {
    result.updated_at = data.updated_at;
  }
  return result;
}

export function mapFirestoreReel(id: string, data: DocumentData): Reel {
  return {
    id,
    title: data.title || "",
    description: data.description || "",
    category: (data.category as ReelCategory) || "Property Tour",
    location: data.location || null,
    source_type: (data.source_type as ReelSourceType) || "hosted_video",
    instagram_url: data.instagram_url || null,
    video_url: data.video_url || data.url || null,
    thumbnail_url: data.thumbnail_url || "/images/reel-villa-tour.jpg",
    duration_label: data.duration_label || null,
    display_order: Number(data.display_order ?? 0),
    is_published: data.is_published ?? true,
    property_id: data.property_id || null,
    is_demo: Boolean(data.is_demo),
    created_at: toIsoDate(data.created_at || data.createdAt),
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

export function mapFirestoreTestimonial(
  id: string,
  data: DocumentData
): Testimonial {
  const isPublished =
    typeof data.is_published === "boolean"
      ? data.is_published
      : String(data.status || "published").toLowerCase() === "published";

  const rawRating = Number(data.rating ?? 5);
  const rating = Number.isFinite(rawRating)
    ? Math.min(5, Math.max(1, Math.round(rawRating)))
    : 5;

  return {
    id,
    author_name: String(data.author_name || data.name || data.authorName || ""),
    author_role: String(
      data.author_role || data.role || data.tag || "Verified Buyer"
    ),
    location: String(data.location || "Coimbatore"),
    quote: String(data.quote || data.text || data.content || ""),
    rating,
    avatar_url:
      typeof data.avatar_url === "string" && data.avatar_url.trim()
        ? data.avatar_url.trim()
        : typeof data.image_url === "string" && data.image_url.trim()
        ? data.image_url.trim()
        : null,
    is_published: isPublished,
    display_order: Number(data.display_order ?? 0),
    created_at: toIsoDate(data.created_at || data.createdAt),
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

export function mapFirestoreEnquiry(id: string, data: DocumentData): Enquiry {
  const statusMap: Record<string, EnquiryStatus> = {
    new: "New",
    contacted: "Contacted",
    qualified: "Qualified",
    site_visit: "Qualified",
    negotiation: "Qualified",
    converted: "Closed",
    lost: "Closed",
    closed: "Closed",
  };

  const rawStatus = String(data.status || "New");
  const normalized =
    (["New", "Contacted", "Qualified", "Closed"].includes(rawStatus)
      ? (rawStatus as EnquiryStatus)
      : statusMap[rawStatus.toLowerCase()]) || "New";

  return {
    id,
    name: data.name || data.customerDetails?.name || "",
    phone: data.phone || data.customerDetails?.phone || "",
    email: data.email || data.customerDetails?.email || null,
    property_id: data.property_id || data.propertyId || null,
    property_title: data.property_title || data.propertyTitle || null,
    interested_property_type:
      data.interested_property_type || data.categoryName || null,
    preferred_location:
      data.preferred_location || data.preferredLocation || null,
    budget_range: data.budget_range || data.budgetDisplay || null,
    message: data.message || "",
    status: normalized,
    internal_notes: data.internal_notes || "",
    source_page: data.source_page || data.source || "/",
    created_at: toIsoDate(data.created_at || data.createdAt),
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

export function normalizeHeroBanners(
  data?: DocumentData
): { banners: HeroBannerItem[]; activeImages: string[] } {
  const fallbackImages = DEFAULT_SITE_SETTINGS.hero_images;

  if (Array.isArray(data?.hero_banners) && data.hero_banners.length > 0) {
    const banners: HeroBannerItem[] = data.hero_banners
      .map((item: DocumentData, idx: number) => ({
        id: String(item.id || `banner-${idx + 1}`),
        image_url: String(item.image_url || "").trim(),
        caption: typeof item.caption === "string" ? item.caption : "",
        is_active: item.is_active !== false,
        display_order: Number(item.display_order ?? idx),
      }))
      .filter((b: HeroBannerItem) => Boolean(b.image_url))
      .sort(
        (a: HeroBannerItem, b: HeroBannerItem) =>
          a.display_order - b.display_order
      )
      .slice(0, 7);

    const activeImages = banners
      .filter((b) => b.is_active)
      .map((b) => b.image_url);

    return {
      banners,
      activeImages: activeImages.length > 0 ? activeImages : fallbackImages,
    };
  }

  const rawImages: string[] =
    Array.isArray(data?.hero_images) && data.hero_images.length > 0
      ? data.hero_images.filter((u: unknown) => typeof u === "string" && u.trim())
      : Array.isArray(data?.heroImages) && data.heroImages.length > 0
      ? data.heroImages.filter((u: unknown) => typeof u === "string" && u.trim())
      : fallbackImages;

  const banners: HeroBannerItem[] = rawImages.slice(0, 7).map((url, idx) => ({
    id: `banner-${idx + 1}`,
    image_url: url,
    caption: "",
    is_active: true,
    display_order: idx,
  }));

  return { banners, activeImages: rawImages.slice(0, 7) };
}

export function mapFirestoreSettings(data?: DocumentData): SiteSettings {
  if (!data) {
    const { banners, activeImages } = normalizeHeroBanners();
    return {
      ...DEFAULT_SITE_SETTINGS,
      hero_images: activeImages,
      hero_banners: banners,
    };
  }

  const { banners, activeImages } = normalizeHeroBanners(data);

  const rawWhatsapp = String(
    data.whatsapp_number || data.whatsappNumber || ""
  ).trim();
  const waDigits = rawWhatsapp.replace(/[^\d]/g, "");
  const effectiveWhatsapp =
    !rawWhatsapp ||
    waDigits === "9994889221" ||
    waDigits === "919994889221"
      ? DEFAULT_SITE_SETTINGS.whatsapp_number
      : rawWhatsapp;

  return {
    ...DEFAULT_SITE_SETTINGS,
    business_name:
      data.business_name || data.siteName || DEFAULT_SITE_SETTINGS.business_name,
    logo_url: data.logo_url || data.logoUrl || DEFAULT_SITE_SETTINGS.logo_url,
    hero_images: activeImages,
    hero_banners: banners,
    hero_slide_delay_ms:
      typeof data.hero_slide_delay_ms === "number"
        ? data.hero_slide_delay_ms
        : typeof data.heroSlideDelayMs === "number"
        ? data.heroSlideDelayMs
        : DEFAULT_SITE_SETTINGS.hero_slide_delay_ms ?? 4800,
    phone: data.phone || data.contactPhone || DEFAULT_SITE_SETTINGS.phone,
    whatsapp_number: effectiveWhatsapp,
    email: data.email ?? data.contactEmail ?? DEFAULT_SITE_SETTINGS.email,
    office_address:
      data.office_address ||
      data.officeAddress ||
      DEFAULT_SITE_SETTINGS.office_address,
    business_hours:
      data.business_hours ||
      data.businessHours ||
      DEFAULT_SITE_SETTINGS.business_hours,
    google_business_url:
      data.google_business_url ||
      data.googleBusinessUrl ||
      DEFAULT_SITE_SETTINGS.google_business_url,
    google_place_id:
      data.google_place_id ??
      data.googlePlaceId ??
      DEFAULT_SITE_SETTINGS.google_place_id,
    google_maps_embed_url:
      data.google_maps_embed_url ||
      DEFAULT_SITE_SETTINGS.google_maps_embed_url,
    hidden_google_review_ids: Array.isArray(data.hidden_google_review_ids)
      ? data.hidden_google_review_ids.map(String)
      : Array.isArray(data.hiddenGoogleReviewIds)
      ? data.hiddenGoogleReviewIds.map(String)
      : [],
    gsc_site_url:
      data.gsc_site_url ||
      data.gscSiteUrl ||
      DEFAULT_SITE_SETTINGS.gsc_site_url,
    instagram_url:
      data.instagram_url ||
      data.instagramUrl ||
      DEFAULT_SITE_SETTINGS.instagram_url,
    instagram_handle:
      data.instagram_handle ||
      data.instagramHandle ||
      DEFAULT_SITE_SETTINGS.instagram_handle,
    facebook_url:
      data.facebook_url || data.facebookUrl || DEFAULT_SITE_SETTINGS.facebook_url,
    youtube_url:
      data.youtube_url || data.youtubeUrl || DEFAULT_SITE_SETTINGS.youtube_url,
    threads_url:
      data.threads_url || data.threadsUrl || DEFAULT_SITE_SETTINGS.threads_url,
    linkedin_url:
      data.linkedin_url ?? data.linkedinUrl ?? DEFAULT_SITE_SETTINGS.linkedin_url,
    x_url: data.x_url ?? data.xUrl ?? DEFAULT_SITE_SETTINGS.x_url,
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
}

function collectPropertyImageUrls(data: DocumentData | undefined): string[] {
  if (!data) return [];
  const urls: string[] = [];
  if (typeof data.cover_image_url === "string") urls.push(data.cover_image_url);
  if (Array.isArray(data.images)) {
    data.images.forEach((img: { image_url?: string }) => {
      if (typeof img?.image_url === "string") urls.push(img.image_url);
    });
  }
  if (Array.isArray(data.media)) {
    data.media.forEach((m: { url?: string }) => {
      if (typeof m?.url === "string") urls.push(m.url);
    });
  }
  if (Array.isArray(data.videos)) {
    data.videos.forEach((v: { url?: string }) => {
      if (typeof v?.url === "string") urls.push(v.url);
    });
  }
  return Array.from(new Set(urls.map((u) => u.trim()).filter(Boolean)));
}

function isPermissionDeniedError(err: unknown): boolean {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  return code.includes("permission-denied");
}

export interface AdminRealtimeCallbacks {
  onProperties: (items: Property[]) => void;
  onReels: (items: Reel[]) => void;
  onEnquiries: (items: Enquiry[]) => void;
  onTestimonials: (items: Testimonial[]) => void;
  onSettings: (settings: SiteSettings) => void;
  onBlogs?: (items: BlogPost[]) => void;
  onTickets?: (items: SupportTicket[]) => void;
  onSiteCopy?: (copy: SiteCopy) => void;
  onPermissionDenied?: (denied: boolean) => void;
}

const BLOGS_FALLBACK_DOC = "blogs_store";

export const firebaseRepo = {
  async fetchAllAdminData(): Promise<{
    properties: Property[];
    reels: Reel[];
    enquiries: Enquiry[];
    testimonials: Testimonial[];
    blogs: BlogPost[];
    tickets: SupportTicket[];
    settings: SiteSettings;
    siteCopy: SiteCopy;
    mode: "live" | "preview";
    permissionDenied?: boolean;
  }> {
    if (!isFirebaseConfigured) {
      const snap = previewStore.getSnapshot();
      return { ...snap, mode: "preview" };
    }

    const { db } = getFirebaseServices();
    if (!db) {
      const snap = previewStore.getSnapshot();
      return { ...snap, mode: "preview" };
    }

    let permissionDenied = false;
    const handleErr = (err: unknown) => {
      if (isPermissionDeniedError(err)) {
        permissionDenied = true;
      }
      return null;
    };

    const [
      propsSnap,
      reelsSnap,
      enqSnap,
      testimonialsSnap,
      settingsSnap,
      copySnap,
      blogsSnap,
      blogsFallbackSnap,
      ticketsSnap,
      ticketsFallbackSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, PROPERTIES_COL), orderBy("createdAt", "desc")))
        .catch(() => getDocs(collection(db, PROPERTIES_COL)))
        .catch(handleErr),
      getDocs(query(collection(db, REELS_COL), orderBy("display_order", "asc")))
        .catch(() => getDocs(collection(db, REELS_COL)))
        .catch(handleErr),
      getDocs(query(collection(db, ENQUIRIES_COL), orderBy("createdAt", "desc")))
        .catch(() => getDocs(collection(db, ENQUIRIES_COL)))
        .catch(handleErr),
      getDocs(
        query(collection(db, TESTIMONIALS_COL), orderBy("display_order", "asc"))
      )
        .catch(() => getDocs(collection(db, TESTIMONIALS_COL)))
        .catch(handleErr),
      getDoc(doc(db, SETTINGS_COL, "global")).catch(handleErr),
      getDoc(doc(db, SETTINGS_COL, "copy")).catch(() => null),
      getDocs(collection(db, BLOGS_COL)).catch(() => null),
      getDoc(doc(db, SETTINGS_COL, BLOGS_FALLBACK_DOC)).catch(() => null),
      getDocs(collection(db, TICKETS_COL)).catch(() => null),
      getDocs(
        query(
          collection(db, TICKETS_FALLBACK_COL),
          where("kind", "==", TICKET_FALLBACK_KIND)
        )
      ).catch(() => null),
    ]);

    const properties = propsSnap
      ? propsSnap.docs
          .map((d) => mapFirestoreProperty(d.id, d.data()))
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
      : [];

    const reels = reelsSnap
      ? reelsSnap.docs
          .map((d) => mapFirestoreReel(d.id, d.data()))
          .sort((a, b) => a.display_order - b.display_order)
      : [];

    const enquiries = enqSnap
      ? enqSnap.docs
          .map((d) => mapFirestoreEnquiry(d.id, d.data()))
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
      : [];

    const testimonials = testimonialsSnap
      ? testimonialsSnap.docs
          .map((d) => mapFirestoreTestimonial(d.id, d.data()))
          .sort((a, b) => a.display_order - b.display_order)
      : [];

    const blogsPrimary = blogsSnap
      ? blogsSnap.docs.map((d) => mapFirestoreBlog(d.id, d.data()))
      : [];
    const blogsFallbackRaw =
      blogsFallbackSnap && blogsFallbackSnap.exists()
        ? (blogsFallbackSnap.data().items as Array<Record<string, unknown>> | undefined)
        : undefined;
    const blogsFallback = Array.isArray(blogsFallbackRaw)
      ? blogsFallbackRaw.map((item) =>
          mapFirestoreBlog(String(item.id || `blog-${Date.now()}`), item)
        )
      : [];
    const blogById = new Map<string, BlogPost>();
    [...blogsFallback, ...blogsPrimary].forEach((b) => blogById.set(b.id, b));
    const blogs = Array.from(blogById.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    const ticketsPrimary = ticketsSnap
      ? ticketsSnap.docs.map((d) => mapFirestoreTicket(d.id, d.data()))
      : [];
    const ticketsFallback = ticketsFallbackSnap
      ? ticketsFallbackSnap.docs.map((d) => mapFirestoreTicket(d.id, d.data()))
      : [];
    const ticketById = new Map<string, SupportTicket>();
    [...ticketsFallback, ...ticketsPrimary].forEach((t) => ticketById.set(t.id, t));
    const tickets = Array.from(ticketById.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return {
      properties,
      reels,
      enquiries,
      testimonials,
      blogs,
      tickets,
      settings: mapFirestoreSettings(
        settingsSnap && settingsSnap.exists() ? settingsSnap.data() : undefined
      ),
      siteCopy: mapFirestoreSiteCopy(
        copySnap && copySnap.exists() ? copySnap.data() : undefined
      ),
      mode: "live",
      permissionDenied,
    };
  },

  /**
   * Real-time Firestore subscriptions for the Admin Dashboard so incoming
   * customer enquiries and cross-device admin edits sync automatically.
   */
  subscribeAdminData(callbacks: AdminRealtimeCallbacks): () => void {
    if (!isFirebaseConfigured) {
      return previewStore.subscribe(() => {
        const snap = previewStore.getSnapshot();
        callbacks.onProperties(snap.properties);
        callbacks.onReels(snap.reels);
        callbacks.onEnquiries(snap.enquiries);
        callbacks.onTestimonials(snap.testimonials);
        callbacks.onSettings(snap.settings);
        callbacks.onBlogs?.(snap.blogs);
        callbacks.onTickets?.(snap.tickets);
        callbacks.onSiteCopy?.(snap.siteCopy);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) return () => {};

    const onErr = (err: unknown) => {
      if (isPermissionDeniedError(err)) {
        callbacks.onPermissionDenied?.(true);
      }
    };

    const unsubProps = onSnapshot(
      collection(db, PROPERTIES_COL),
      (snap) => {
        callbacks.onPermissionDenied?.(false);
        const mapped = snap.docs
          .map((d) => mapFirestoreProperty(d.id, d.data()))
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        callbacks.onProperties(mapped);
      },
      onErr
    );

    const unsubReels = onSnapshot(
      collection(db, REELS_COL),
      (snap) => {
        const mapped = snap.docs
          .map((d) => mapFirestoreReel(d.id, d.data()))
          .sort((a, b) => a.display_order - b.display_order);
        callbacks.onReels(mapped);
      },
      onErr
    );

    const unsubEnquiries = onSnapshot(
      collection(db, ENQUIRIES_COL),
      (snap) => {
        const mapped = snap.docs
          .map((d) => mapFirestoreEnquiry(d.id, d.data()))
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        callbacks.onEnquiries(mapped);
      },
      onErr
    );

    const unsubTestimonials = onSnapshot(
      collection(db, TESTIMONIALS_COL),
      (snap) => {
        const mapped = snap.docs
          .map((d) => mapFirestoreTestimonial(d.id, d.data()))
          .sort((a, b) => a.display_order - b.display_order);
        callbacks.onTestimonials(mapped);
      },
      onErr
    );

    const unsubSettings = onSnapshot(
      doc(db, SETTINGS_COL, "global"),
      (snap) => {
        callbacks.onSettings(
          mapFirestoreSettings(snap.exists() ? snap.data() : undefined)
        );
      },
      onErr
    );

    const unsubCopy = onSnapshot(
      doc(db, SETTINGS_COL, "copy"),
      (snap) => {
        callbacks.onSiteCopy?.(
          mapFirestoreSiteCopy(snap.exists() ? snap.data() : undefined)
        );
      },
      () => {}
    );

    let blogsPrimaryCache: BlogPost[] = [];
    let blogsFallbackCache: BlogPost[] = [];
    const emitMergedBlogs = () => {
      const merged = new Map<string, BlogPost>();
      [...blogsFallbackCache, ...blogsPrimaryCache].forEach((b) =>
        merged.set(b.id, b)
      );
      callbacks.onBlogs?.(
        Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      );
    };

    const unsubBlogs = onSnapshot(
      collection(db, BLOGS_COL),
      (snap) => {
        blogsPrimaryCache = snap.docs.map((d) =>
          mapFirestoreBlog(d.id, d.data())
        );
        emitMergedBlogs();
      },
      () => {}
    );

    const unsubBlogsFallback = onSnapshot(
      doc(db, SETTINGS_COL, BLOGS_FALLBACK_DOC),
      (snap) => {
        const raw = snap.exists()
          ? (snap.data().items as Array<Record<string, unknown>> | undefined)
          : undefined;
        blogsFallbackCache = Array.isArray(raw)
          ? raw.map((item) =>
              mapFirestoreBlog(String(item.id || `blog-${Date.now()}`), item)
            )
          : [];
        emitMergedBlogs();
      },
      () => {}
    );

    let ticketsPrimaryCache: SupportTicket[] = [];
    let ticketsFallbackCache: SupportTicket[] = [];
    const emitMergedTickets = () => {
      const merged = new Map<string, SupportTicket>();
      [...ticketsFallbackCache, ...ticketsPrimaryCache].forEach((t) =>
        merged.set(t.id, t)
      );
      callbacks.onTickets?.(
        Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      );
    };

    const unsubTickets = onSnapshot(
      collection(db, TICKETS_COL),
      (snap) => {
        ticketsPrimaryCache = snap.docs.map((d) =>
          mapFirestoreTicket(d.id, d.data())
        );
        emitMergedTickets();
      },
      () => {}
    );

    const unsubTicketsFallback = onSnapshot(
      query(
        collection(db, TICKETS_FALLBACK_COL),
        where("kind", "==", TICKET_FALLBACK_KIND)
      ),
      (snap) => {
        ticketsFallbackCache = snap.docs.map((d) =>
          mapFirestoreTicket(d.id, d.data())
        );
        emitMergedTickets();
      },
      () => {}
    );

    return () => {
      unsubProps();
      unsubReels();
      unsubEnquiries();
      unsubTestimonials();
      unsubSettings();
      unsubCopy();
      unsubBlogs();
      unsubBlogsFallback();
      unsubTickets();
      unsubTicketsFallback();
    };
  },

  async saveProperty(
    input: Omit<Property, "id" | "created_at" | "updated_at"> & {
      galleryImages?: Array<{
        image_url: string;
        alt_text?: string;
        is_cover?: boolean;
      }>;
    },
    existingId?: string
  ): Promise<string> {
    const gallery = input.galleryImages ?? [];
    assertNoBlobUrl(input.cover_image_url, "Cover image");
    gallery.forEach((g, idx) =>
      assertNoBlobUrl(g.image_url, `Gallery image #${idx + 1}`)
    );

    const coverUrl =
      gallery.find((g) => g.is_cover)?.image_url ||
      gallery[0]?.image_url ||
      input.cover_image_url ||
      "/images/villa-duplex.jpg";

    const mappedVideos: PropertyVideo[] = (input.videos ?? [])
      .map((v, idx) => ({
        id: v.id || `vid-${Date.now()}-${idx}`,
        title: (v.title || input.title || `Video ${idx + 1}`).trim(),
        url: (v.url || "").trim(),
        source_type: v.source_type || "url",
        display_order: idx,
      }))
      .filter((v) => Boolean(v.url));

    const normalizedAvailability = normalizeAvailabilityStatus(
      input.availability_status
    );

    if (!isFirebaseConfigured) {
      const id = existingId || `prop-${Date.now()}`;
      const now = new Date().toISOString();
      const mappedImages: PropertyImage[] = gallery.map((g, idx) => ({
        id: `img-${Date.now()}-${idx}`,
        property_id: id,
        image_url: g.image_url,
        alt_text: g.alt_text || input.title,
        is_cover: Boolean(g.is_cover),
        display_order: idx,
      }));
      previewStore.mutate((draft) => {
        const nextProp: Property = {
          ...input,
          availability_status: normalizedAvailability,
          id,
          cover_image_url: coverUrl,
          images: mappedImages,
          videos: mappedVideos,
          is_demo: false,
          created_at:
            draft.properties.find((p) => p.id === id)?.created_at || now,
          updated_at: now,
        };
        const idx = draft.properties.findIndex((p) => p.id === id);
        if (idx >= 0) draft.properties[idx] = nextProp;
        else draft.properties.unshift(nextProp);
      });
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const targetRef = existingId
      ? doc(db, PROPERTIES_COL, existingId)
      : doc(collection(db, PROPERTIES_COL));
    const targetId = targetRef.id;

    // Fetch previous record (if editing) to track replaced images for safe post-commit cleanup
    let previousImageUrls: string[] = [];
    if (existingId) {
      const prevSnap = await getDoc(targetRef).catch(() => null);
      if (prevSnap?.exists()) {
        previousImageUrls = collectPropertyImageUrls(prevSnap.data());
      }
    }

    // Ensure unique slug across properties so detail URLs never collide
    const baseSlug = slugify(input.slug || input.title) || targetId;
    let resolvedSlug = baseSlug;
    try {
      const slugCheck = await getDocs(
        query(collection(db, PROPERTIES_COL), where("slug", "==", baseSlug))
      );
      const conflict = slugCheck.docs.some((d) => d.id !== targetId);
      if (conflict) {
        resolvedSlug = `${baseSlug}-${targetId.slice(0, 6).toLowerCase()}`;
      }
    } catch {
      // Proceed with baseSlug if query unavailable
    }

    const mappedImages: PropertyImage[] = gallery.map((g, idx) => ({
      id: `img-${Date.now()}-${idx}`,
      property_id: targetId,
      image_url: g.image_url.trim(),
      alt_text: (g.alt_text || input.title).trim(),
      is_cover: Boolean(g.is_cover),
      display_order: idx,
    }));

    const firestoreStatus = toFirestorePropertyStatus(
      Boolean(input.is_published),
      normalizedAvailability
    );

    const { galleryImages: _ignoredGallery, ...cleanInput } = input;
    void _ignoredGallery;

    const nowIso = new Date().toISOString();
    const docPayload = {
      ...cleanInput,
      availability_status: normalizedAvailability,
      slug: resolvedSlug,
      is_demo: Boolean(input.is_demo),
      images: mappedImages,
      videos: mappedVideos,
      cover_image_url: coverUrl,
      // Dual-write fields compatible with admin-portal schema
      propertyType: toTeamPropertyType(input.property_type),
      categoryName: input.property_type,
      priceDisplay: input.price_label || null,
      currency: "INR",
      featured: input.is_featured,
      status: firestoreStatus,
      media: mappedImages.map((m, idx) => ({
        mediaId: m.id || `media-${idx}`,
        url: m.image_url,
        type: "image",
        name: m.alt_text,
        isPrimary: m.is_cover,
      })),
      specifications: {
        bedrooms: 0,
        bathrooms: 0,
        areaSqFt: input.area_value || 0,
      },
      typeDetails: {
        plotDimensions: input.plot_dimensions || null,
        areaUnit: input.area_unit || "sq ft",
        approvalType: input.approval_details || null,
      },
      updatedAt: serverTimestamp(),
      updated_at: nowIso,
    };

    if (existingId) {
      await updateDoc(targetRef, docPayload);
      void adminLogs.append(
        "PROPERTY_UPDATED",
        `${input.title} (${input.property_type}, ${normalizedAvailability}, ${
          input.is_published ? "Published" : "Draft"
        })`
      );

      const retainedSet = new Set([
        coverUrl,
        ...mappedImages.map((m) => m.image_url),
        ...((input.videos ?? []).map((v) => v.url).filter(Boolean)),
      ]);
      const removedUrls = previousImageUrls.filter((u) => !retainedSet.has(u));
      if (removedUrls.length > 0) {
        await cleanupUnusedMediaUrls(removedUrls);
      }

      return targetId;
    }

    await setDoc(targetRef, {
      ...docPayload,
      viewsCount: 0,
      createdAt: serverTimestamp(),
      created_at: nowIso,
    });
    void adminLogs.append(
      "PROPERTY_CREATED",
      `${input.title} (${input.property_type}, id: ${targetId})`
    );
    return targetId;
  },

  async deleteProperty(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.properties = draft.properties.filter((p) => p.id !== id);
      });
      return;
    }
    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const propRef = doc(db, PROPERTIES_COL, id);
    const snap = await getDoc(propRef).catch(() => null);
    const title = snap?.exists() ? String(snap.data().title || id) : id;
    const oldUrls = snap?.exists() ? collectPropertyImageUrls(snap.data()) : [];

    await deleteDoc(propRef);
    void adminLogs.append("PROPERTY_DELETED", `Deleted property "${title}" (${id})`);

    if (oldUrls.length > 0) {
      await cleanupUnusedMediaUrls(oldUrls);
    }
  },

  async setPropertyPublished(id: string, isPublished: boolean): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        const idx = draft.properties.findIndex((p) => p.id === id);
        if (idx >= 0) {
          draft.properties[idx] = {
            ...draft.properties[idx],
            is_published: isPublished,
            updated_at: new Date().toISOString(),
          };
        }
      });
      void adminLogs.append(
        isPublished ? "PROPERTY_PUBLISHED" : "PROPERTY_UNPUBLISHED",
        `Property ${id}`
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const snap = await getDoc(doc(db, PROPERTIES_COL, id));
    const currentAvail = snap.exists()
      ? normalizeAvailabilityStatus(
          snap.data().availability_status,
          snap.data().status
        )
      : "Ongoing";

    const nextStatus = toFirestorePropertyStatus(isPublished, currentAvail);

    await updateDoc(doc(db, PROPERTIES_COL, id), {
      is_published: isPublished,
      availability_status: currentAvail,
      status: nextStatus,
      updatedAt: serverTimestamp(),
      updated_at: new Date().toISOString(),
    });
    void adminLogs.append(
      isPublished ? "PROPERTY_PUBLISHED" : "PROPERTY_UNPUBLISHED",
      `Property ${snap.exists() ? String(snap.data().title || id) : id}`
    );
  },

  /**
   * Safely and idempotently migrates legacy property status values
   * (e.g., Available -> Ongoing, Sold / Booked -> Sold Out) in Firestore
   * while preserving all IDs, images, amenities, descriptions, pricing,
   * location, draft/published states, and creation/update timestamps.
   */
  async migrateLegacyPropertyStatuses(): Promise<{
    inspected: number;
    migrated: number;
  }> {
    if (!isFirebaseConfigured) {
      let inspected = 0;
      let migrated = 0;
      previewStore.mutate((draft) => {
        inspected = draft.properties.length;
        draft.properties = draft.properties.map((p) => {
          const normalized = normalizeAvailabilityStatus(p.availability_status);
          if (p.availability_status !== normalized) {
            migrated++;
            return { ...p, availability_status: normalized };
          }
          return p;
        });
      });
      return { inspected, migrated };
    }

    const { db } = getFirebaseServices();
    if (!db) return { inspected: 0, migrated: 0 };

    const snap = await getDocs(collection(db, PROPERTIES_COL));
    let migrated = 0;

    for (const d of snap.docs) {
      const data = d.data();
      const { availability, published } = mapStatusFromFirestore(data);
      const expectedStatus = toFirestorePropertyStatus(published, availability);

      const needsUpdate =
        data.availability_status !== availability ||
        data.status !== expectedStatus;

      if (needsUpdate) {
        // Update ONLY status fields — preserve IDs, images, timestamps, and all other data intact
        await updateDoc(doc(db, PROPERTIES_COL, d.id), {
          availability_status: availability,
          status: expectedStatus,
        });
        migrated++;
      }
    }

    if (migrated > 0) {
      void adminLogs.append(
        "PROPERTIES_STATUS_MIGRATED",
        `Safely migrated ${migrated} of ${snap.size} project status records to Ongoing/Sold Out/Prelaunch/Upcoming`
      );
    }

    return { inspected: snap.size, migrated };
  },

  async seedInitialData(): Promise<{
    propertiesAdded: number;
    reelsAdded: number;
  }> {
    if (!isFirebaseConfigured) {
      previewStore.reset();
      return {
        propertiesAdded: DEMO_PROPERTIES.length,
        reelsAdded: DEMO_REELS.length,
      };
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const existingProps = await getDocs(collection(db, PROPERTIES_COL));
    let propertiesAdded = 0;
    if (existingProps.empty) {
      for (const prop of DEMO_PROPERTIES) {
        await this.saveProperty({
          ...prop,
          is_demo: false,
          galleryImages: prop.images?.map((img) => ({
            image_url: img.image_url,
            alt_text: img.alt_text,
            is_cover: img.is_cover,
          })),
        });
        propertiesAdded++;
      }
    }

    const existingReels = await getDocs(collection(db, REELS_COL));
    let reelsAdded = 0;
    if (existingReels.empty) {
      for (const reel of DEMO_REELS) {
        await this.saveReel({
          ...reel,
          is_demo: false,
        });
        reelsAdded++;
      }
    }

    const settingsSnap = await getDoc(doc(db, SETTINGS_COL, "global"));
    if (!settingsSnap.exists()) {
      await this.saveSettings(DEFAULT_SITE_SETTINGS);
    }

    void adminLogs.append(
      "DATABASE_SEEDED",
      `Seeded ${propertiesAdded} properties and ${reelsAdded} reels`
    );

    return { propertiesAdded, reelsAdded };
  },

  async saveReel(
    input: Omit<Reel, "id" | "created_at" | "updated_at">,
    existingId?: string
  ): Promise<string> {
    assertNoBlobUrl(input.thumbnail_url, "Reel thumbnail");
    assertNoBlobUrl(input.video_url, "Reel video URL");

    if (!isFirebaseConfigured) {
      const id = existingId || `reel-${Date.now()}`;
      const now = new Date().toISOString();
      previewStore.mutate((draft) => {
        const nextReel: Reel = {
          ...input,
          id,
          is_demo: false,
          created_at:
            draft.reels.find((r) => r.id === id)?.created_at || now,
          updated_at: now,
        };
        const idx = draft.reels.findIndex((r) => r.id === id);
        if (idx >= 0) draft.reels[idx] = nextReel;
        else draft.reels.unshift(nextReel);
      });
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const { is_demo: _ignoredReelDemo, ...cleanReelInput } = input;
    void _ignoredReelDemo;

    if (existingId) {
      const reelRef = doc(db, REELS_COL, existingId);
      const prevSnap = await getDoc(reelRef).catch(() => null);
      const prevUrls = prevSnap?.exists()
        ? [prevSnap.data().thumbnail_url, prevSnap.data().video_url]
        : [];

      await updateDoc(reelRef, {
        ...cleanReelInput,
        updatedAt: serverTimestamp(),
        updated_at: new Date().toISOString(),
      });
      void adminLogs.append("REEL_UPDATED", `${input.title} (${input.category})`);

      const removed = prevUrls.filter(
        (u) =>
          typeof u === "string" &&
          u !== input.thumbnail_url &&
          u !== input.video_url
      );
      if (removed.length > 0) void cleanupUnusedMediaUrls(removed);
      return existingId;
    }

    const created = await addDoc(collection(db, REELS_COL), {
      ...cleanReelInput,
      is_demo: Boolean(input.is_demo),
      createdAt: serverTimestamp(),
      created_at: new Date().toISOString(),
      updatedAt: serverTimestamp(),
      updated_at: new Date().toISOString(),
    });
    void adminLogs.append("REEL_CREATED", `${input.title} (${input.category})`);
    return created.id;
  },

  async deleteReel(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.reels = draft.reels.filter((r) => r.id !== id);
      });
      void adminLogs.append("REEL_DELETED", `Deleted reel ID ${id}`);
      return;
    }
    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const reelRef = doc(db, REELS_COL, id);
    const snap = await getDoc(reelRef).catch(() => null);
    const oldUrls = snap?.exists()
      ? [snap.data().thumbnail_url, snap.data().video_url]
      : [];

    await deleteDoc(reelRef);
    void adminLogs.append("REEL_DELETED", `Deleted reel ID ${id}`);
    if (oldUrls.length > 0) void cleanupUnusedMediaUrls(oldUrls);
  },

  async saveTestimonial(
    input: Omit<Testimonial, "id" | "created_at" | "updated_at">,
    existingId?: string
  ): Promise<string> {
    assertNoBlobUrl(input.avatar_url, "Customer photo");

    const nowIso = new Date().toISOString();
    if (!isFirebaseConfigured) {
      const id = existingId || `testi-${Date.now()}`;
      previewStore.mutate((draft) => {
        const nextItem: Testimonial = {
          ...input,
          id,
          created_at:
            draft.testimonials.find((t) => t.id === id)?.created_at || nowIso,
          updated_at: nowIso,
        };
        const idx = draft.testimonials.findIndex((t) => t.id === id);
        if (idx >= 0) draft.testimonials[idx] = nextItem;
        else draft.testimonials.unshift(nextItem);
      });
      void adminLogs.append(
        existingId ? "TESTIMONIAL_UPDATED" : "TESTIMONIAL_CREATED",
        input.author_name
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const payload = {
      author_name: input.author_name.trim(),
      author_role: input.author_role.trim() || "Verified Buyer",
      location: input.location.trim() || "Coimbatore",
      quote: input.quote.trim(),
      rating: Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5))),
      avatar_url: input.avatar_url?.trim() || null,
      is_published: Boolean(input.is_published),
      status: input.is_published ? "published" : "hidden",
      display_order: Number(input.display_order) || 0,
      updatedAt: serverTimestamp(),
      updated_at: nowIso,
    };

    if (existingId) {
      const ref = doc(db, TESTIMONIALS_COL, existingId);
      const prevSnap = await getDoc(ref).catch(() => null);
      const prevAvatar = prevSnap?.exists()
        ? (prevSnap.data().avatar_url as string | null | undefined)
        : null;

      await updateDoc(ref, payload);
      void adminLogs.append(
        "TESTIMONIAL_UPDATED",
        `${payload.author_name} (${payload.is_published ? "Published" : "Hidden"})`
      );
      if (prevAvatar && prevAvatar !== payload.avatar_url) {
        void cleanupUnusedMediaUrls([prevAvatar]);
      }
      return existingId;
    }

    const created = await addDoc(collection(db, TESTIMONIALS_COL), {
      ...payload,
      createdAt: serverTimestamp(),
      created_at: nowIso,
    });
    void adminLogs.append(
      "TESTIMONIAL_CREATED",
      `${payload.author_name} (id: ${created.id})`
    );
    return created.id;
  },

  async setTestimonialPublished(
    id: string,
    isPublished: boolean
  ): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        const idx = draft.testimonials.findIndex((t) => t.id === id);
        if (idx >= 0) {
          draft.testimonials[idx] = {
            ...draft.testimonials[idx],
            is_published: isPublished,
            updated_at: new Date().toISOString(),
          };
        }
      });
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");
    await updateDoc(doc(db, TESTIMONIALS_COL, id), {
      is_published: isPublished,
      status: isPublished ? "published" : "hidden",
      updatedAt: serverTimestamp(),
      updated_at: new Date().toISOString(),
    });
    void adminLogs.append(
      isPublished ? "TESTIMONIAL_PUBLISHED" : "TESTIMONIAL_HIDDEN",
      `Testimonial ${id}`
    );
  },

  async deleteTestimonial(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.testimonials = draft.testimonials.filter((t) => t.id !== id);
      });
      void adminLogs.append("TESTIMONIAL_DELETED", `Deleted testimonial ${id}`);
      return;
    }
    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const ref = doc(db, TESTIMONIALS_COL, id);
    const snap = await getDoc(ref).catch(() => null);
    const oldAvatar = snap?.exists()
      ? (snap.data().avatar_url as string | null | undefined)
      : null;

    await deleteDoc(ref);
    void adminLogs.append("TESTIMONIAL_DELETED", `Deleted testimonial ${id}`);
    if (oldAvatar) void cleanupUnusedMediaUrls([oldAvatar]);
  },

  async createEnquiry(payload: {
    name: string;
    phone: string;
    email?: string | null;
    property_id?: string | null;
    property_title?: string | null;
    interested_property_type?: string | null;
    preferred_location?: string | null;
    budget_range?: string | null;
    message: string;
    source_page?: string | null;
  }): Promise<{ id: string; persisted: boolean }> {
    const now = new Date().toISOString();
    if (!isFirebaseConfigured) {
      const id = `enq-${Date.now()}`;
      previewStore.mutate((draft) => {
        draft.enquiries.unshift({
          id,
          name: payload.name,
          phone: payload.phone,
          email: payload.email || null,
          property_id: payload.property_id || null,
          property_title: payload.property_title || null,
          interested_property_type: payload.interested_property_type || null,
          preferred_location: payload.preferred_location || null,
          budget_range: payload.budget_range || null,
          message: payload.message || "",
          status: "New",
          internal_notes: "",
          source_page: payload.source_page || "/",
          created_at: now,
          updated_at: now,
        });
      });
      return { id, persisted: false };
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const ref = await addDoc(collection(db, ENQUIRIES_COL), {
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      email: (payload.email || "").trim(),
      property_id: payload.property_id || null,
      property_title: payload.property_title || null,
      interested_property_type: payload.interested_property_type || null,
      preferred_location: payload.preferred_location || null,
      budget_range: payload.budget_range || null,
      // Dual-write fields compatible with admin-portal schema
      propertyId: payload.property_id || "",
      propertyTitle: payload.property_title || "",
      categoryName: payload.interested_property_type || "",
      preferredLocation: payload.preferred_location || "",
      budgetDisplay: payload.budget_range || "",
      customerDetails: {
        name: payload.name.trim(),
        email: (payload.email || "").trim(),
        phone: payload.phone.trim(),
      },
      message: (payload.message || "").trim(),
      status: "new",
      priority: "medium",
      source: "website",
      source_page: payload.source_page || "/",
      internal_notes: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      created_at: now,
      updated_at: now,
    });

    void adminLogs.append(
      "NEW_ENQUIRY",
      `${payload.name.trim()} (${payload.phone.trim()})${
        payload.property_title ? ` re: ${payload.property_title}` : ""
      }`,
      payload.email?.trim() || payload.name.trim()
    );

    void addDoc(collection(db, TICKETS_FALLBACK_COL), {
      kind: "enquiry_alert",
      enquiry_id: ref.id,
      customer_name: payload.name.trim(),
      customer_phone: payload.phone.trim(),
      property_title: payload.property_title || null,
      target_emails: [...ENQUIRY_NOTIFICATION_EMAILS],
      excluded_emails: ["cicadawebsolutions@gmail.com"],
      createdAt: serverTimestamp(),
      created_at: now,
    }).catch(() => null);

    return { id: ref.id, persisted: true };
  },

  async updateEnquiry(
    id: string,
    status: EnquiryStatus,
    internal_notes: string
  ): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        const idx = draft.enquiries.findIndex((e) => e.id === id);
        if (idx >= 0) {
          draft.enquiries[idx] = {
            ...draft.enquiries[idx],
            status,
            internal_notes,
            updated_at: new Date().toISOString(),
          };
        }
      });
      void adminLogs.append("ENQUIRY_UPDATED", `Enquiry ${id} -> ${status}`);
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");
    await updateDoc(doc(db, ENQUIRIES_COL, id), {
      status,
      internal_notes,
      updatedAt: serverTimestamp(),
      updated_at: new Date().toISOString(),
    });
    void adminLogs.append("ENQUIRY_UPDATED", `Enquiry ${id} -> ${status}`);
  },

  async deleteEnquiry(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.enquiries = draft.enquiries.filter((e) => e.id !== id);
      });
      void adminLogs.append("ENQUIRY_DELETED", `Deleted enquiry ${id}`);
      return;
    }
    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");
    await deleteDoc(doc(db, ENQUIRIES_COL, id));
    void adminLogs.append("ENQUIRY_DELETED", `Deleted enquiry ${id}`);
  },

  async deleteAllEnquiries(): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.enquiries = [];
      });
      void adminLogs.append("ENQUIRIES_CLEARED", "Deleted all enquiries");
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");
    const snap = await getDocs(collection(db, ENQUIRIES_COL));
    await Promise.all(
      snap.docs.map((d) => deleteDoc(doc(db, ENQUIRIES_COL, d.id)))
    );
    void adminLogs.append(
      "ENQUIRIES_CLEARED",
      `Deleted all enquiries (${snap.size} records)`
    );
  },

  async saveSettings(settings: SiteSettings): Promise<void> {
    assertNoBlobUrl(settings.logo_url, "Website logo");
    (settings.hero_images || []).forEach((u, idx) =>
      assertNoBlobUrl(u, `Hero banner #${idx + 1}`)
    );
    (settings.hero_banners || []).forEach((b, idx) =>
      assertNoBlobUrl(b.image_url, `Hero banner #${idx + 1}`)
    );

    const normalizedBanners: HeroBannerItem[] =
      settings.hero_banners && settings.hero_banners.length > 0
        ? settings.hero_banners.slice(0, 7).map((b, idx) => ({
            id: b.id || `banner-${idx + 1}`,
            image_url: b.image_url.trim(),
            caption: b.caption ?? "",
            is_active: b.is_active !== false,
            display_order: idx,
          }))
        : (settings.hero_images || DEFAULT_SITE_SETTINGS.hero_images)
            .slice(0, 7)
            .map((url, idx) => ({
              id: `banner-${idx + 1}`,
              image_url: url.trim(),
              caption: "",
              is_active: true,
              display_order: idx,
            }));

    const activeHeroImages = normalizedBanners
      .filter((b) => b.is_active && b.image_url)
      .map((b) => b.image_url);

    const effectiveHeroImages =
      activeHeroImages.length > 0
        ? activeHeroImages
        : normalizedBanners.map((b) => b.image_url).filter(Boolean);

    const finalSettings: SiteSettings = {
      ...settings,
      hero_images:
        effectiveHeroImages.length > 0
          ? effectiveHeroImages
          : DEFAULT_SITE_SETTINGS.hero_images,
      hero_banners: normalizedBanners,
    };

    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.settings = { ...finalSettings };
      });
      void adminLogs.append(
        "SETTINGS_UPDATED",
        `Hero slides: ${finalSettings.hero_images.length} active, delay: ${
          (finalSettings.hero_slide_delay_ms ?? 4800) / 1000
        }s`
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const settingsRef = doc(db, SETTINGS_COL, "global");
    const prevSnap = await getDoc(settingsRef).catch(() => null);
    const prevMediaUrls: string[] = [];
    if (prevSnap?.exists()) {
      const pd = prevSnap.data();
      if (typeof pd.logo_url === "string") prevMediaUrls.push(pd.logo_url);
      if (Array.isArray(pd.hero_images)) {
        pd.hero_images.forEach((u: unknown) => {
          if (typeof u === "string") prevMediaUrls.push(u);
        });
      }
      if (Array.isArray(pd.hero_banners)) {
        pd.hero_banners.forEach((b: { image_url?: string }) => {
          if (typeof b?.image_url === "string") prevMediaUrls.push(b.image_url);
        });
      }
    }

    await setDoc(
      settingsRef,
      {
        ...finalSettings,
        // Dual-write camelCase keys matching admin-portal system_settings/global
        siteName: finalSettings.business_name,
        contactEmail: finalSettings.email,
        contactPhone: finalSettings.phone,
        officeAddress: finalSettings.office_address,
        heroImages: finalSettings.hero_images,
        heroSlideDelayMs: finalSettings.hero_slide_delay_ms ?? 4800,
        gscSiteUrl: finalSettings.gsc_site_url ?? "",
        threadsUrl: finalSettings.threads_url ?? "",
        hidden_google_review_ids: finalSettings.hidden_google_review_ids ?? [],
        hiddenGoogleReviewIds: finalSettings.hidden_google_review_ids ?? [],
        logoUrl: finalSettings.logo_url,
        updatedAt: serverTimestamp(),
        updated_at: new Date().toISOString(),
      },
      { merge: true }
    );

    // Clean up removed hero/logo media ONLY AFTER Firestore commit succeeded
    const retainedSet = new Set([
      finalSettings.logo_url,
      ...finalSettings.hero_images,
      ...normalizedBanners.map((b) => b.image_url),
    ]);
    const removedUrls = prevMediaUrls.filter((u) => !retainedSet.has(u));
    if (removedUrls.length > 0) {
      void cleanupUnusedMediaUrls(removedUrls);
    }

    await adminLogs.append(
      "SETTINGS_UPDATED",
      `Hero slides: ${finalSettings.hero_images.length} active / ${
        normalizedBanners.length
      } total, delay: ${(finalSettings.hero_slide_delay_ms ?? 4800) / 1000}s`
    );
  },

  async clearAllStorage(): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.properties = [];
        draft.reels = [];
        draft.enquiries = [];
        draft.testimonials = [];
        draft.settings = {
          ...DEFAULT_SITE_SETTINGS,
          hero_images: ["/images/hero-villa.jpg"],
        };
      });
      await adminLogs.clearAll();
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const collectionsToWipe = [
      "media_library",
      PROPERTIES_COL,
      REELS_COL,
      BLOGS_COL,
      TICKETS_COL,
      ENQUIRIES_COL,
      TESTIMONIALS_COL,
      "site_analytics",
      "activity_logs",
    ];

    for (const colName of collectionsToWipe) {
      const snap = await getDocs(collection(db, colName)).catch(() => null);
      if (snap && !snap.empty) {
        await Promise.all(
          snap.docs.map((d) => deleteDoc(doc(db, colName, d.id)))
        );
      }
    }

    await deleteDoc(doc(db, SETTINGS_COL, "global")).catch(() => null);
    await deleteDoc(doc(db, SETTINGS_COL, "copy")).catch(() => null);
    await deleteDoc(doc(db, SETTINGS_COL, BLOGS_FALLBACK_DOC)).catch(() => null);
    await adminLogs.clearAll();
  },

  async fetchSiteCopy(): Promise<SiteCopy> {
    if (!isFirebaseConfigured) {
      return previewStore.getSnapshot().siteCopy;
    }
    const { db } = getFirebaseServices();
    if (!db) return { ...DEFAULT_SITE_COPY };
    const snap = await getDoc(doc(db, SETTINGS_COL, "copy")).catch(() => null);
    return mapFirestoreSiteCopy(snap?.exists() ? snap.data() : undefined);
  },

  async saveSiteCopy(nextCopy: SiteCopy): Promise<void> {
    const now = new Date().toISOString();
    const payload: SiteCopy = {
      ...DEFAULT_SITE_COPY,
      ...nextCopy,
      updated_at: now,
    };

    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.siteCopy = payload;
      });
      await adminLogs.append("COPY_UPDATED", "Website copy updated");
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    await setDoc(
      doc(db, SETTINGS_COL, "copy"),
      {
        ...payload,
        updatedAt: serverTimestamp(),
        updated_at: now,
      },
      { merge: true }
    );
    await adminLogs.append("COPY_UPDATED", "Website copy updated");
  },

  async saveBlog(
    input: Omit<BlogPost, "id" | "created_at" | "updated_at">,
    existingId?: string
  ): Promise<string> {
    const cleanedImages = (input.images ?? [])
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 5);
    cleanedImages.forEach((url, idx) =>
      assertNoBlobUrl(url, `Blog image #${idx + 1}`)
    );

    const now = new Date().toISOString();
    const baseSlug =
      slugify(input.slug || input.title) ||
      `blog-${Date.now().toString(36)}`;
    const cleanTitle = input.title.trim();
    const cleanContent = input.content.trim();
    const cleanExcerpt =
      input.excerpt.trim() || cleanContent.slice(0, 180).trim();
    const cleanCategory = input.category.trim() || "Development Insights";
    const cleanAuthor = input.author_name.trim() || "V.V Properties";
    const cleanSeoTitle = (input.seo_title ?? "").trim();
    const cleanSeoDescription = (input.seo_description ?? "").trim();

    if (!isFirebaseConfigured) {
      const id = existingId || `blog-${Date.now()}`;
      previewStore.mutate((draft) => {
        const prev = draft.blogs.find((b) => b.id === id);
        const publishedAt = input.is_published
          ? prev?.published_at || input.published_at || now
          : null;
        const nextBlog: BlogPost = {
          id,
          title: cleanTitle,
          slug: baseSlug,
          excerpt: cleanExcerpt,
          content: cleanContent,
          category: cleanCategory,
          author_name: cleanAuthor,
          images: cleanedImages,
          seo_title: cleanSeoTitle,
          seo_description: cleanSeoDescription,
          is_published: Boolean(input.is_published),
          is_featured: Boolean(input.is_featured),
          published_at: publishedAt,
          created_at: prev?.created_at || now,
          updated_at: now,
        };
        const idx = draft.blogs.findIndex((b) => b.id === id);
        if (idx >= 0) draft.blogs[idx] = nextBlog;
        else draft.blogs.unshift(nextBlog);
      });
      void adminLogs.append(
        existingId ? "BLOG_UPDATED" : "BLOG_CREATED",
        `${cleanTitle} (${input.is_published ? "Published" : "Draft"})`
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const nowTs = Timestamp.now();
    const targetId =
      existingId || doc(collection(db, BLOGS_COL)).id;
    let prevImages: string[] = [];
    let existingCreatedAtIso: string | undefined;
    let existingPublishedAtIso: string | null | undefined;
    let existingCreatedTs: Timestamp | undefined;
    let existingPublishedTs: Timestamp | undefined;

    if (existingId) {
      const prevSnap = await getDoc(doc(db, BLOGS_COL, existingId)).catch(
        () => null
      );
      if (prevSnap?.exists()) {
        const prevData = prevSnap.data();
        if (Array.isArray(prevData.images)) {
          prevImages = prevData.images.filter(
            (u: unknown): u is string => typeof u === "string"
          );
        }
        if (typeof prevData.created_at === "string") {
          existingCreatedAtIso = prevData.created_at;
        }
        if (typeof prevData.published_at === "string") {
          existingPublishedAtIso = prevData.published_at;
        }
        if (prevData.createdAt instanceof Timestamp) {
          existingCreatedTs = prevData.createdAt;
        }
        if (prevData.publishedAt instanceof Timestamp) {
          existingPublishedTs = prevData.publishedAt;
        }
      }
    }

    const resolvedPublishedAtIso = input.is_published
      ? existingPublishedAtIso || input.published_at || now
      : null;

    const payload: Record<string, unknown> = {
      id: targetId,
      title: cleanTitle,
      slug: baseSlug,
      excerpt: cleanExcerpt,
      content: cleanContent,
      category: cleanCategory,
      author_name: cleanAuthor,
      images: cleanedImages,
      seo_title: cleanSeoTitle,
      seo_description: cleanSeoDescription,
      is_published: Boolean(input.is_published),
      is_featured: Boolean(input.is_featured),
      published_at: resolvedPublishedAtIso,
      publishedAt: input.is_published
        ? existingPublishedTs || nowTs
        : null,
      updated_at: now,
      updatedAt: serverTimestamp(),
    };
    if (!existingId) {
      payload.created_at = now;
      payload.createdAt = serverTimestamp();
    }

    let writtenPrimary = false;
    try {
      await setDoc(doc(db, BLOGS_COL, targetId), payload, { merge: true });
      writtenPrimary = true;
    } catch {
      // Fallback store inside system_settings/blogs_store for environments with legacy rules
    }

    if (!writtenPrimary) {
      const storeRef = doc(db, SETTINGS_COL, BLOGS_FALLBACK_DOC);
      const storeSnap = await getDoc(storeRef).catch(() => null);
      const existingItems =
        storeSnap?.exists() && Array.isArray(storeSnap.data().items)
          ? (storeSnap.data().items as Array<Record<string, unknown>>)
          : [];
      const idx = existingItems.findIndex((item) => String(item.id) === targetId);
      const existingItem = idx >= 0 ? existingItems[idx] : undefined;
      if (existingItem && Array.isArray(existingItem.images)) {
        prevImages = (existingItem.images as unknown[]).filter(
          (u): u is string => typeof u === "string"
        );
      }
      const fallbackCreatedAtIso =
        existingCreatedAtIso ||
        (typeof existingItem?.created_at === "string"
          ? existingItem.created_at
          : now);
      const fallbackCreatedTs =
        existingCreatedTs ||
        (existingItem?.createdAt instanceof Timestamp
          ? existingItem.createdAt
          : nowTs);
      const fallbackPublishedIso = input.is_published
        ? existingPublishedAtIso ||
          (typeof existingItem?.published_at === "string"
            ? existingItem.published_at
            : null) ||
          input.published_at ||
          now
        : null;
      const fallbackPublishedTs = input.is_published
        ? existingPublishedTs ||
          (existingItem?.publishedAt instanceof Timestamp
            ? existingItem.publishedAt
            : nowTs)
        : null;

      // Firestore does not allow serverTimestamp() inside arrays; use concrete Timestamp.now().
      const fallbackItem: Record<string, unknown> = {
        ...(existingItem ? existingItem : {}),
        id: targetId,
        title: cleanTitle,
        slug: baseSlug,
        excerpt: cleanExcerpt,
        content: cleanContent,
        category: cleanCategory,
        author_name: cleanAuthor,
        images: cleanedImages,
        seo_title: cleanSeoTitle,
        seo_description: cleanSeoDescription,
        is_published: Boolean(input.is_published),
        is_featured: Boolean(input.is_featured),
        published_at: fallbackPublishedIso,
        publishedAt: fallbackPublishedTs,
        created_at: fallbackCreatedAtIso,
        createdAt: fallbackCreatedTs,
        updated_at: now,
        updatedAt: nowTs,
      };
      const nextItems =
        idx >= 0
          ? existingItems.map((it, i) => (i === idx ? fallbackItem : it))
          : [fallbackItem, ...existingItems];
      await setDoc(
        storeRef,
        { items: nextItems, updated_at: now, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }

    const removed = prevImages.filter((u) => !cleanedImages.includes(u));
    if (removed.length > 0) {
      await cleanupUnusedMediaUrls(removed);
    }

    void adminLogs.append(
      existingId ? "BLOG_UPDATED" : "BLOG_CREATED",
      `${cleanTitle} (${input.is_published ? "Published" : "Draft"})`
    );
    return targetId;
  },

  async deleteBlog(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.blogs = draft.blogs.filter((b) => b.id !== id);
      });
      void adminLogs.append("BLOG_DELETED", `Deleted blog ${id}`);
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const oldUrls: string[] = [];
    const primaryRef = doc(db, BLOGS_COL, id);
    const primarySnap = await getDoc(primaryRef).catch(() => null);
    if (primarySnap?.exists() && Array.isArray(primarySnap.data().images)) {
      primarySnap.data().images.forEach((u: unknown) => {
        if (typeof u === "string") oldUrls.push(u);
      });
    }
    await deleteDoc(primaryRef).catch(() => null);

    const storeRef = doc(db, SETTINGS_COL, BLOGS_FALLBACK_DOC);
    const storeSnap = await getDoc(storeRef).catch(() => null);
    if (storeSnap?.exists() && Array.isArray(storeSnap.data().items)) {
      const items = storeSnap.data().items as Array<Record<string, unknown>>;
      const target = items.find((it) => String(it.id) === id);
      if (target && Array.isArray(target.images)) {
        target.images.forEach((u) => {
          if (typeof u === "string") oldUrls.push(u);
        });
      }
      const nextItems = items.filter((it) => String(it.id) !== id);
      if (nextItems.length !== items.length) {
        await setDoc(
          storeRef,
          {
            items: nextItems,
            updated_at: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }

    void adminLogs.append("BLOG_DELETED", `Deleted blog ${id}`);
    if (oldUrls.length > 0) {
      await cleanupUnusedMediaUrls(Array.from(new Set(oldUrls)));
    }
  },

  async saveTicket(input: {
    title: string;
    description: string;
    priority: TicketPriority;
    created_by_email: string;
    attachments?: TicketAttachment[];
  }): Promise<string> {
    const normalizedAttachments: TicketAttachment[] = (input.attachments ?? [])
      .filter((att) => att && typeof att.url === "string" && att.url.trim().length > 0)
      .slice(0, 5)
      .map((att) => {
        assertNoBlobUrl(att.url, "Ticket attachment");
        return {
          id: att.id,
          name: att.name,
          url: att.url,
          mimeType: att.mimeType,
          sizeBytes: att.sizeBytes,
        };
      });

    const now = new Date().toISOString();
    if (!isFirebaseConfigured) {
      const id = `tkt-${Date.now()}`;
      previewStore.mutate((draft) => {
        draft.tickets.unshift({
          id,
          title: input.title.trim(),
          description: input.description.trim(),
          priority: input.priority,
          status: "Open",
          created_by_email: input.created_by_email,
          developer_notes: "",
          attachments: normalizedAttachments,
          created_at: now,
          updated_at: now,
        });
      });
      void adminLogs.append(
        "TICKET_CREATED",
        `${input.title.trim()} (${input.priority})`
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const payload = {
      title: input.title.trim(),
      description: input.description.trim(),
      priority: input.priority,
      status: "Open" as TicketStatus,
      created_by_email: input.created_by_email,
      developer_notes: "",
      attachments: normalizedAttachments,
      created_at: now,
      updated_at: now,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const ref = await addDoc(collection(db, TICKETS_COL), payload);
      void adminLogs.append(
        "TICKET_CREATED",
        `${input.title.trim()} (${input.priority})`
      );
      return ref.id;
    } catch {
      const ref = await addDoc(collection(db, TICKETS_FALLBACK_COL), {
        ...payload,
        kind: TICKET_FALLBACK_KIND,
      });
      void adminLogs.append(
        "TICKET_CREATED",
        `${input.title.trim()} (${input.priority})`
      );
      return ref.id;
    }
  },

  async updateTicket(
    id: string,
    updates: {
      status?: TicketStatus;
      priority?: TicketPriority;
      developer_notes?: string;
    }
  ): Promise<void> {
    const now = new Date().toISOString();
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        const idx = draft.tickets.findIndex((t) => t.id === id);
        if (idx >= 0) {
          draft.tickets[idx] = {
            ...draft.tickets[idx],
            ...updates,
            updated_at: now,
          };
        }
      });
      void adminLogs.append(
        "TICKET_UPDATED",
        `Ticket ${id}${updates.status ? ` -> ${updates.status}` : ""}`
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const patch = {
      ...updates,
      updated_at: now,
      updatedAt: serverTimestamp(),
    };

    const primaryRef = doc(db, TICKETS_COL, id);
    const primarySnap = await getDoc(primaryRef).catch(() => null);
    if (primarySnap?.exists()) {
      await updateDoc(primaryRef, patch);
    } else {
      await updateDoc(doc(db, TICKETS_FALLBACK_COL, id), patch);
    }
    void adminLogs.append(
      "TICKET_UPDATED",
      `Ticket ${id}${updates.status ? ` -> ${updates.status}` : ""}`
    );
  },

  async deleteTicket(id: string): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.tickets = draft.tickets.filter((t) => t.id !== id);
      });
      void adminLogs.append("TICKET_DELETED", `Deleted ticket ${id}`);
      return;
    }
    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    const oldUrls: string[] = [];
    const collectAttachmentUrls = (data?: DocumentData) => {
      if (Array.isArray(data?.attachments)) {
        data.attachments.forEach((att: { url?: string }) => {
          if (typeof att?.url === "string" && att.url.trim()) {
            oldUrls.push(att.url.trim());
          }
        });
      }
    };

    const [primarySnap, fallbackSnap] = await Promise.all([
      getDoc(doc(db, TICKETS_COL, id)).catch(() => null),
      getDoc(doc(db, TICKETS_FALLBACK_COL, id)).catch(() => null),
    ]);
    if (primarySnap?.exists()) collectAttachmentUrls(primarySnap.data());
    if (fallbackSnap?.exists()) collectAttachmentUrls(fallbackSnap.data());

    await deleteDoc(doc(db, TICKETS_COL, id)).catch(() => null);
    await deleteDoc(doc(db, TICKETS_FALLBACK_COL, id)).catch(() => null);
    void adminLogs.append("TICKET_DELETED", `Deleted ticket ${id}`);
    if (oldUrls.length > 0) {
      await cleanupUnusedMediaUrls(Array.from(new Set(oldUrls)));
    }
  },
};

void DEMO_BLOGS;
