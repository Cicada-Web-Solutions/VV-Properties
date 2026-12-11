export type PropertyType =
  | "Residential Plot"
  | "House"
  | "Villa"
  | "Apartment"
  | "Commercial Property"
  | "Farmland"
  | "Agricultural Land"
  | "Other";

export type AvailabilityStatus = "Available" | "Booked" | "Sold";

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
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";
export type TicketStatus = "Open" | "In Progress" | "Closed";

export interface SupportTicket {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  created_by_email: string;
  developer_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SiteCopy {
  hero_badge: string;
  hero_title_line1: string;
  hero_title_line2: string;
  hero_subtitle: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  hero_location_pill: string;
  reels_tag: string;
  reels_title: string;
  reels_subtitle: string;
  intro_tag: string;
  intro_title: string;
  intro_lead: string;
  intro_body: string;
  services_tag: string;
  services_title: string;
  services_subtitle: string;
  featured_tag: string;
  featured_title: string;
  why_tag: string;
  why_title: string;
  why_subtitle: string;
  categories_tag: string;
  categories_title: string;
  categories_subtitle: string;
  cta_tag: string;
  cta_title: string;
  cta_subtitle: string;
  cta_button: string;
  testimonials_tag: string;
  testimonials_title: string;
  contact_tag: string;
  contact_title: string;
  contact_subtitle: string;
  footer_headline: string;
  footer_about: string;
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
  "Available",
  "Booked",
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
