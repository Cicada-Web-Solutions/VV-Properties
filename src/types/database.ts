export type PropertyType =
  | "Residential Plot"
  | "House"
  | "Villa"
  | "Apartment"
  | "Commercial Property"
  | "Farmland"
  | "Agricultural Land"
  | "Other";

export type AvailabilityStatus =
  | "Ongoing"
  | "Sold Out"
  | "Prelaunch"
  | "Upcoming";

export function normalizeAvailabilityStatus(
  raw: unknown,
  fallbackStatus?: unknown
): AvailabilityStatus {
  const canonical = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (canonical === "ongoing" || canonical === "available" || canonical === "active") {
    return "Ongoing";
  }
  if (
    canonical === "sold_out" ||
    canonical === "sold" ||
    canonical === "booked" ||
    canonical === "inactive"
  ) {
    return "Sold Out";
  }
  if (canonical === "prelaunch" || canonical === "pre_launch") {
    return "Prelaunch";
  }
  if (canonical === "upcoming") {
    return "Upcoming";
  }

  if (fallbackStatus !== undefined) {
    const fb = String(fallbackStatus ?? "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    if (fb === "sold_out" || fb === "sold" || fb === "booked" || fb === "inactive") {
      return "Sold Out";
    }
    if (fb === "prelaunch" || fb === "pre_launch") {
      return "Prelaunch";
    }
    if (fb === "upcoming") {
      return "Upcoming";
    }
  }

  return "Ongoing";
}

export function isPropertyPubliclyVisible(
  property: Pick<Property, "is_published" | "availability_status">
): boolean {
  return (
    property.is_published === true &&
    normalizeAvailabilityStatus(property.availability_status) !== "Sold Out"
  );
}

export type ReelCategory =
  | "Property Tour"
  | "Site Walkthrough"
  | "Customer Testimonial"
  | "Location Highlight"
  | "Latest Update";

export type ReelSourceType = "instagram" | "hosted_video" | "uploaded_video";

export type EnquiryStatus = "New" | "Contacted" | "Qualified" | "Closed";

export type AdminRole = "super_admin" | "admin";

export interface PropertyImage {
  id: string;
  property_id: string;
  image_url: string;
  alt_text: string;
  is_cover: boolean;
  display_order: number;
  created_at?: string;
}

export type PropertyVideoSourceType = "youtube" | "instagram" | "url" | "uploaded";

export interface PropertyVideo {
  id: string;
  title: string;
  url: string;
  source_type: PropertyVideoSourceType;
  display_order?: number;
}

export interface Property {
  id: string;
  title: string;
  slug: string;
  description: string;
  short_description: string;
  property_type: PropertyType;
  location: string;
  micro_location: string | null;
  price: number | null;
  price_label: string | null;
  price_on_request: boolean;
  area_value: number | null;
  area_unit: string;
  plot_dimensions: string | null;
  availability_status: AvailabilityStatus;
  is_featured: boolean;
  is_published: boolean;
  amenities: string[];
  nearby_landmarks: string[];
  approval_details: string | null;
  map_url: string | null;
  latitude: number | null;
  longitude: number | null;
  cover_image_url: string | null;
  images?: PropertyImage[];
  videos?: PropertyVideo[];
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author_name: string;
  images: string[];
  seo_title?: string;
  seo_description?: string;
  is_published: boolean;
  is_featured: boolean;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";
export type TicketStatus = "Open" | "In Progress" | "Closed";

export interface TicketAttachment {
  id: string;
  name: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SupportTicket {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  created_by_email: string;
  developer_notes?: string;
  attachments?: TicketAttachment[];
  created_at: string;
  updated_at: string;
}

export interface ServiceCardCopy {
  slug: string;
  index: string;
  title: string;
  shortTitle: string;
  tagline: string;
  summary: string;
  deliverables: string[];
}

export interface TextCardCopy {
  title: string;
  subtitle: string;
  detail?: string;
}

export interface SiteCopy {
  // Global Navbar & Footer
  nav_home: string;
  nav_about: string;
  nav_projects: string;
  nav_services: string;
  nav_blogs: string;
  nav_enquire_cta: string;
  footer_headline: string;
  footer_cta_button: string;
  footer_about: string;
  footer_pages_heading: string;
  footer_projects_heading: string;
  footer_locations_heading: string;
  footer_office_heading: string;
  footer_copyright_suffix: string;
  footer_region_label: string;

  // Home Page
  hero_badge: string;
  hero_title_line1: string;
  hero_title_line2: string;
  hero_subtitle: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  hero_location_pill: string;
  hero_rating_text: string;
  hero_reviews_link_label: string;
  hero_watch_tours_label: string;
  reels_tag: string;
  reels_title: string;
  reels_subtitle: string;
  reels_instagram_cta: string;
  intro_tag: string;
  intro_title: string;
  intro_lead: string;
  intro_body: string;
  intro_focus_label: string;
  intro_focus_value: string;
  intro_hours_label: string;
  intro_hours_value: string;
  intro_cta_button: string;
  services_tag: string;
  services_title: string;
  services_subtitle: string;
  services_all_cta: string;
  featured_tag: string;
  featured_title: string;
  featured_view_all_cta: string;
  why_tag: string;
  why_title: string;
  why_subtitle: string;
  why_pillars: TextCardCopy[];
  categories_tag: string;
  categories_title: string;
  categories_subtitle: string;
  category_cards: TextCardCopy[];
  cta_tag: string;
  cta_title: string;
  cta_subtitle: string;
  cta_button: string;
  testimonials_tag: string;
  testimonials_title: string;
  testimonials_google_cta: string;
  contact_tag: string;
  contact_title: string;
  contact_subtitle: string;

  // About Us Page
  about_tag: string;
  about_title_line1: string;
  about_title_line2: string;
  about_subtitle: string;
  about_presence_label: string;
  about_presence_heading: string;
  about_story_heading: string;
  about_story_p1: string;
  about_story_p2: string;
  about_how_tag: string;
  about_how_title: string;
  about_principles: TextCardCopy[];

  // Services Page & Cards (all 6 service cards)
  services_page_tag: string;
  services_page_title_line1: string;
  services_page_title_line2: string;
  services_page_subtitle: string;
  services_sectors_tag: string;
  services_sectors_title: string;
  services_sectors_cta_text: string;
  services_sectors_cta_button: string;
  service_cards: ServiceCardCopy[];
  asset_sectors: TextCardCopy[];

  // Properties & Reels Pages
  properties_tag: string;
  properties_title_line1: string;
  properties_title_line2: string;
  properties_subtitle: string;

  // Blogs Page
  blogs_tag: string;
  blogs_title_line1: string;
  blogs_title_line2: string;
  blogs_subtitle: string;
  blogs_empty_title: string;
  blogs_empty_subtitle: string;

  // Contact Page
  contact_page_tag: string;
  contact_page_title_line1: string;
  contact_page_title_line2: string;
  contact_page_subtitle: string;
  contact_form_heading: string;
  contact_form_subtitle: string;

  // SEO
  seo_title: string;
  seo_description: string;
  updated_at?: string;
}

export interface Reel {
  id: string;
  title: string;
  description: string;
  category: ReelCategory;
  location: string | null;
  source_type: ReelSourceType;
  instagram_url: string | null;
  video_url: string | null;
  thumbnail_url: string;
  duration_label: string | null;
  display_order: number;
  is_published: boolean;
  property_id: string | null;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_role: string;
  location: string;
  quote: string;
  rating: number;
  avatar_url: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface HeroBannerItem {
  id: string;
  image_url: string;
  caption?: string;
  is_active: boolean;
  display_order: number;
}

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  property_id: string | null;
  property_title: string | null;
  interested_property_type: string | null;
  preferred_location: string | null;
  budget_range: string | null;
  message: string;
  status: EnquiryStatus;
  internal_notes: string;
  source_page: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  business_name: string;
  logo_url: string;
  hero_images: string[];
  hero_banners?: HeroBannerItem[];
  hero_slide_delay_ms?: number;
  phone: string;
  whatsapp_number: string;
  email: string;
  office_address: string;
  business_hours: string;
  google_business_url: string;
  google_place_id: string;
  google_maps_embed_url: string;
  hidden_google_review_ids?: string[];
  gsc_site_url?: string;
  instagram_url: string;
  instagram_handle: string;
  facebook_url: string;
  youtube_url: string;
  threads_url: string;
  linkedin_url: string;
  x_url: string;
  updated_at?: string;
}

export interface AdminTeamMember {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: AdminRole;
  photoUrl: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PropertyFilterParams {
  search?: string;
  location?: string;
  propertyType?: string;
  propertyTypes?: PropertyType[];
  minPrice?: number;
  maxPrice?: number;
  budgetRange?: string;
  availability?: string;
  featuredOnly?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "featured";
  page?: number;
  pageSize?: number;
}

export const PROPERTY_TYPES: PropertyType[] = [
  "Residential Plot",
  "House",
  "Villa",
  "Apartment",
  "Commercial Property",
  "Farmland",
  "Agricultural Land",
  "Other",
];

export const AVAILABILITY_STATUSES: AvailabilityStatus[] = [
  "Ongoing",
  "Sold Out",
  "Prelaunch",
  "Upcoming",
];

export const TICKET_PRIORITIES: TicketPriority[] = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

export const TICKET_STATUSES: TicketStatus[] = [
  "Open",
  "In Progress",
  "Closed",
];

export const ENQUIRY_NOTIFICATION_EMAILS = [
  "paulvictor5233@gmail.com",
  "sarnknth16@gmail.com",
] as const;

export const PRESET_AMENITIES: string[] = [
  "Blacktop Roads",
  "24/7 Security",
  "Street Lights",
  "Gated Community",
  "Compound Wall",
  "Water Connection",
  "EB Power Supply",
  "Tree-Lined Avenues",
  "Children's Play Area",
  "Covered Parking",
  "Rainwater Harvesting",
  "Underground Drainage",
];

export const REEL_CATEGORIES: ReelCategory[] = [
  "Property Tour",
  "Site Walkthrough",
  "Customer Testimonial",
  "Location Highlight",
  "Latest Update",
];

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Closed",
];

export const BUDGET_RANGES = [
  { label: "All Budgets", value: "", min: undefined, max: undefined },
  { label: "Less than ₹1 Lakh", value: "under-1l", min: 0, max: 100000 },
  { label: "₹1 Lakh – ₹3 Lakhs", value: "1l-3l", min: 100000, max: 300000 },
  { label: "₹3 Lakhs – ₹5 Lakhs", value: "3l-5l", min: 300000, max: 500000 },
  { label: "₹5 Lakhs – ₹10 Lakhs", value: "5l-10l", min: 500000, max: 1000000 },
  { label: "₹10 Lakhs – ₹25 Lakhs", value: "10l-25l", min: 1000000, max: 2500000 },
  { label: "₹25 Lakhs – ₹50 Lakhs", value: "25l-50l", min: 2500000, max: 5000000 },
] as const;
