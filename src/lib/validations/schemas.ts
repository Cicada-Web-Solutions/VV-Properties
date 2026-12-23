import { z } from "zod";
import {
  ENQUIRY_STATUSES,
  PROPERTY_TYPES,
  REEL_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/types/database";

const safePersistentUrl = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (val) => !val.toLowerCase().startsWith("blob:"),
    "Temporary browser blob: URLs cannot be saved. Upload the image first."
  );

export const enquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(120, "Name is too long."),
  phone: z
    .string()
    .trim()
    .min(8, "Please enter a valid phone or WhatsApp number.")
    .max(20, "Phone number is too long."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  property_id: z.string().optional().nullable(),
  property_title: z.string().max(200).optional().nullable(),
  interested_property_type: z.string().max(100).optional().nullable(),
  preferred_location: z.string().max(120).optional().nullable(),
  budget_range: z.string().max(80).optional().nullable(),
  message: z
    .string()
    .trim()
    .max(2000, "Message must be under 2000 characters.")
    .default(""),
  source_page: z.string().max(200).optional().nullable(),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;

export const propertySchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(180),
  slug: z
    .string()
    .trim()
    .min(3, "Slug is required.")
    .max(200)
    .regex(
      /^[a-z0-9-]+$/,
      "Slug may only contain lowercase letters, numbers, and hyphens."
    ),
  short_description: z.string().trim().max(320).default(""),
  description: z.string().trim().min(10, "Description is required.").max(10000),
  property_type: z.enum(PROPERTY_TYPES as [string, ...string[]]),
  location: z.string().trim().min(2, "Location is required.").max(120),
  micro_location: z.string().trim().max(120).optional().nullable(),
  price: z.coerce.number().min(0).optional().nullable(),
  price_label: z.string().trim().max(80).optional().nullable(),
  price_on_request: z.boolean().default(false),
  area_value: z.coerce.number().min(0).optional().nullable(),
  area_unit: z.string().trim().min(1).max(30).default("sq ft"),
  plot_dimensions: z.string().trim().max(80).optional().nullable(),
  availability_status: z
    .enum(["Ongoing", "Sold Out", "Prelaunch", "Upcoming"])
    .default("Ongoing"),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
  amenities: z.array(z.string().trim().min(1)).default([]),
  nearby_landmarks: z.array(z.string().trim().min(1)).default([]),
  approval_details: z.string().trim().max(500).optional().nullable(),
  map_url: z.string().trim().max(500).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  cover_image_url: safePersistentUrl.optional().nullable(),
});

export type PropertyInput = z.infer<typeof propertySchema>;

export const reelSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(160),
  description: z.string().trim().max(600).default(""),
  category: z.enum(REEL_CATEGORIES as [string, ...string[]]),
  location: z.string().trim().max(120).optional().nullable(),
  source_type: z.enum(["instagram", "hosted_video", "uploaded_video"]),
  instagram_url: z.string().trim().max(500).optional().nullable(),
  video_url: safePersistentUrl.optional().nullable(),
  thumbnail_url: safePersistentUrl.min(1, "Thumbnail image is required."),
  duration_label: z.string().trim().max(24).optional().nullable(),
  display_order: z.coerce.number().int().min(0).default(0),
  is_published: z.boolean().default(true),
  property_id: z.string().optional().nullable(),
});

export type ReelInput = z.infer<typeof reelSchema>;

export const testimonialSchema = z.object({
  author_name: z.string().trim().min(2, "Customer name is required.").max(120),
  author_role: z.string().trim().max(120).default("Verified Buyer"),
  location: z.string().trim().max(120).default("Coimbatore"),
  quote: z
    .string()
    .trim()
    .min(10, "Testimonial text must be at least 10 characters.")
    .max(1500),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  avatar_url: safePersistentUrl.optional().nullable(),
  is_published: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export type TestimonialInput = z.infer<typeof testimonialSchema>;

export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES as [string, ...string[]]),
  internal_notes: z.string().max(4000).default(""),
});

export const siteSettingsSchema = z.object({
  business_name: z.string().trim().min(2).max(120),
  logo_url: safePersistentUrl.min(1),
  hero_images: z
    .array(safePersistentUrl.min(1))
    .min(1)
    .max(10)
    .default([
      "/images/hero-villa.jpg",
      "/images/villa-duplex.jpg",
      "/images/intro-courtyard.jpg",
      "/images/independent-house.jpg",
      "/images/plot-layout.jpg",
      "/images/commercial-hub.jpg",
      "/images/cta-twilight.jpg",
    ]),
  hero_slide_delay_ms: z.coerce.number().int().min(1000).max(30000).default(4800),
  phone: z.string().trim().max(40).default(""),
  whatsapp_number: z.string().trim().max(40).default(""),
  email: z.string().trim().max(140).default(""),
  office_address: z.string().trim().max(300).default(""),
  business_hours: z.string().trim().max(120).default(""),
  google_business_url: z.string().trim().max(500).default(""),
  google_place_id: z.string().trim().max(200).default(""),
  google_maps_embed_url: z.string().trim().max(1000).default(""),
  gsc_site_url: z.string().trim().max(500).optional(),
  instagram_url: z.string().trim().max(500).default(""),
  instagram_handle: z.string().trim().max(80).default(""),
  facebook_url: z.string().trim().max(500).default(""),
  youtube_url: z.string().trim().max(500).default(""),
  threads_url: z.string().trim().max(500).default(""),
  linkedin_url: z.string().trim().max(500).default(""),
  x_url: z.string().trim().max(500).default(""),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const blogSchema = z.object({
  title: z.string().trim().min(3, "Blog title is required.").max(200),
  slug: z.string().trim().min(2).max(220),
  excerpt: z.string().trim().max(400).default(""),
  content: z.string().trim().min(10, "Blog content is required.").max(20000),
  category: z.string().trim().max(80).default("Development Insights"),
  author_name: z.string().trim().max(120).default("V.V Properties"),
  images: z.array(safePersistentUrl).max(5).default([]),
  seo_title: z.string().trim().max(200).optional().default(""),
  seo_description: z.string().trim().max(320).optional().default(""),
  is_published: z.boolean().default(true),
  is_featured: z.boolean().default(false),
});

export const ticketAttachmentSchema = z.object({
  id: z.string().trim().min(1).max(160),
  name: z.string().trim().min(1).max(200),
  url: safePersistentUrl,
  mimeType: z.string().trim().min(1).max(160),
  sizeBytes: z.coerce.number().int().min(1),
});

export const ticketSchema = z.object({
  title: z.string().trim().min(3, "Ticket title is required.").max(180),
  description: z.string().trim().min(5, "Description is required.").max(5000),
  priority: z.enum(TICKET_PRIORITIES as [string, ...string[]]).default("Medium"),
  status: z.enum(TICKET_STATUSES as [string, ...string[]]).default("Open"),
  attachments: z.array(ticketAttachmentSchema).max(5).optional().default([]),
});
