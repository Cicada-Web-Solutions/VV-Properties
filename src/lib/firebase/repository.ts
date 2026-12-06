import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import { adminLogs } from "./logs";
import { previewStore } from "./previewStore";
import {
  DEFAULT_SITE_SETTINGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "@/lib/data/demo-data";
import { slugify } from "@/lib/utils/format";
import type {
  AvailabilityStatus,
  Enquiry,
  EnquiryStatus,
  Property,
  PropertyImage,
  PropertyType,
  Reel,
  ReelCategory,
  ReelSourceType,
  SiteSettings,
} from "@/types/database";

const PROPERTIES_COL = "properties";
const REELS_COL = "reels";
const ENQUIRIES_COL = "enquiries";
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

function mapStatusFromFirestore(data: DocumentData): {
  availability: AvailabilityStatus;
  published: boolean;
} {
  if (data.availability_status) {
    return {
      availability: data.availability_status as AvailabilityStatus,
      published: data.is_published ?? data.status !== "draft",
    };
  }
  const st = String(data.status || "active").toLowerCase();
  if (st === "sold") return { availability: "Sold", published: false };
  if (st === "inactive") return { availability: "Booked", published: false };
  if (st === "draft") return { availability: "Available", published: false };
  return { availability: "Available", published: true };
}

export function mapFirestoreProperty(id: string, data: DocumentData): Property {
  const { availability, published } = mapStatusFromFirestore(data);

  // Support both root website fields and admin-portal `media[]` + `location{}` shapes
  const mediaList: PropertyImage[] = Array.isArray(data.media)
    ? data.media.map((m: DocumentData, idx: number) => ({
        id: m.mediaId || `${id}-media-${idx}`,
        property_id: id,
        image_url: m.url || "",
        alt_text: m.name || data.title || "",
        is_cover: Boolean(m.isPrimary),
        display_order: idx,
      }))
    : Array.isArray(data.images)
    ? data.images
    : [];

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
    price: data.price !== undefined && data.price !== null ? Number(data.price) : null,
    price_label: data.price_label || data.priceDisplay || null,
    price_on_request: Boolean(data.price_on_request ?? !data.price),
    area_value: areaVal !== null && areaVal !== undefined ? Number(areaVal) : null,
    area_unit: data.area_unit || data.typeDetails?.areaUnit || "sq ft",
    plot_dimensions:
      data.plot_dimensions || data.typeDetails?.plotDimensions || null,
    availability_status: availability,
    is_featured: Boolean(data.is_featured ?? data.featured),
    is_published: published,
    amenities: Array.isArray(data.amenities) ? data.amenities : [],
    nearby_landmarks: nearbyLandmarks,
    approval_details:
      data.approval_details || data.typeDetails?.approvalType || data.legalInfo || null,
    map_url: data.map_url || null,
    latitude: data.latitude ?? data.location?.geo?.latitude ?? null,
    longitude: data.longitude ?? data.location?.geo?.longitude ?? null,
    cover_image_url: coverUrl,
    images: mediaList,
    is_demo: Boolean(data.is_demo ?? data.isDemo),
    created_at: toIsoDate(data.created_at || data.createdAt),
    updated_at: toIsoDate(data.updated_at || data.updatedAt),
  };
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

export function mapFirestoreEnquiry(id: string, data: DocumentData): Enquiry {
  const statusMap: Record<string, EnquiryStatus> = {
    new: "New",
    contacted: "Contacted",
    qualified: "Qualified",
    site_visit: "Qualified",
    negotiation: "Qualified",
    converted: "Closed",
    lost: "Closed",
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

export function mapFirestoreSettings(data?: DocumentData): SiteSettings {
  if (!data) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    business_name:
      data.business_name || data.siteName || DEFAULT_SITE_SETTINGS.business_name,
    logo_url: data.logo_url || data.logoUrl || DEFAULT_SITE_SETTINGS.logo_url,
    hero_images:
      Array.isArray(data.hero_images) && data.hero_images.length > 0
        ? data.hero_images
        : Array.isArray(data.heroImages) && data.heroImages.length > 0
        ? data.heroImages
        : DEFAULT_SITE_SETTINGS.hero_images,
    hero_slide_delay_ms:
      typeof data.hero_slide_delay_ms === "number"
        ? data.hero_slide_delay_ms
        : typeof data.heroSlideDelayMs === "number"
        ? data.heroSlideDelayMs
        : DEFAULT_SITE_SETTINGS.hero_slide_delay_ms ?? 4800,
    phone: data.phone ?? data.contactPhone ?? DEFAULT_SITE_SETTINGS.phone,
    whatsapp_number:
      data.whatsapp_number ??
      data.whatsappNumber ??
      DEFAULT_SITE_SETTINGS.whatsapp_number,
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
    gsc_site_url:
      data.gsc_site_url ||
      data.gscSiteUrl ||
      DEFAULT_SITE_SETTINGS.gsc_site_url,
    instagram_url:
      data.instagram_url ?? data.instagramUrl ?? DEFAULT_SITE_SETTINGS.instagram_url,
    instagram_handle:
      data.instagram_handle ??
      data.instagramHandle ??
      DEFAULT_SITE_SETTINGS.instagram_handle,
    facebook_url:
      data.facebook_url ?? data.facebookUrl ?? DEFAULT_SITE_SETTINGS.facebook_url,
    youtube_url:
      data.youtube_url ?? data.youtubeUrl ?? DEFAULT_SITE_SETTINGS.youtube_url,
    linkedin_url:
      data.linkedin_url ?? data.linkedinUrl ?? DEFAULT_SITE_SETTINGS.linkedin_url,
    x_url: data.x_url ?? data.xUrl ?? DEFAULT_SITE_SETTINGS.x_url,
  };
}

export const firebaseRepo = {
  async fetchAllAdminData(): Promise<{
    properties: Property[];
    reels: Reel[];
    enquiries: Enquiry[];
    settings: SiteSettings;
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
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code.includes("permission-denied")) {
        permissionDenied = true;
      }
      return null;
    };

    const [propsSnap, reelsSnap, enqSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, PROPERTIES_COL), orderBy("createdAt", "desc")))
        .catch(() => getDocs(collection(db, PROPERTIES_COL)))
        .catch(handleErr),
      getDocs(query(collection(db, REELS_COL), orderBy("display_order", "asc")))
        .catch(() => getDocs(collection(db, REELS_COL)))
        .catch(handleErr),
      getDocs(query(collection(db, ENQUIRIES_COL), orderBy("createdAt", "desc")))
        .catch(() => getDocs(collection(db, ENQUIRIES_COL)))
        .catch(handleErr),
      getDoc(doc(db, SETTINGS_COL, "global")).catch(handleErr),
    ]);

    return {
      properties: propsSnap
        ? propsSnap.docs.map((d) => mapFirestoreProperty(d.id, d.data()))
        : [],
      reels: reelsSnap
        ? reelsSnap.docs.map((d) => mapFirestoreReel(d.id, d.data()))
        : [],
      enquiries: enqSnap
        ? enqSnap.docs.map((d) => mapFirestoreEnquiry(d.id, d.data()))
        : [],
      settings: mapFirestoreSettings(
        settingsSnap && settingsSnap.exists() ? settingsSnap.data() : undefined
      ),
      mode: "live",
      permissionDenied,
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
    const coverUrl =
      gallery.find((g) => g.is_cover)?.image_url ||
      gallery[0]?.image_url ||
      input.cover_image_url ||
      "/images/villa-duplex.jpg";

    const mappedImages: PropertyImage[] = gallery.map((g, idx) => ({
      id: `img-${Date.now()}-${idx}`,
      property_id: existingId || "pending",
      image_url: g.image_url,
      alt_text: g.alt_text || input.title,
      is_cover: Boolean(g.is_cover),
      display_order: idx,
    }));

    if (!isFirebaseConfigured) {
      const id = existingId || `prop-${Date.now()}`;
      const now = new Date().toISOString();
      previewStore.mutate((draft) => {
        const nextProp: Property = {
          ...input,
          id,
          cover_image_url: coverUrl,
          images: mappedImages.map((m) => ({ ...m, property_id: id })),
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

    const firestoreStatus = !input.is_published
      ? "draft"
      : input.availability_status === "Sold"
      ? "sold"
      : input.availability_status === "Booked"
      ? "inactive"
      : "active";

    const { galleryImages: _ignoredGallery, ...cleanInput } = input;
    void _ignoredGallery;

    const docPayload = {
      ...cleanInput,
      is_demo: Boolean(input.is_demo),
      images: mappedImages.map((m, idx) => ({
        id: m.id,
        property_id: existingId || "pending",
        image_url: m.image_url,
        alt_text: m.alt_text,
        is_cover: m.is_cover,
        display_order: idx,
      })),
      cover_image_url: coverUrl,
      // Dual-write fields compatible with team's admin-portal schema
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
      updated_at: new Date().toISOString(),
    };

    if (existingId) {
      await updateDoc(doc(db, PROPERTIES_COL, existingId), docPayload);
      void adminLogs.append(
        "PROPERTY_UPDATED",
        `${input.title} (${input.property_type}, ${input.is_published ? "Published" : "Draft"})`
      );
      return existingId;
    }

    const created = await addDoc(collection(db, PROPERTIES_COL), {
      ...docPayload,
      viewsCount: 0,
      createdAt: serverTimestamp(),
      created_at: new Date().toISOString(),
    });
    void adminLogs.append(
      "PROPERTY_CREATED",
      `${input.title} (${input.property_type}, id: ${created.id})`
    );
    return created.id;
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
    await deleteDoc(doc(db, PROPERTIES_COL, id));
    void adminLogs.append("PROPERTY_DELETED", `Deleted property ID ${id}`);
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
      ? (snap.data().availability_status as AvailabilityStatus | undefined)
      : "Available";

    const nextStatus = !isPublished
      ? "draft"
      : currentAvail === "Sold"
      ? "sold"
      : currentAvail === "Booked"
      ? "inactive"
      : "active";

    await updateDoc(doc(db, PROPERTIES_COL, id), {
      is_published: isPublished,
      status: nextStatus,
      updatedAt: serverTimestamp(),
      updated_at: new Date().toISOString(),
    });
    void adminLogs.append(
      isPublished ? "PROPERTY_PUBLISHED" : "PROPERTY_UNPUBLISHED",
      `Property ${snap.exists() ? String(snap.data().title || id) : id}`
    );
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
      await updateDoc(doc(db, REELS_COL, existingId), {
        ...cleanReelInput,
        updatedAt: serverTimestamp(),
        updated_at: new Date().toISOString(),
      });
      void adminLogs.append("REEL_UPDATED", `${input.title} (${input.category})`);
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
    await deleteDoc(doc(db, REELS_COL, id));
    void adminLogs.append("REEL_DELETED", `Deleted reel ID ${id}`);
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
      name: payload.name,
      phone: payload.phone,
      email: payload.email || "",
      propertyId: payload.property_id || "",
      propertyTitle: payload.property_title || "",
      categoryName: payload.interested_property_type || "",
      preferredLocation: payload.preferred_location || "",
      budgetDisplay: payload.budget_range || "",
      customerDetails: {
        name: payload.name,
        email: payload.email || "",
        phone: payload.phone,
      },
      message: payload.message || "",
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
      `${payload.name} (${payload.phone})${payload.property_title ? ` re: ${payload.property_title}` : ""}`,
      payload.email || payload.name
    );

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
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, ENQUIRIES_COL, d.id))));
    void adminLogs.append(
      "ENQUIRIES_CLEARED",
      `Deleted all enquiries (${snap.size} records)`
    );
  },

  async saveSettings(settings: SiteSettings): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.settings = { ...settings };
      });
      void adminLogs.append(
        "SETTINGS_UPDATED",
        `Hero slides: ${settings.hero_images?.length ?? 0}, delay: ${(settings.hero_slide_delay_ms ?? 4800) / 1000}s`
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error("Firestore is not configured.");

    await setDoc(
      doc(db, SETTINGS_COL, "global"),
      {
        ...settings,
        // Dual-write camelCase keys matching team's admin-portal system_settings/global
        siteName: settings.business_name,
        contactEmail: settings.email,
        contactPhone: settings.phone,
        officeAddress: settings.office_address,
        heroImages: settings.hero_images,
        heroSlideDelayMs: settings.hero_slide_delay_ms ?? 4800,
        gscSiteUrl: settings.gsc_site_url ?? "",
        logoUrl: settings.logo_url,
        updatedAt: serverTimestamp(),
        updated_at: new Date().toISOString(),
      },
      { merge: true }
    );
    await adminLogs.append(
      "SETTINGS_UPDATED",
      `Hero slides: ${settings.hero_images?.length ?? 0}, delay: ${(settings.hero_slide_delay_ms ?? 4800) / 1000}s`
    );
  },

  async clearAllStorage(): Promise<void> {
    if (!isFirebaseConfigured) {
      previewStore.mutate((draft) => {
        draft.properties = [];
        draft.reels = [];
        draft.enquiries = [];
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
      ENQUIRIES_COL,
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
    await adminLogs.clearAll();
  },
};
