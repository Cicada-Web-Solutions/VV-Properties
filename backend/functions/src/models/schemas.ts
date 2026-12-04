import { z } from 'zod';

export const PropertySchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10),
  categoryId: z.string(),
  price: z.number().positive(),
  currency: z.string().default('INR'),
  location: z.object({
    address: z.string(),
    city: z.string(),
    state: z.string(),
    zipCode: z.string(),
    geo: z.object({
      latitude: z.number(),
      longitude: z.number()
    }).optional()
  }),
  amenities: z.array(z.string()).default([]),
  specifications: z.object({
    bedrooms: z.number().nonnegative(),
    bathrooms: z.number().nonnegative(),
    areaSqFt: z.number().positive()
  }),
  agentId: z.string(),
  status: z.enum(['draft', 'active', 'sold', 'inactive']).default('draft')
});

export const EnquirySchema = z.object({
  propertyId: z.string(),
  customerDetails: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(10)
  }),
  message: z.string().min(5),
  assignedAgentId: z.string().optional()
});

export const CustomerSchema = z.object({
  displayName: z.string().min(2),
  email: z.string().email(),
  phone: z.string(),
  status: z.enum(['lead', 'active', 'dormant', 'blacklisted']).default('lead'),
  preferences: z.object({
    budgetMin: z.number().optional(),
    budgetMax: z.number().optional(),
    preferredCities: z.array(z.string()).default([])
  }).optional()
});

export const FollowupSchema = z.object({
  agentId: z.string(),
  notes: z.string().min(5),
  method: z.enum(['call', 'whatsapp', 'email', 'meet']),
  nextFollowUpDate: z.string().optional()
});

export const MediaMetaSchema = z.object({
  fileName: z.string(),
  storagePath: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().positive(),
  associatedId: z.string(), // propertyId or userId
  category: z.enum(['image', 'video', 'document', 'reel'])
});

export const WebsitePageSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(3),
  content: z.string(),
  seo: z.object({
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    keywords: z.array(z.string()).default([])
  })
});

export const TestimonialSchema = z.object({
  authorName: z.string().min(2),
  company: z.string().optional(),
  rating: z.number().min(1).max(5),
  feedback: z.string().min(10),
  status: z.enum(['pending', 'approved', 'rejected']).default('pending')
});

export const SiteVisitSchema = z.object({
  propertyId: z.string(),
  customerId: z.string(),
  agentId: z.string(),
  scheduledAt: z.string(),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no-show']).default('scheduled'),
  feedback: z.string().optional()
});

export const TaskSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  assignedTo: z.string(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  status: z.enum(['todo', 'in-progress', 'completed']).default('todo'),
  dueDate: z.string().optional()
});

export const NotificationSchema = z.object({
  recipientId: z.string(),
  title: z.string(),
  body: z.string(),
  type: z.enum(['info', 'alert', 'visit', 'enquiry']),
  read: z.boolean().default(false)
});
