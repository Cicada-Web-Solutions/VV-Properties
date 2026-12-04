import type { Timestamp } from 'firebase/firestore';

export type FirestoreDate = Timestamp | Date | string | number | null | undefined;

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'property_manager'
  | 'sales_executive'
  | 'content_manager'
  | 'viewer';

export type UserStatus = 'active' | 'suspended';

export interface UserProfile {
  userId: string;
  email: string;
  phone: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  photoURL?: string;
  department?: string;
  lastSignInAt?: FirestoreDate;
  createdAt?: FirestoreDate;
  updatedAt?: FirestoreDate;
}

export type PropertyStatus = 'draft' | 'active' | 'sold' | 'inactive';

export type PropertyType =
  | 'apartment'
  | 'villa'
  | 'independent_house'
  | 'plot'
  | 'commercial'
  | 'farmland';

export interface PropertyTypeDetails {
  // Apartment & Villa / Independent House
  bhk?: number;
  floorNumber?: number;
  totalFloors?: number;
  builtUpAreaSqFt?: number;
  carpetAreaSqFt?: number;
  plotAreaSqFt?: number;
  balconyCount?: number;
  coveredParking?: number;
  carParking?: number;
  furnishing?: 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
  maintenanceCharge?: string;
  hasGarden?: boolean;
  hasTerrace?: boolean;
  // Residential Plot / Land
  areaUnit?: 'sq.ft' | 'cents' | 'acres' | 'sq.yd';
  plotDimensions?: string;
  roadWidthFt?: number;
  facing?: 'North' | 'South' | 'East' | 'West' | 'North-East' | 'North-West' | 'South-East' | 'South-West';
  cornerPlot?: boolean;
  landUse?: string;
  approvalType?: string;
  waterAvailability?: boolean;
  electricityAvailability?: boolean;
  // Commercial Property
  commercialSubtype?: string;
  washrooms?: number;
  frontageFt?: number;
  suitableUsage?: string;
  // Farmland
  totalLandArea?: string;
  soilType?: string;
  waterSource?: string;
  roadAccess?: string;
  landClassification?: string;
  irrigationFacilities?: string;
}

export interface PropertyMedia {
  mediaId: string;
  url: string;
  storagePath?: string;
  type: 'image' | 'video' | 'document';
  name?: string;
  isPrimary: boolean;
}

export interface Property {
  propertyId: string;
  title: string;
  description: string;
  propertyType?: PropertyType;
  categoryId: string;
  categoryName?: string;
  price: number;
  currency: string;
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
    nearbyFacilities?: string[];
    geo?: {
      latitude: number;
      longitude: number;
    };
  };
  amenities: string[];
  specifications: {
    bedrooms: number;
    bathrooms: number;
    areaSqFt: number;
  };
  typeDetails?: PropertyTypeDetails;
  legalInfo?: string;
  notes?: string;
  media: PropertyMedia[];
  agentId: string;
  status: PropertyStatus;
  viewsCount: number;
  featured?: boolean;
  isDemo?: boolean;
  demoLabel?: string;
  priceDisplay?: string;
  createdAt?: FirestoreDate;
  updatedAt?: FirestoreDate;
}

export interface PropertyCategory {
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  propertyCount: number;
  createdAt?: FirestoreDate;
}

export type EnquiryStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'site_visit'
  | 'negotiation'
  | 'converted'
  | 'lost';

export type EnquiryPriority = 'low' | 'medium' | 'high' | 'urgent';

export type EnquirySource =
  | 'website'
  | 'whatsapp'
  | 'phone'
  | 'referral'
  | 'walk_in'
  | 'social_media';

export interface Enquiry {
  enquiryId: string;
  propertyId: string;
  propertyTitle?: string;
  customerId?: string;
  customerDetails: {
    name: string;
    email: string;
    phone: string;
  };
  message: string;
  status: EnquiryStatus;
  priority: EnquiryPriority;
  source: EnquirySource;
  assignedAgentId?: string;
  assignedAgentName?: string;
  preferredLocation?: string;
  categoryName?: string;
  budgetDisplay?: string;
  nextFollowUpDate?: string;
  isDemo?: boolean;
  createdAt?: FirestoreDate;
  updatedAt?: FirestoreDate;
}

export type FollowupMethod = 'call' | 'whatsapp' | 'email' | 'meet';

export interface Followup {
  followupId: string;
  enquiryId: string;
  agentId: string;
  agentName?: string;
  notes: string;
  method: FollowupMethod;
  nextFollowUpDate?: string;
  createdAt?: FirestoreDate;
}

export type CustomerStatus = 'lead' | 'active' | 'dormant' | 'blacklisted';

export interface Customer {
  customerId: string;
  displayName: string;
  email: string;
  phone: string;
  status: CustomerStatus;
  preferences?: {
    budgetMin?: number;
    budgetMax?: number;
    preferredCities: string[];
  };
  interestedPropertyIds?: string[];
  linkedEnquiryIds?: string[];
  notes?: string;
  isDemo?: boolean;
  createdAt?: FirestoreDate;
  updatedAt?: FirestoreDate;
}

export type MediaCategory = 'image' | 'video' | 'document' | 'reel';

export interface MediaItem {
  mediaId: string;
  fileName: string;
  storagePath: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  associatedId: string;
  category: MediaCategory;
  title?: string;
  caption?: string;
  createdAt?: FirestoreDate;
}

export interface WebsitePage {
  pageId: string;
  slug: string;
  title: string;
  content: string;
  published?: boolean;
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    keywords: string[];
  };
  updatedAt?: FirestoreDate;
}

export type TestimonialStatus = 'pending' | 'approved' | 'rejected';

export interface Testimonial {
  testimonialId: string;
  authorName: string;
  company?: string;
  rating: number;
  feedback: string;
  status: TestimonialStatus;
  propertyId?: string;
  createdAt?: FirestoreDate;
}

export type SiteVisitStatus = 'scheduled' | 'completed' | 'cancelled' | 'no-show';

export interface SiteVisit {
  visitId: string;
  propertyId: string;
  propertyTitle?: string;
  customerId: string;
  customerName?: string;
  agentId: string;
  agentName?: string;
  scheduledAt: string;
  status: SiteVisitStatus;
  feedback?: string;
  relatedEnquiryId?: string;
  isDemo?: boolean;
  createdAt?: FirestoreDate;
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'completed';

export interface TaskItem {
  taskId: string;
  title: string;
  description?: string;
  assignedTo: string;
  assignedToName?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  relatedEnquiryId?: string;
  relatedPropertyId?: string;
  isDemo?: boolean;
  createdAt?: FirestoreDate;
}

export type NotificationType = 'info' | 'alert' | 'visit' | 'enquiry';

export interface NotificationItem {
  notificationId: string;
  recipientId: string;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  createdAt?: FirestoreDate;
}

export interface ActivityLog {
  logId: string;
  action: string;
  actorId?: string;
  actorEmail?: string;
  metadata?: Record<string, unknown>;
  timestamp?: FirestoreDate;
}

export interface SystemSettings {
  siteName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  officeAddress: string;
  defaultCurrency: string;
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  maintenanceMode: boolean;
  enforceTwoFactor: boolean;
  sessionTimeoutMinutes: number;
  backupBucket?: string;
  backupSchedule?: string;
  updatedBy?: string;
  updatedAt?: FirestoreDate;
}
