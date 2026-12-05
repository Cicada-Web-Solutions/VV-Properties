import type {
  ActivityLog,
  Customer,
  Enquiry,
  EnquiryPriority,
  EnquirySource,
  EnquiryStatus,
  Followup,
  MediaItem,
  NotificationItem,
  Property,
  PropertyCategory,
  SiteVisit,
  SiteVisitStatus,
  SystemSettings,
  TaskItem,
  TaskPriority,
  TaskStatus,
  Testimonial,
  UserProfile,
  WebsitePage,
} from '@/types/models';
import { OFFICIAL_BUSINESS_PROFILE } from './businessProfile';

export interface DemoDataset {
  properties: Property[];
  categories: PropertyCategory[];
  enquiries: Enquiry[];
  followupsByEnquiry: Record<string, Followup[]>;
  customers: Customer[];
  media: MediaItem[];
  pages: WebsitePage[];
  testimonials: Testimonial[];
  siteVisits: SiteVisit[];
  tasks: TaskItem[];
  notifications: NotificationItem[];
  users: UserProfile[];
  activityLogs: ActivityLog[];
  settings: SystemSettings;
}

function relativeDate(daysOffset: number, hour = 10, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function relativeIsoDate(daysOffset: number): string {
  return relativeDate(daysOffset).toISOString().slice(0, 10);
}

function relativeDateTimeLocal(daysOffset: number, hour = 10, minute = 30): string {
  const d = relativeDate(daysOffset, hour, minute);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function createDemoSeedDataset(): DemoDataset {
  const users: UserProfile[] = [
    {
      userId: 'demo-super-admin',
      email: 'superadmin.demo@example.com',
      phone: '+91 90000 00001',
      displayName: 'Principal Administrator',
      role: 'super_admin',
      status: 'active',
      department: 'Executive Management',
      createdAt: relativeDate(-60),
    },
    {
      userId: 'demo-prop-mgr',
      email: 'listings.demo@example.com',
      phone: '+91 90000 00002',
      displayName: 'Portfolio Manager',
      role: 'property_manager',
      status: 'active',
      department: 'Listings & Inventory',
      createdAt: relativeDate(-45),
    },
    {
      userId: 'demo-sales-1',
      email: 'sales.north.demo@example.com',
      phone: '+91 90000 00003',
      displayName: 'Advisor — North Coimbatore',
      role: 'sales_executive',
      status: 'active',
      department: 'Client Advisory',
      createdAt: relativeDate(-40),
    },
    {
      userId: 'demo-sales-2',
      email: 'sales.west.demo@example.com',
      phone: '+91 90000 00004',
      displayName: 'Advisor — West Coimbatore',
      role: 'sales_executive',
      status: 'active',
      department: 'Client Advisory',
      createdAt: relativeDate(-35),
    },
  ];

  const categories: PropertyCategory[] = [
    { categoryId: 'cat-villas', name: 'Villas', slug: 'villas', propertyCount: 1, createdAt: relativeDate(-60) },
    { categoryId: 'cat-plots', name: 'Residential Plots', slug: 'residential-plots', propertyCount: 1, createdAt: relativeDate(-60) },
    { categoryId: 'cat-houses', name: 'Residential Houses', slug: 'residential-houses', propertyCount: 1, createdAt: relativeDate(-60) },
    { categoryId: 'cat-commercial', name: 'Commercial Properties', slug: 'commercial-properties', propertyCount: 1, createdAt: relativeDate(-60) },
    { categoryId: 'cat-apartments', name: 'Apartments', slug: 'apartments', propertyCount: 1, createdAt: relativeDate(-60) },
    { categoryId: 'cat-farmlands', name: 'Farmlands', slug: 'farmlands', propertyCount: 0, createdAt: relativeDate(-60) },
  ];

  const properties: Property[] = [
    {
      propertyId: 'prop-saravanampatti-villa',
      title: 'Saravanampatti Corner Villa Enclave',
      description: 'Contemporary duplex villa with a private landscaped courtyard near the IT corridor.',
      propertyType: 'villa',
      categoryId: 'cat-villas',
      categoryName: 'Villas',
      price: 14500000,
      priceDisplay: '₹1.45 Cr',
      currency: 'INR',
      location: { address: 'Saravanampatti', city: 'Coimbatore', state: 'Tamil Nadu', zipCode: '641035', nearbyFacilities: ['IT Corridor', 'Educational Institutions'] },
      amenities: ['Private garden', 'Car parking', 'Gated community', 'Security', 'CCTV', 'Water supply', 'Power backup'],
      specifications: { bedrooms: 4, bathrooms: 4, areaSqFt: 2850 },
      typeDetails: { bhk: 4, builtUpAreaSqFt: 2850, plotAreaSqFt: 2400, totalFloors: 2, carParking: 2, hasGarden: true, hasTerrace: true, furnishing: 'Semi-Furnished' },
      media: [{ mediaId: 'm-prop-1', url: '/demo-properties/villa-saravanampatti.webp', type: 'image', name: 'Saravanampatti Corner Villa Enclave', isPrimary: true }],
      agentId: 'demo-sales-1',
      status: 'active',
      viewsCount: 342,
      featured: true,
      isDemo: true,
      demoLabel: 'Illustrative Demo Listing',
      createdAt: relativeDate(-28),
      updatedAt: relativeDate(-3),
    },
    {
      propertyId: 'prop-vadavalli-plots',
      title: 'Vadavalli Foothills Residential Plots',
      description: 'Residential plots with wide blacktop roads and a Western Ghats backdrop.',
      propertyType: 'plot',
      categoryId: 'cat-plots',
      categoryName: 'Residential Plots',
      price: 4200000,
      priceDisplay: '₹42 Lakhs onwards',
      currency: 'INR',
      location: { address: 'Vadavalli', city: 'Coimbatore', state: 'Tamil Nadu', zipCode: '641041', nearbyFacilities: ['Marudhamalai Road', 'Western Ghats Foothills'] },
      amenities: ['Blacktop road', 'Street lights', 'Water connection', 'Avenue trees', 'Gated layout'],
      specifications: { bedrooms: 0, bathrooms: 0, areaSqFt: 2178 },
      typeDetails: { plotAreaSqFt: 2178, areaUnit: 'sq.ft', roadWidthFt: 30, facing: 'East', cornerPlot: true, landUse: 'Residential', waterAvailability: true, electricityAvailability: true },
      media: [{ mediaId: 'm-prop-2', url: '/demo-properties/plots-vadavalli.webp', type: 'image', name: 'Vadavalli Foothills Residential Plots', isPrimary: true }],
      agentId: 'demo-sales-2',
      status: 'active',
      viewsCount: 289,
      featured: true,
      isDemo: true,
      demoLabel: 'Illustrative Demo Listing',
      createdAt: relativeDate(-24),
      updatedAt: relativeDate(-4),
    },
    {
      propertyId: 'prop-saibaba-house',
      title: 'Saibaba Colony Independent Residence',
      description: 'Independent family residence on a quiet tree-lined street.',
      propertyType: 'independent_house',
      categoryId: 'cat-houses',
      categoryName: 'Residential Houses',
      price: 11800000,
      priceDisplay: '₹1.18 Cr',
      currency: 'INR',
      location: { address: 'Saibaba Colony', city: 'Coimbatore', state: 'Tamil Nadu', zipCode: '641011', nearbyFacilities: ['Saibaba Colony Main Road', 'Schools & Parks'] },
      amenities: ['Private garden', 'Private terrace', 'Car parking', 'Water supply', 'Power backup'],
      specifications: { bedrooms: 3, bathrooms: 3, areaSqFt: 2200 },
      typeDetails: { bhk: 3, builtUpAreaSqFt: 2200, plotAreaSqFt: 2000, totalFloors: 2, carParking: 2, hasGarden: true, hasTerrace: true, furnishing: 'Semi-Furnished' },
      media: [{ mediaId: 'm-prop-3', url: '/demo-properties/house-saibaba-colony.jpg', type: 'image', name: 'Saibaba Colony Independent Residence', isPrimary: true }],
      agentId: 'demo-sales-2',
      status: 'active',
      viewsCount: 264,
      featured: true,
      isDemo: true,
      demoLabel: 'Illustrative Demo Listing',
      createdAt: relativeDate(-20),
      updatedAt: relativeDate(-2),
    },
    {
      propertyId: 'prop-peelamedu-commercial',
      title: 'Avinashi Road Boutique Commercial Plaza',
      description: 'High-visibility commercial retail and studio space.',
      propertyType: 'commercial',
      categoryId: 'cat-commercial',
      categoryName: 'Commercial Properties',
      price: 26500000,
      priceDisplay: '₹2.65 Cr',
      currency: 'INR',
      location: { address: 'Peelamedu', city: 'Coimbatore', state: 'Tamil Nadu', zipCode: '641004', nearbyFacilities: ['Avinashi Road', 'Airport Corridor'] },
      amenities: ['Lift', 'Power backup', 'Security', 'CCTV', 'Parking', 'Access control'],
      specifications: { bedrooms: 0, bathrooms: 2, areaSqFt: 3600 },
      typeDetails: { commercialSubtype: 'Retail & Studio Space', builtUpAreaSqFt: 3600, carpetAreaSqFt: 3150, floorNumber: 1, washrooms: 2, frontageFt: 45, suitableUsage: 'Boutique Retail, Clinic, Corporate Studio', coveredParking: 4, furnishing: 'Unfurnished' },
      media: [{ mediaId: 'm-prop-4', url: '/demo-properties/commercial-peelamedu.jpg', type: 'image', name: 'Avinashi Road Boutique Commercial Plaza', isPrimary: true }],
      agentId: 'demo-sales-1',
      status: 'active',
      viewsCount: 198,
      featured: true,
      isDemo: true,
      demoLabel: 'Illustrative Demo Listing',
      createdAt: relativeDate(-15),
      updatedAt: relativeDate(-1),
    },
    {
      propertyId: 'prop-kalapatti-apartments',
      title: 'Kalapatti Sky-Terrace Residences',
      description: 'Contemporary low-density apartments near airport and IT corridors.',
      propertyType: 'apartment',
      categoryId: 'cat-apartments',
      categoryName: 'Apartments',
      price: 7800000,
      priceDisplay: '₹78 Lakhs',
      currency: 'INR',
      location: { address: 'Kalapatti', city: 'Coimbatore', state: 'Tamil Nadu', zipCode: '641048', nearbyFacilities: ['Coimbatore Airport', 'IT Parks'] },
      amenities: ['Lift', 'Power backup', 'Security', 'CCTV', 'Covered parking', 'Garden'],
      specifications: { bedrooms: 3, bathrooms: 3, areaSqFt: 1680 },
      typeDetails: { bhk: 3, builtUpAreaSqFt: 1680, carpetAreaSqFt: 1380, floorNumber: 4, totalFloors: 5, balconyCount: 2, coveredParking: 1, furnishing: 'Unfurnished' },
      media: [{ mediaId: 'm-prop-5', url: '/demo-properties/apartment-kalapatti.webp', type: 'image', name: 'Kalapatti Sky-Terrace Residences', isPrimary: true }],
      agentId: 'demo-sales-1',
      status: 'active',
      viewsCount: 231,
      featured: true,
      isDemo: true,
      demoLabel: 'Illustrative Demo Listing',
      createdAt: relativeDate(-10),
      updatedAt: relativeDate(-1),
    },
  ];

  // Moderate volume: 10 enquiries distributed across all 7 stages
  const enquirySpecs: Array<{
    id: string;
    custId: string;
    name: string;
    email: string;
    phone: string;
    propIdx: number;
    loc: string;
    budget: string;
    source: EnquirySource;
    priority: EnquiryPriority;
    status: EnquiryStatus;
    agentIdx: number;
    daysAgo: number;
    followUpOffset: number | null;
    msg: string;
  }> = [
    { id: 'enq-01', custId: 'cust-01', name: 'Karthik Subramanian', email: 'karthik.demo01@example.com', phone: '+91 90000 00101', propIdx: 0, loc: 'Saravanampatti', budget: '₹1.3 Cr – ₹1.6 Cr', source: 'website', priority: 'high', status: 'new', agentIdx: 2, daysAgo: 0, followUpOffset: 0, msg: 'Interested in duplex villa floorplan and courtyard dimensions.' },
    { id: 'enq-02', custId: 'cust-02', name: 'Divya Narayanan', email: 'divya.demo02@example.com', phone: '+91 90000 00102', propIdx: 1, loc: 'Vadavalli', budget: '₹40 L – ₹55 L', source: 'whatsapp', priority: 'high', status: 'new', agentIdx: 3, daysAgo: 1, followUpOffset: 1, msg: 'Looking for a corner residential plot near Vadavalli foothills.' },
    { id: 'enq-03', custId: 'cust-03', name: 'Senthil Kumar R.', email: 'senthil.demo03@example.com', phone: 'Not Provided', propIdx: 2, loc: 'Saibaba Colony', budget: '₹1.1 Cr – ₹1.25 Cr', source: 'website', priority: 'medium', status: 'contacted', agentIdx: 3, daysAgo: 2, followUpOffset: 0, msg: 'Please share email overview for the 3 BHK independent residence.' },
    { id: 'enq-04', custId: 'cust-04', name: 'Ananya Krishnan', email: 'ananya.demo04@example.com', phone: '+91 90000 00104', propIdx: 4, loc: 'Kalapatti', budget: '₹70 L – ₹85 L', source: 'referral', priority: 'medium', status: 'contacted', agentIdx: 2, daysAgo: 3, followUpOffset: 2, msg: 'Comparing 3 BHK low-density apartments near Kalapatti IT corridor.' },
    { id: 'enq-05', custId: 'cust-05', name: 'Prakash Rajendran', email: 'prakash.demo05@example.com', phone: '+91 90000 00105', propIdx: 3, loc: 'Peelamedu', budget: '₹2.4 Cr – ₹2.8 Cr', source: 'phone', priority: 'urgent', status: 'qualified', agentIdx: 2, daysAgo: 4, followUpOffset: 0, msg: 'Evaluating Avinashi Road commercial space for flagship studio.' },
    { id: 'enq-06', custId: 'cust-06', name: 'Meenakshi Sundaram', email: 'meenakshi.demo06@example.com', phone: '+91 90000 00106', propIdx: 0, loc: 'Saravanampatti', budget: '₹1.4 Cr – ₹1.55 Cr', source: 'website', priority: 'high', status: 'site_visit', agentIdx: 2, daysAgo: 6, followUpOffset: 1, msg: 'Scheduled weekend family walkthrough at Saravanampatti enclave.' },
    { id: 'enq-07', custId: 'cust-07', name: 'Harini Venkatesh', email: 'harini.demo07@example.com', phone: '+91 90000 00107', propIdx: 1, loc: 'Vadavalli', budget: '₹45 L – ₹60 L', source: 'whatsapp', priority: 'high', status: 'site_visit', agentIdx: 3, daysAgo: 7, followUpOffset: 0, msg: 'Visiting Vadavalli plots with parents this week.' },
    { id: 'enq-08', custId: 'cust-01', name: 'Karthik Subramanian', email: 'karthik.demo01@example.com', phone: '+91 90000 00101', propIdx: 2, loc: 'Saibaba Colony', budget: '₹1.15 Cr', source: 'walk_in', priority: 'high', status: 'negotiation', agentIdx: 3, daysAgo: 10, followUpOffset: 1, msg: 'Reviewing deed registration checklist and legal liaison timeline.' },
    { id: 'enq-09', custId: 'cust-06', name: 'Meenakshi Sundaram', email: 'meenakshi.demo06@example.com', phone: '+91 90000 00106', propIdx: 4, loc: 'Kalapatti', budget: '₹78 L', source: 'website', priority: 'medium', status: 'converted', agentIdx: 2, daysAgo: 14, followUpOffset: null, msg: 'Stage progression sample — moved to Converted stage.' },
    { id: 'enq-10', custId: 'cust-04', name: 'Ananya Krishnan', email: 'ananya.demo04@example.com', phone: '+91 90000 00104', propIdx: 1, loc: 'Vadavalli', budget: '₹35 L', source: 'social_media', priority: 'low', status: 'lost', agentIdx: 3, daysAgo: 18, followUpOffset: null, msg: 'Budget below plot starting range; closed.' },
  ];

  const enquiries: Enquiry[] = enquirySpecs.map((spec) => {
    const prop = properties[spec.propIdx];
    const agent = users[spec.agentIdx];
    return {
      enquiryId: spec.id,
      propertyId: prop.propertyId,
      propertyTitle: prop.title,
      categoryName: prop.categoryName,
      preferredLocation: spec.loc,
      budgetDisplay: spec.budget,
      customerId: spec.custId,
      customerDetails: { name: spec.name, email: spec.email, phone: spec.phone },
      message: spec.msg,
      status: spec.status,
      priority: spec.priority,
      source: spec.source,
      assignedAgentId: agent.userId,
      assignedAgentName: agent.displayName,
      nextFollowUpDate: spec.followUpOffset !== null ? relativeIsoDate(spec.followUpOffset) : '',
      isDemo: true,
      createdAt: relativeDate(-spec.daysAgo, 10 + (spec.daysAgo % 5)),
      updatedAt: relativeDate(-Math.max(0, spec.daysAgo - 1)),
    };
  });

  const followupsByEnquiry: Record<string, Followup[]> = {
    'enq-05': [
      {
        followupId: 'fu-01',
        enquiryId: 'enq-05',
        agentId: 'demo-sales-1',
        agentName: 'Advisor — North Coimbatore',
        method: 'call',
        notes: 'Confirmed Avinashi Road frontage dimensions and parking availability.',
        nextFollowUpDate: relativeIsoDate(0),
        createdAt: relativeDate(-1, 15, 30),
      },
    ],
    'enq-07': [
      {
        followupId: 'fu-02',
        enquiryId: 'enq-07',
        agentId: 'demo-sales-2',
        agentName: 'Advisor — West Coimbatore',
        method: 'whatsapp',
        notes: 'Shared Vadavalli route pin and confirmed morning appointment.',
        nextFollowUpDate: relativeIsoDate(0),
        createdAt: relativeDate(-2, 11, 15),
      },
    ],
  };

  // Moderate volume: 7 synthetic customer profiles
  const customers: Customer[] = [
    { customerId: 'cust-01', displayName: 'Karthik Subramanian', email: 'karthik.demo01@example.com', phone: '+91 90000 00101', status: 'active', preferences: { budgetMin: 11500000, budgetMax: 16000000, preferredCities: ['Saravanampatti', 'Saibaba Colony'] }, interestedPropertyIds: ['prop-saravanampatti-villa', 'prop-saibaba-house'], linkedEnquiryIds: ['enq-01', 'enq-08'], notes: 'IT corridor family buyer.', isDemo: true, createdAt: relativeDate(-20), updatedAt: relativeDate(0) },
    { customerId: 'cust-02', displayName: 'Divya Narayanan', email: 'divya.demo02@example.com', phone: '+91 90000 00102', status: 'active', preferences: { budgetMin: 4000000, budgetMax: 5500000, preferredCities: ['Vadavalli'] }, interestedPropertyIds: ['prop-vadavalli-plots'], linkedEnquiryIds: ['enq-02'], notes: 'Evaluating residential plots in Vadavalli.', isDemo: true, createdAt: relativeDate(-18), updatedAt: relativeDate(-1) },
    { customerId: 'cust-03', displayName: 'Senthil Kumar R.', email: 'senthil.demo03@example.com', phone: 'Not Provided', status: 'lead', preferences: { budgetMin: 11000000, budgetMax: 12500000, preferredCities: ['Saibaba Colony'] }, interestedPropertyIds: ['prop-saibaba-house'], linkedEnquiryIds: ['enq-03'], notes: 'Email-only contact.', isDemo: true, createdAt: relativeDate(-14), updatedAt: relativeDate(-2) },
    { customerId: 'cust-04', displayName: 'Ananya Krishnan', email: 'ananya.demo04@example.com', phone: '+91 90000 00104', status: 'lead', preferences: { budgetMin: 7000000, budgetMax: 8500000, preferredCities: ['Kalapatti', 'Vadavalli'] }, interestedPropertyIds: ['prop-kalapatti-apartments'], linkedEnquiryIds: ['enq-04', 'enq-10'], notes: 'Comparing airport-corridor residences.', isDemo: true, createdAt: relativeDate(-12), updatedAt: relativeDate(-3) },
    { customerId: 'cust-05', displayName: 'Prakash Rajendran', email: 'prakash.demo05@example.com', phone: '+91 90000 00105', status: 'active', preferences: { budgetMin: 24000000, budgetMax: 28000000, preferredCities: ['Peelamedu'] }, interestedPropertyIds: ['prop-peelamedu-commercial'], linkedEnquiryIds: ['enq-05'], notes: 'Commercial studio investor.', isDemo: true, createdAt: relativeDate(-16), updatedAt: relativeDate(-1) },
    { customerId: 'cust-06', displayName: 'Meenakshi Sundaram', email: 'meenakshi.demo06@example.com', phone: '+91 90000 00106', status: 'active', preferences: { budgetMin: 7800000, budgetMax: 15500000, preferredCities: ['Saravanampatti', 'Kalapatti'] }, interestedPropertyIds: ['prop-saravanampatti-villa', 'prop-kalapatti-apartments'], linkedEnquiryIds: ['enq-06', 'enq-09'], notes: 'Interested in villas & apartments.', isDemo: true, createdAt: relativeDate(-22), updatedAt: relativeDate(-2) },
    { customerId: 'cust-07', displayName: 'Harini Venkatesh', email: 'harini.demo07@example.com', phone: '+91 90000 00107', status: 'active', preferences: { budgetMin: 4200000, budgetMax: 6000000, preferredCities: ['Vadavalli'] }, interestedPropertyIds: ['prop-vadavalli-plots'], linkedEnquiryIds: ['enq-07'], notes: 'Scheduled family plot tour.', isDemo: true, createdAt: relativeDate(-9), updatedAt: relativeDate(0) },
  ];

  // Moderate volume: 5 site visits (3 upcoming, 2 completed)
  const visitSpecs: Array<{
    id: string;
    propIdx: number;
    custIdx: number;
    agentIdx: number;
    enqId: string;
    dayOffset: number;
    hour: number;
    status: SiteVisitStatus;
    feedback?: string;
  }> = [
    { id: 'visit-01', propIdx: 1, custIdx: 6, agentIdx: 3, enqId: 'enq-07', dayOffset: 0, hour: 11, status: 'scheduled', feedback: 'Morning plot walkthrough in Vadavalli' },
    { id: 'visit-02', propIdx: 0, custIdx: 0, agentIdx: 2, enqId: 'enq-01', dayOffset: 1, hour: 16, status: 'scheduled', feedback: 'Saravanampatti duplex inspection' },
    { id: 'visit-03', propIdx: 3, custIdx: 4, agentIdx: 2, enqId: 'enq-05', dayOffset: 2, hour: 11, status: 'scheduled', feedback: 'Commercial floorplate review' },
    { id: 'visit-04', propIdx: 0, custIdx: 5, agentIdx: 2, enqId: 'enq-06', dayOffset: -3, hour: 16, status: 'completed', feedback: 'Liked courtyard layout and corner access.' },
    { id: 'visit-05', propIdx: 2, custIdx: 0, agentIdx: 3, enqId: 'enq-08', dayOffset: -5, hour: 11, status: 'completed', feedback: 'Requested deed registration checklist.' },
  ];

  const siteVisits: SiteVisit[] = visitSpecs.map((v) => ({
    visitId: v.id,
    propertyId: properties[v.propIdx].propertyId,
    propertyTitle: properties[v.propIdx].title,
    customerId: customers[v.custIdx].customerId,
    customerName: customers[v.custIdx].displayName,
    agentId: users[v.agentIdx].userId,
    agentName: users[v.agentIdx].displayName,
    relatedEnquiryId: v.enqId,
    scheduledAt: relativeDateTimeLocal(v.dayOffset, v.hour, 30),
    status: v.status,
    feedback: v.feedback,
    isDemo: true,
    createdAt: relativeDate(v.dayOffset - 2),
  }));

  // Moderate volume: 6 follow-up tasks
  const taskSpecs: Array<{
    id: string;
    title: string;
    desc: string;
    agentIdx: number;
    priority: TaskPriority;
    status: TaskStatus;
    dueOffset: number;
    enqId?: string;
    propId?: string;
  }> = [
    { id: 'task-01', title: 'Confirm Peelamedu commercial inspection time', desc: 'Coordinate with Prakash Rajendran.', agentIdx: 2, priority: 'high', status: 'todo', dueOffset: 0, enqId: 'enq-05', propId: 'prop-peelamedu-commercial' },
    { id: 'task-02', title: 'Prepare Deed Registration checklist', desc: 'Share standard legal liaison steps for Saibaba Colony house.', agentIdx: 3, priority: 'high', status: 'in-progress', dueOffset: 0, enqId: 'enq-08', propId: 'prop-saibaba-house' },
    { id: 'task-03', title: 'Send Vadavalli plots route pin', desc: 'Share location before 11:30 AM visit.', agentIdx: 3, priority: 'medium', status: 'todo', dueOffset: 0, enqId: 'enq-07', propId: 'prop-vadavalli-plots' },
    { id: 'task-04', title: 'Email Saibaba Colony residence overview', desc: 'Respond to Senthil Kumar.', agentIdx: 3, priority: 'medium', status: 'todo', dueOffset: -1, enqId: 'enq-03', propId: 'prop-saibaba-house' },
    { id: 'task-05', title: 'Verify Kalapatti floorplan summary', desc: 'Update 1,680 sq.ft layout notes.', agentIdx: 1, priority: 'low', status: 'todo', dueOffset: 2, propId: 'prop-kalapatti-apartments' },
    { id: 'task-06', title: 'Log Saravanampatti visit notes', desc: 'Completed walkthrough summary.', agentIdx: 2, priority: 'low', status: 'completed', dueOffset: -3, enqId: 'enq-06', propId: 'prop-saravanampatti-villa' },
  ];

  const tasks: TaskItem[] = taskSpecs.map((t) => ({
    taskId: t.id,
    title: t.title,
    description: t.desc,
    assignedTo: users[t.agentIdx].userId,
    assignedToName: users[t.agentIdx].displayName,
    priority: t.priority,
    status: t.status,
    dueDate: relativeIsoDate(t.dueOffset),
    relatedEnquiryId: t.enqId,
    relatedPropertyId: t.propId,
    isDemo: true,
    createdAt: relativeDate(t.dueOffset - 2),
  }));

  const media: MediaItem[] = [
    ...properties.map((p, idx) => ({
      mediaId: `media-img-${idx + 1}`,
      fileName: p.media[0].url.split('/').pop() || 'property.jpg',
      storagePath: p.media[0].url,
      url: p.media[0].url,
      mimeType: p.media[0].url.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
      sizeBytes: 185000 + idx * 42000,
      associatedId: p.propertyId,
      category: 'image' as const,
      title: p.title,
      caption: 'Featured listing cover asset',
      createdAt: relativeDate(-20 + idx),
    })),
    {
      mediaId: 'media-vid-1',
      fileName: 'sunrise-valley-keeranatham-tour',
      storagePath: 'https://www.youtube.com/watch?v=VyLjRgX0Njw',
      url: 'https://www.youtube.com/watch?v=VyLjRgX0Njw',
      mimeType: 'video/youtube',
      sizeBytes: 0,
      associatedId: 'official-youtube',
      category: 'reel',
      title: 'Sunrise Valley, Keeranatham — Premium DTCP & RERA Approved Plots',
      caption: 'Official @v.vproperties YouTube channel',
      createdAt: relativeDate(-14),
    },
    {
      mediaId: 'media-vid-2',
      fileName: 'oak-tree-madhukkarai-tour',
      storagePath: 'https://www.youtube.com/watch?v=HxU_TPPy7j4',
      url: 'https://www.youtube.com/watch?v=HxU_TPPy7j4',
      mimeType: 'video/youtube',
      sizeBytes: 0,
      associatedId: 'official-youtube',
      category: 'reel',
      title: 'Oak Tree, Madhukkarai — Premium Plots near L&T Bypass',
      caption: 'Official @v.vproperties YouTube channel',
      createdAt: relativeDate(-12),
    },
    {
      mediaId: 'media-vid-3',
      fileName: 'olivia-iconic-city-sulur-tour',
      storagePath: 'https://www.youtube.com/watch?v=EG-W_kmF64I',
      url: 'https://www.youtube.com/watch?v=EG-W_kmF64I',
      mimeType: 'video/youtube',
      sizeBytes: 0,
      associatedId: 'official-youtube',
      category: 'reel',
      title: 'Olivia & Iconic City — Premium Plots in Sulur',
      caption: 'Official @v.vproperties YouTube channel',
      createdAt: relativeDate(-10),
    },
  ];

  const pages: WebsitePage[] = [
    {
      pageId: 'page-home',
      slug: 'home',
      title: 'Homepage Hero & Overview',
      content: `V.V Properties — Residential & Commercial Real Estate in Coimbatore.\n\nCurated advisory across Saibaba Colony, Saravanampatti, Vadavalli, Peelamedu, and Kalapatti.`,
      published: true,
      seo: {
        metaTitle: 'V.V Properties | Coimbatore Real Estate',
        metaDescription: OFFICIAL_BUSINESS_PROFILE.description,
        keywords: ['V.V Properties', 'Coimbatore real estate', 'Saibaba Colony'],
      },
      updatedAt: relativeDate(-12),
    },
    {
      pageId: 'page-about',
      slug: 'about',
      title: 'About V.V Properties',
      content: `${OFFICIAL_BUSINESS_PROFILE.description}\n\nOffice: ${OFFICIAL_BUSINESS_PROFILE.location}\nHours: ${OFFICIAL_BUSINESS_PROFILE.hours}`,
      published: true,
      seo: {
        metaTitle: 'About V.V Properties | Coimbatore Real Estate Advisory',
        metaDescription: 'Trusted real estate brokerage and property advisory in Saibaba Colony, Coimbatore.',
        keywords: ['V.V Properties', 'Coimbatore real estate', 'Saibaba Colony'],
      },
      updatedAt: relativeDate(-10),
    },
    {
      pageId: 'page-services',
      slug: 'services',
      title: 'Advisory & Legal Services',
      content: OFFICIAL_BUSINESS_PROFILE.services.map((s) => `• ${s}`).join('\n'),
      published: true,
      seo: {
        metaTitle: 'Services | V.V Properties Coimbatore',
        metaDescription: 'Brokerage Services, Rent & Lease, DTCP & LPA Approvals, Legal Liaison, Deed Registration, Property Management Consultancy.',
        keywords: ['DTCP approvals', 'Deed registration', 'Property management Coimbatore'],
      },
      updatedAt: relativeDate(-8),
    },
    {
      pageId: 'page-contact',
      slug: 'contact',
      title: 'Contact & Office Hours',
      content: `Address: ${OFFICIAL_BUSINESS_PROFILE.location}\nHours: ${OFFICIAL_BUSINESS_PROFILE.hours}\nService Areas: ${OFFICIAL_BUSINESS_PROFILE.primaryServiceAreas.join(', ')}`,
      published: true,
      seo: {
        metaTitle: 'Contact V.V Properties | Saibaba Colony, Coimbatore',
        metaDescription: 'Visit V.V Properties in Gandhinagar, Saibaba Colony, Coimbatore.',
        keywords: ['Saibaba Colony', 'Coimbatore real estate office'],
      },
      updatedAt: relativeDate(-5),
    },
  ];

  const testimonials: Testimonial[] = [
    {
      testimonialId: 'test-01',
      authorName: 'Arjun & Meera N. (Sample Review)',
      company: 'Acquired in Whitefield, Bengaluru (Sample)',
      rating: 5,
      feedback: 'Living overseas, we worried about verifying documents remotely. VV Properties shared transparent inspection videos, structured legal checks, and seamless handover support.',
      status: 'approved',
      createdAt: relativeDate(-30),
    },
    {
      testimonialId: 'test-02',
      authorName: 'Rohan K. (Sample Review)',
      company: 'Worli Residence Advisory (Sample)',
      rating: 5,
      feedback: 'Measured, unhurried, and completely candid about every micro-market detail. Rather than pushing volume listings, they narrowed our search to three exceptional options.',
      status: 'approved',
      createdAt: relativeDate(-25),
    },
    {
      testimonialId: 'test-03',
      authorName: 'Elena & Vikram S. (Sample Review)',
      company: 'North Goa Coastal Plot (Sample)',
      rating: 5,
      feedback: 'From initial site elevation reviews to final title diligence, the team operated with international clarity and discretion throughout the entire acquisition.',
      status: 'pending',
      createdAt: relativeDate(-18),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      notificationId: 'notif-01',
      recipientId: 'all',
      title: 'Site Visit Today',
      body: 'Harini Venkatesh — Vadavalli Foothills Residential Plots at 11:30 AM.',
      type: 'visit',
      read: false,
      createdAt: relativeDate(0, 8, 30),
    },
    {
      notificationId: 'notif-02',
      recipientId: 'all',
      title: 'New Enquiry Received',
      body: 'Karthik Subramanian enquired about Saravanampatti Corner Villa Enclave.',
      type: 'enquiry',
      read: false,
      createdAt: relativeDate(0, 9, 15),
    },
  ];

  const activityLogs: ActivityLog[] = [
    { logId: 'log-01', action: 'ENQUIRY_STAGE_UPDATED', actorId: 'demo-sales-2', actorEmail: 'sales.west.demo@example.com', metadata: { record: 'enq-08', stage: 'negotiation' }, timestamp: relativeDate(-1, 16, 20) },
    { logId: 'log-02', action: 'SITE_VISIT_SCHEDULED', actorId: 'demo-sales-1', actorEmail: 'sales.north.demo@example.com', metadata: { record: 'visit-02', property: 'Saravanampatti Corner Villa Enclave' }, timestamp: relativeDate(-1, 14, 10) },
    { logId: 'log-03', action: 'PROPERTY_PUBLISHED', actorId: 'demo-prop-mgr', actorEmail: 'listings.demo@example.com', metadata: { record: 'prop-kalapatti-apartments' }, timestamp: relativeDate(-2, 11, 45) },
  ];

  const settings: SystemSettings = {
    siteName: OFFICIAL_BUSINESS_PROFILE.name,
    tagline: 'Coimbatore Real Estate Brokerage & Advisory',
    contactEmail: 'concierge@vvpropertiesrealty.com',
    contactPhone: '9:00 AM – 9:00 PM daily',
    officeAddress: OFFICIAL_BUSINESS_PROFILE.location,
    defaultCurrency: 'INR',
    seoDefaultTitle: 'V.V Properties | Coimbatore Real Estate & Property Advisory',
    seoDefaultDescription: OFFICIAL_BUSINESS_PROFILE.description,
    maintenanceMode: false,
    enforceTwoFactor: false,
    sessionTimeoutMinutes: 60,
    backupBucket: '',
    backupSchedule: 'Daily 02:00 UTC',
  };

  return {
    properties,
    categories,
    enquiries,
    followupsByEnquiry,
    customers,
    media,
    pages,
    testimonials,
    siteVisits,
    tasks,
    notifications,
    users,
    activityLogs,
    settings,
  };
}
