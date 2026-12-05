import { Timestamp } from 'firebase-admin/firestore';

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
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type PropertyStatus = 'draft' | 'active' | 'sold' | 'inactive';

export interface Property {
  propertyId: string;
  title: string;
  description: string;
  categoryId: string;
  price: number;
  currency: string;
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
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
  media: {
    mediaId: string;
    url: string;
    type: 'image' | 'video';
    isPrimary: boolean;
  }[];
  agentId: string;
  status: PropertyStatus;
  viewsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
