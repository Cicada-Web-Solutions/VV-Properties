import { ASSET_SECTORS, SERVICES_DATA } from "./services-data";
import type { BlogPost, Property, Reel, SiteCopy, SiteSettings } from "@/types/database";

/**
 * Default site settings anchored on verified Google Business Profile details
 * from https://share.google/fDOmLb0wC5DmyDlMF (V.V Properties, Saibaba Colony, Coimbatore).
 * Phone, WhatsApp, email, and social URLs remain configurable placeholders until set in Admin Settings.
 */
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  business_name: "V.V Properties",
  logo_url: "/assets/logo.png",
  hero_images: [
    "/images/hero-villa.jpg",
    "/images/villa-duplex.jpg",
    "/images/intro-courtyard.jpg",
    "/images/independent-house.jpg",
    "/images/plot-layout.jpg",
    "/images/commercial-hub.jpg",
    "/images/cta-twilight.jpg",
  ],
  hero_slide_delay_ms: 4800,
  phone: "+919994889221",
  whatsapp_number: "+919994889227",
  email: "",
  office_address:
    "Gandhinagar, Saibaba Colony, Coimbatore, Tamil Nadu 641043",
  business_hours: "9:00 AM – 9:00 PM Daily",
  google_business_url: "https://share.google/fDOmLb0wC5DmyDlMF",
  google_place_id: "",
  google_maps_embed_url:
    "https://www.google.com/maps?q=11.0337893,76.9532122&z=16&output=embed",
  hidden_google_review_ids: [],
  gsc_site_url: "https://vvproperties.in/",
  instagram_url: "https://www.instagram.com/v.v_properties/",
  instagram_handle: "@v.v_properties",
  facebook_url: "https://www.facebook.com/share/1AUpxspCvC/",
  youtube_url: "https://www.youtube.com/@v.vproperties",
  threads_url: "https://www.threads.com/@v.v_properties",
  linkedin_url: "",
  x_url: "",
};

/**
 * Illustrative demo listings shown ONLY when Firebase is not configured yet or has no live records.
 * Clearly flagged with `is_demo: true` in the UI so visitors and admins distinguish sample entries
 * from live Firestore database records.
 */
export const DEMO_PROPERTIES: Property[] = [
  {
    id: "demo-prop-1",
    title: "Saravanampatti Corner Villa Enclave",
    slug: "saravanampatti-corner-villa-enclave",
    short_description:
      "Illustrative Demo Listing · 4 BHK contemporary duplex villa with private landscaped courtyard near IT corridor.",
    description:
      "Note: This is an illustrative sample property entry for local preview until live inventory is added via the V.V Properties Admin Dashboard.\n\nSet within a peaceful residential neighbourhood in Saravanampatti, Coimbatore, this contemporary 4 BHK villa concept balances natural cross-ventilation, double-height living spaces, and warm timber architectural details. Designed for modern families seeking connectivity to Tech Park corridors, schools, and daily conveniences.",
    property_type: "Villa",
    location: "Saravanampatti, Coimbatore",
    micro_location: "Near CHIL SEZ IT Park",
    price: 14500000,
    price_label: "₹1.45 Cr",
    price_on_request: false,
    area_value: 2850,
    area_unit: "sq ft",
    plot_dimensions: "40 ft × 60 ft (2,400 sq ft land)",
    availability_status: "Available",
    is_featured: true,
    is_published: true,
    amenities: [
      "Private Landscaped Courtyard",
      "Covered 2-Car Parking",
      "Double-Height Living Hall",
      "Modular Kitchen Space",
      "Terrace Lounge",
      "Solar Water Heater Provision",
    ],
    nearby_landmarks: [
      "CHIL SEZ IT Park — 8 mins",
      "KGISL Tech Park — 10 mins",
      "Prozone Mall — 12 mins",
      "Coimbatore Airport — 22 mins",
    ],
    approval_details: null,
    map_url: "https://www.google.com/maps?q=11.0764,77.0017",
    latitude: 11.0764,
    longitude: 77.0017,
    cover_image_url: "/images/villa-duplex.jpg",
    images: [
      {
        id: "demo-img-1a",
        property_id: "demo-prop-1",
        image_url: "/images/villa-duplex.jpg",
        alt_text: "Contemporary duplex villa exterior facade",
        is_cover: true,
        display_order: 0,
      },
      {
        id: "demo-img-1b",
        property_id: "demo-prop-1",
        image_url: "/images/interior-living.jpg",
        alt_text: "Double-height sunlit villa living room",
        is_cover: false,
        display_order: 1,
      },
      {
        id: "demo-img-1c",
        property_id: "demo-prop-1",
        image_url: "/images/interior-kitchen.jpg",
        alt_text: "Modern kitchen island and floating timber staircase",
        is_cover: false,
        display_order: 2,
      },
    ],
    is_demo: true,
    created_at: "2026-11-10T09:00:00.000Z",
    updated_at: "2026-11-10T09:00:00.000Z",
  },
  {
    id: "demo-prop-2",
    title: "Vadavalli Foothills Residential Plots",
    slug: "vadavalli-foothills-residential-plots",
    short_description:
      "Illustrative Demo Listing · Well-laid residential plots with wide blacktop roads and serene Western Ghats backdrop.",
    description:
      "Note: This is an illustrative sample property entry for local preview until live inventory is added via the V.V Properties Admin Dashboard.\n\nPositioned along the breezy green belt of Vadavalli, Coimbatore, these residential plots offer clean road frontage, underground drainage provisions, and clear demarcation. Ideal for building an independent family home or holding a long-term residential land asset.",
    property_type: "Residential Plot",
    location: "Vadavalli, Coimbatore",
    micro_location: "Marudhamalai Road Corridor",
    price: 4200000,
    price_label: "₹42 Lakhs onwards",
    price_on_request: false,
    area_value: 2178,
    area_unit: "sq ft",
    plot_dimensions: "36 ft × 60.5 ft (5 Cents)",
    availability_status: "Available",
    is_featured: true,
    is_published: true,
    amenities: [
      "30 ft & 40 ft Blacktop Roads",
      "Avenue Plantation",
      "Gated Entry Arch",
      "Street Lighting",
      "Compound Wall Boundary",
    ],
    nearby_landmarks: [
      "Bharathiar University — 7 mins",
      "RS Puram — 16 mins",
      "Saibaba Colony — 14 mins",
    ],
    approval_details: null,
    map_url: "https://www.google.com/maps?q=11.0235,76.9009",
    latitude: 11.0235,
    longitude: 76.9009,
    cover_image_url: "/images/plot-layout.jpg",
    images: [
      {
        id: "demo-img-2a",
        property_id: "demo-prop-2",
        image_url: "/images/plot-layout.jpg",
        alt_text: "Aerial view of residential plot development near foothills",
        is_cover: true,
        display_order: 0,
      },
      {
        id: "demo-img-2b",
        property_id: "demo-prop-2",
        image_url: "/images/reel-plot-tour.jpg",
        alt_text: "Paved avenue inside residential plot layout",
        is_cover: false,
        display_order: 1,
      },
    ],
    is_demo: true,
    created_at: "2026-11-08T09:00:00.000Z",
    updated_at: "2026-11-08T09:00:00.000Z",
  },
  {
    id: "demo-prop-3",
    title: "Saibaba Colony Independent Residence",
    slug: "saibaba-colony-independent-residence",
    short_description:
      "Illustrative Demo Listing · 3 BHK independent house on a quiet tree-lined street in central Coimbatore.",
    description:
      "Note: This is an illustrative sample property entry for local preview until live inventory is added via the V.V Properties Admin Dashboard.\n\nLocated in the sought-after neighbourhood of Saibaba Colony, this thoughtfully planned independent house brings generous natural light, a private sit-out veranda, and effortless access to schools, hospitals, and shopping avenues.",
    property_type: "House",
    location: "Saibaba Colony, Coimbatore",
    micro_location: "Gandhinagar Neighbourhood",
    price: 11800000,
    price_label: "₹1.18 Cr",
    price_on_request: false,
    area_value: 2200,
    area_unit: "sq ft",
    plot_dimensions: "35 ft × 55 ft",
    availability_status: "Available",
    is_featured: true,
    is_published: true,
    amenities: [
      "Private Front Veranda",
      "Covered Car Porch",
      "Rainwater Harvesting",
      "Vastu-Aligned Entrance",
      "Spacious Utility Yard",
    ],
    nearby_landmarks: [
      "Mettupalayam Road — 4 mins",
      "Brookefields Mall — 9 mins",
      "Gandhipuram Central — 10 mins",
    ],
    approval_details: null,
    map_url: "https://www.google.com/maps?q=11.0337893,76.9532122",
    latitude: 11.033789,
    longitude: 76.953212,
    cover_image_url: "/images/independent-house.jpg",
    images: [
      {
        id: "demo-img-3a",
        property_id: "demo-prop-3",
        image_url: "/images/independent-house.jpg",
        alt_text: "Modern independent family house exterior",
        is_cover: true,
        display_order: 0,
      },
      {
        id: "demo-img-3b",
        property_id: "demo-prop-3",
        image_url: "/images/intro-courtyard.jpg",
        alt_text: "Sunlit courtyard and stone entrance",
        is_cover: false,
        display_order: 1,
      },
    ],
    is_demo: true,
    created_at: "2026-11-05T09:00:00.000Z",
    updated_at: "2026-11-05T09:00:00.000Z",
  },
  {
    id: "demo-prop-4",
    title: "Avinashi Road Boutique Commercial Plaza",
    slug: "avinashi-road-boutique-commercial-plaza",
    short_description:
      "Illustrative Demo Listing · High-visibility commercial retail and studio space along Coimbatore's prime corridor.",
    description:
      "Note: This is an illustrative sample property entry for local preview until live inventory is added via the V.V Properties Admin Dashboard.\n\nPositioned for clinics, architectural studios, showrooms, or corporate offices, this contemporary commercial property offers full-height glazed frontage, dedicated visitor parking, and high arterial visibility.",
    property_type: "Commercial Property",
    location: "Peelamedu, Coimbatore",
    micro_location: "Off Avinashi Road",
    price: 26500000,
    price_label: "₹2.65 Cr",
    price_on_request: false,
    area_value: 3600,
    area_unit: "sq ft",
    plot_dimensions: "50 ft Frontage",
    availability_status: "Available",
    is_featured: false,
    is_published: true,
    amenities: [
      "Full Glazed Showroom Frontage",
      "Dedicated Visitor Parking",
      "Elevator Shaft Provision",
      "Power Backup Ready",
    ],
    nearby_landmarks: [
      "Coimbatore International Airport — 10 mins",
      "PSG Tech — 6 mins",
      "KMCH Hospital — 8 mins",
    ],
    approval_details: null,
    map_url: "https://www.google.com/maps?q=11.0285,77.0268",
    latitude: 11.0285,
    longitude: 77.0268,
    cover_image_url: "/images/commercial-hub.jpg",
    images: [
      {
        id: "demo-img-4a",
        property_id: "demo-prop-4",
        image_url: "/images/commercial-hub.jpg",
        alt_text: "Contemporary glass commercial complex",
        is_cover: true,
        display_order: 0,
      },
    ],
    is_demo: true,
    created_at: "2026-11-03T09:00:00.000Z",
    updated_at: "2026-11-03T09:00:00.000Z",
  },
  {
    id: "demo-prop-5",
    title: "Pollachi Highway Investment Land",
    slug: "pollachi-highway-investment-land",
    short_description:
      "Illustrative Demo Listing · Scenic multi-acre investment land parcel with clear road access south of Coimbatore.",
    description:
      "Note: This is an illustrative sample property entry for local preview until live inventory is added via the V.V Properties Admin Dashboard.\n\nPositioned along the fast-growing Coimbatore–Pollachi belt, this serene parcel offers fertile soil, mature coconut groves in the surroundings, and wide road accessibility suitable for long-term land banking or farmhouse planning.",
    property_type: "Farmland",
    location: "Kinathukadavu, Coimbatore",
    micro_location: "Coimbatore–Pollachi Belt",
    price: null,
    price_label: "Price on Request",
    price_on_request: true,
    area_value: 2.5,
    area_unit: "Acres",
    plot_dimensions: "Direct Tar Road Frontage",
    availability_status: "Available",
    is_featured: false,
    is_published: true,
    amenities: [
      "Direct Highway Link Access",
      "Perimeter Fencing",
      "Borewell Water Source",
      "Three-Phase EB Line Nearby",
    ],
    nearby_landmarks: [
      "Kinathukadavu Town — 8 mins",
      "Eachanari Bypass — 18 mins",
    ],
    approval_details: null,
    map_url: "https://www.google.com/maps?q=10.8229,77.0185",
    latitude: 10.8229,
    longitude: 77.0185,
    cover_image_url: "/images/farmland-estate.jpg",
    images: [
      {
        id: "demo-img-5a",
        property_id: "demo-prop-5",
        image_url: "/images/farmland-estate.jpg",
        alt_text: "Scenic farmland estate in Coimbatore belt",
        is_cover: true,
        display_order: 0,
      },
    ],
    is_demo: true,
    created_at: "2026-10-29T09:00:00.000Z",
    updated_at: "2026-10-29T09:00:00.000Z",
  },
  {
    id: "demo-prop-7",
    title: "Anaikatti Foothills Managed Farmlands",
    slug: "anaikatti-foothills-managed-farmlands",
    short_description:
      "Illustrative Demo Listing · Lush half-acre and one-acre managed farmland plots bordered by Western Ghats greenery.",
    description:
      "Note: This is an illustrative sample farmland entry for local preview until live farmland inventory is added via the V.V Properties Admin Dashboard.\n\nSurrounded by crisp mountain air along the Anaikatti corridor, these fenced farmland estates feature red-earth fertility, coconut and fruit tree avenues, drip irrigation provisions, and peaceful weekend retreat potential.",
    property_type: "Farmland",
    location: "Anaikatti, Coimbatore",
    micro_location: "Western Ghats Foothills",
    price: 5500000,
    price_label: "₹55 Lakhs / Acre",
    price_on_request: false,
    area_value: 1,
    area_unit: "Acre",
    plot_dimensions: "Managed Acreage Parcels",
    availability_status: "Available",
    is_featured: false,
    is_published: true,
    amenities: [
      "Perimeter Solar Fencing",
      "Drip Irrigation Lines",
      "All-Weather Internal Farm Road",
      "Caretaker & Security Gate",
    ],
    nearby_landmarks: [
      "Anaikatti Junction — 6 mins",
      "Thadagam Road — 18 mins",
      "Saibaba Colony — 35 mins",
    ],
    approval_details: null,
    map_url: null,
    latitude: null,
    longitude: null,
    cover_image_url: "/images/land-investment.jpg",
    images: [
      {
        id: "demo-img-7a",
        property_id: "demo-prop-7",
        image_url: "/images/land-investment.jpg",
        alt_text: "Anaikatti foothills farmland parcel",
        is_cover: true,
        display_order: 0,
      },
    ],
    is_demo: true,
    created_at: "2026-10-27T09:00:00.000Z",
    updated_at: "2026-10-27T09:00:00.000Z",
  },
  {
    id: "demo-prop-6",
    title: "Kalapatti Sky-Terrace Residences",
    slug: "kalapatti-sky-terrace-residences",
    short_description:
      "Illustrative Demo Listing · Low-density contemporary apartments near Airport and IT corridors.",
    description:
      "Note: This is an illustrative sample property entry for local preview until live inventory is added via the V.V Properties Admin Dashboard.\n\nThoughtfully crafted 3 BHK residences in Kalapatti featuring generous balconies, airy living rooms, and quick access to Coimbatore International Airport and IT parks.",
    property_type: "Apartment",
    location: "Kalapatti, Coimbatore",
    micro_location: "Airport – Kalapatti Main Road",
    price: 7800000,
    price_label: "₹78 Lakhs",
    price_on_request: false,
    area_value: 1680,
    area_unit: "sq ft",
    plot_dimensions: "3 BHK · East Facing",
    availability_status: "Available",
    is_featured: false,
    is_published: true,
    amenities: [
      "Lift & Power Backup",
      "Covered Stilt Parking",
      "Terrace Lounge",
      "24/7 Security",
    ],
    nearby_landmarks: [
      "Coimbatore Airport — 9 mins",
      "Tidel Park — 11 mins",
    ],
    approval_details: null,
    map_url: "https://www.google.com/maps?q=11.0706,77.0355",
    latitude: 11.0706,
    longitude: 77.0355,
    cover_image_url: "/images/hero-villa.jpg",
    images: [
      {
        id: "demo-img-6a",
        property_id: "demo-prop-6",
        image_url: "/images/hero-villa.jpg",
        alt_text: "Modern residential facade",
        is_cover: true,
        display_order: 0,
      },
    ],
    is_demo: true,
    created_at: "2026-10-24T09:00:00.000Z",
    updated_at: "2026-10-24T09:00:00.000Z",
  },
];

export const DEMO_REELS: Reel[] = [
  {
    id: "demo-reel-1",
    title: "Vadavalli Foothills Plot Walkthrough",
    description:
      "Illustrative preview reel showcasing paved internal avenues, corner plot orientation, and surrounding foothills.",
    category: "Site Walkthrough",
    location: "Vadavalli, Coimbatore",
    source_type: "hosted_video",
    instagram_url: null,
    video_url: null,
    thumbnail_url: "/images/reel-plot-tour.jpg",
    duration_label: "0:48",
    display_order: 1,
    is_published: true,
    property_id: "demo-prop-2",
    is_demo: true,
    created_at: "2026-11-12T09:00:00.000Z",
    updated_at: "2026-11-12T09:00:00.000Z",
  },
  {
    id: "demo-reel-2",
    title: "Contemporary 4 BHK Villa Architecture Tour",
    description:
      "Illustrative preview reel highlighting double-height living spaces, teak soffits, and sunlit indoor-outdoor flow.",
    category: "Property Tour",
    location: "Saravanampatti, Coimbatore",
    source_type: "hosted_video",
    instagram_url: null,
    video_url: null,
    thumbnail_url: "/images/reel-villa-tour.jpg",
    duration_label: "1:05",
    display_order: 2,
    is_published: true,
    property_id: "demo-prop-1",
    is_demo: true,
    created_at: "2026-11-11T09:00:00.000Z",
    updated_at: "2026-11-11T09:00:00.000Z",
  },
  {
    id: "demo-reel-3",
    title: "Avinashi Corridor Commercial Opportunities",
    description:
      "Illustrative preview reel exploring high-frontage commercial spaces and arterial connectivity in Peelamedu.",
    category: "Location Highlight",
    location: "Peelamedu, Coimbatore",
    source_type: "hosted_video",
    instagram_url: null,
    video_url: null,
    thumbnail_url: "/images/reel-commercial-tour.jpg",
    duration_label: "0:52",
    display_order: 3,
    is_published: true,
    property_id: "demo-prop-4",
    is_demo: true,
    created_at: "2026-11-09T09:00:00.000Z",
    updated_at: "2026-11-09T09:00:00.000Z",
  },
  {
    id: "demo-reel-4",
    title: "Saibaba Colony Neighbourhood Perspectives",
    description:
      "Illustrative preview reel covering central Coimbatore residential pockets and lifestyle conveniences.",
    category: "Latest Update",
    location: "Saibaba Colony, Coimbatore",
    source_type: "hosted_video",
    instagram_url: null,
    video_url: null,
    thumbnail_url: "/images/intro-courtyard.jpg",
    duration_label: "0:41",
    display_order: 4,
    is_published: true,
    property_id: "demo-prop-3",
    is_demo: true,
    created_at: "2026-11-07T09:00:00.000Z",
    updated_at: "2026-11-07T09:00:00.000Z",
  },
  {
    id: "demo-reel-5",
    title: "Buyer Walkthrough & Enquiry Experience",
    description:
      "Illustrative placeholder video slot ready for client stories uploaded or linked via the Admin Dashboard.",
    category: "Customer Testimonial",
    location: "Coimbatore, Tamil Nadu",
    source_type: "hosted_video",
    instagram_url: null,
    video_url: null,
    thumbnail_url: "/images/interior-living.jpg",
    duration_label: "0:58",
    display_order: 5,
    is_published: true,
    property_id: null,
    is_demo: true,
    created_at: "2026-11-05T09:00:00.000Z",
    updated_at: "2026-11-05T09:00:00.000Z",
  },
];

export const DEMO_TESTIMONIALS = [
  {
    id: "demo-rev-1",
    name: "Illustrative Client Feedback 01",
    location: "Coimbatore",
    quote:
      "Placeholder testimonial: Replace with verified client feedback from your V.V Properties buyers in the production release.",
    tag: "Residential Plot",
    isPlaceholder: true,
  },
  {
    id: "demo-rev-2",
    name: "Illustrative Client Feedback 02",
    location: "Saibaba Colony",
    quote:
      "Placeholder testimonial: Clear communication from site visit scheduling through final documentation and handover.",
    tag: "Villa Enquiry",
    isPlaceholder: true,
  },
  {
    id: "demo-rev-3",
    name: "Illustrative Client Feedback 03",
    location: "Saravanampatti",
    quote:
      "Placeholder testimonial: Thoughtfully shortlisted locations aligned with our family commute and budget expectations.",
    tag: "Independent House",
    isPlaceholder: true,
  },
  {
    id: "demo-rev-4",
    name: "Illustrative Client Feedback 04",
    location: "Peelamedu",
    quote:
      "Placeholder testimonial: Prompt site walkthroughs and transparent answers to every question about surrounding growth.",
    tag: "Commercial Space",
    isPlaceholder: true,
  },
];

export const DEFAULT_SITE_COPY: SiteCopy = {
  // Global Navbar & Footer
  nav_home: "Home",
  nav_about: "About",
  nav_projects: "Our Projects",
  nav_services: "Our Services",
  nav_blogs: "Blogs",
  nav_enquire_cta: "Enquire Now",
  footer_headline: "Let's build your future in Coimbatore.",
  footer_cta_button: "Contact us",
  footer_about:
    "V.V Properties is a dedicated real estate developer in Coimbatore, Tamil Nadu, crafting approved residential layouts, bespoke luxury villas, independent homes, apartments, commercial builds, and strategic land developments across Coimbatore's top growth corridors.",
  footer_pages_heading: "Pages",
  footer_projects_heading: "Our Properties",
  footer_locations_heading: "Locations",
  footer_office_heading: "Office & Hours",
  footer_copyright_suffix: "All rights reserved.",
  footer_region_label: "Coimbatore, Tamil Nadu",

  // Home Page
  hero_badge: "V.V PROPERTIES · REAL ESTATE DEVELOPER & BUILDER",
  hero_title_line1: "Build a Legacy.",
  hero_title_line2: "Own Your Future.",
  hero_subtitle:
    "Coimbatore's trusted real estate developer and builder — crafting DTCP/LPA approved plotted communities, bespoke villas, independent homes, and turnkey commercial spaces.",
  hero_primary_cta: "Our Properties",
  hero_secondary_cta: "Talk to Our Builders",
  hero_location_pill: "Saibaba Colony · Coimbatore",
  hero_rating_text: "4.9",
  hero_reviews_link_label: "12 Google reviews · Verified Profile ↗",
  hero_watch_tours_label: "Watch Video Tours",
  reels_tag: "INSTAGRAM & VIDEO TOURS",
  reels_title: "See More. Explore Better.",
  reels_subtitle:
    "Take a closer look at our active developments, construction milestones, and site walkthroughs across Coimbatore.",
  reels_instagram_cta: "Follow on Instagram",
  intro_tag: "WHO WE ARE",
  intro_title: "Building Communities Across Coimbatore.",
  intro_lead:
    "V.V Properties is a premier real estate developer and builder in Coimbatore, Tamil Nadu, developing residential layouts, luxury villas, and commercial spaces built to last.",
  intro_body:
    "From turnkey architectural construction, DTCP/LPA project approvals, and infrastructure development to deed registration, rent & lease, and property management, our engineering and advisory team delivers clarity at every milestone.",
  intro_focus_label: "Local Focus",
  intro_focus_value: "Coimbatore & Surrounding Belts",
  intro_hours_label: "Office Hours",
  intro_hours_value: "9:00 AM – 9:00 PM Daily",
  intro_cta_button: "About V.V Properties",
  services_tag: "OUR SERVICES",
  services_title: "Turnkey Development & Advisory Execution.",
  services_subtitle:
    "From ground-up construction and statutory approvals to infrastructure delivery and management across Coimbatore.",
  services_all_cta: "All Services",
  featured_tag: "OUR PROJECTS & DEVELOPMENTS",
  featured_title: "Developments Worth Owning.",
  featured_view_all_cta: "View All Properties",
  why_tag: "WHY V.V PROPERTIES",
  why_title: "Precision in Every Square Foot.",
  why_subtitle:
    "A quality-first real estate developer and builder delivering clear titles, engineered layouts, and lasting architectural value in Coimbatore.",
  why_pillars: [
    {
      title: "Location-Focused Selection",
      subtitle:
        "Developments positioned across high-livability and growth corridors in Coimbatore.",
      detail: "Saibaba Colony · Saravanampatti · Vadavalli · Peelamedu",
    },
    {
      title: "Transparent Communication",
      subtitle:
        "Clear, straightforward documentation and engineering specifications shared upfront at every stage.",
      detail: "Direct pricing guidance and clear property specifications",
    },
    {
      title: "Engineered Execution",
      subtitle:
        "Thoughtful master-planning and custom villa construction built around your requirements.",
      detail: "Tailored developments built around your budget & timeline",
    },
    {
      title: "End-to-End Delivery",
      subtitle:
        "Dedicated assistance from initial site walkthroughs through registration and key handover.",
      detail: "Accompanied site visits 9 AM – 9 PM daily",
    },
  ],
  categories_tag: "OUR DEVELOPMENTS",
  categories_title: "Developments Across Every Format.",
  categories_subtitle:
    "Explore approved residential plots, custom villas, independent homes, commercial builds, and managed farmlands across Coimbatore.",
  category_cards: [
    {
      title: "Residential Plots",
      subtitle: "Well-planned plotted layouts in growing Coimbatore neighbourhoods.",
    },
    {
      title: "Residential Houses",
      subtitle: "Independent family homes crafted for everyday comfort and privacy.",
    },
    {
      title: "Villas",
      subtitle: "Contemporary luxury residences with generous indoor-outdoor living.",
    },
    {
      title: "Commercial Properties",
      subtitle: "High-visibility retail, studio, and office spaces along key corridors.",
    },
    {
      title: "Farmlands",
      subtitle: "Managed acreage & fertile investment parcels near the Western Ghats.",
    },
  ],
  cta_tag: "START YOUR BUILD",
  cta_title: "Your Next Chapter Starts Here.",
  cta_subtitle:
    "Explore our signature developments — residential plots, luxury villas, custom homes, farmlands, and commercial builds across Coimbatore.",
  cta_button: "Explore Our Properties",
  testimonials_tag: "CLIENT PERSPECTIVES",
  testimonials_title: "Trusted by Buyers in Coimbatore.",
  testimonials_google_cta: "Read All on Google ↗",
  contact_tag: "GET IN TOUCH",
  contact_title: "Let's Build & Plan Your Property.",
  contact_subtitle:
    "Share your preferred Coimbatore corridor, budget, and requirement. Our development & construction team will schedule an on-site visit.",

  // About Page
  about_tag: "ABOUT V.V PROPERTIES",
  about_title_line1: "Focused on Places",
  about_title_line2: "That Matter.",
  about_subtitle:
    "Based in Saibaba Colony, Coimbatore, V.V Properties is a real estate developer and builder delivering residential plots, independent houses, custom villas, commercial spaces, and turnkey construction across Tamil Nadu.",
  about_presence_label: "Coimbatore Presence",
  about_presence_heading: "Rooted in Saibaba Colony",
  about_story_heading: "An engineering-led approach to development and building.",
  about_story_p1:
    "Building a home or developing land is a milestone decision. Rather than acting as a broker, V.V Properties emphasizes attentive planning, clear title verification, solid structural engineering, and honest walkthroughs across Coimbatore's key corridors.",
  about_story_p2:
    "From DTCP-approved residential plots in developing foothills to turnkey custom villas and ready homes, our builders and advisors guide you from initial brief through construction and handover.",
  about_how_tag: "HOW WE WORK",
  about_how_title: "What Guides Every Project.",
  about_principles: [
    {
      title: "Location-First Evaluation",
      subtitle:
        "We develop and build in Coimbatore corridors with strong residential livability, road connectivity, and long-term neighbourhood value.",
    },
    {
      title: "Clear, Honest Conversations",
      subtitle:
        "We share full structural specifications, legal parent documents, pricing, and build milestones upfront without guesswork.",
    },
    {
      title: "Guided Site & Build Visits",
      subtitle:
        "From evaluating an approved plot to walking active construction stages in person, our team coordinates site visits tailored to your schedule.",
    },
    {
      title: "Dedicated End-to-End Support",
      subtitle:
        "Whether you are acquiring a residential plot, building a custom villa, or commissioning a commercial build, we support every milestone.",
    },
  ],

  // Services Page & 6 Cards
  services_page_tag: "OUR SERVICES",
  services_page_title_line1: "End-to-End Development",
  services_page_title_line2: "& Construction in Coimbatore.",
  services_page_subtitle:
    "From turnkey construction and commercial leasing to DTCP/LPA approvals, legal due diligence, Sub-Registrar drafting, and ongoing asset management—discover structured engineering and execution under one roof.",
  services_sectors_tag: "ASSET SECTORS",
  services_sectors_title: "Sectors We Serve.",
  services_sectors_cta_text:
    "Need turnkey construction, approvals, registration, or layout development in Coimbatore?",
  services_sectors_cta_button: "Speak With Our Team",
  service_cards: SERVICES_DATA.map((s) => ({
    slug: s.slug,
    index: s.index,
    title: s.title,
    shortTitle: s.shortTitle,
    tagline: s.tagline,
    summary: s.summary,
    deliverables: [...s.deliverables],
  })),
  asset_sectors: ASSET_SECTORS.map((sec) => ({
    title: sec.title,
    subtitle: sec.desc,
  })),

  // Properties Page
  properties_tag: "OUR PROJECTS",
  properties_title_line1: "Curated Properties",
  properties_title_line2: "in Coimbatore.",
  properties_subtitle:
    "Filter by location, property format, and budget range to find developments aligned with your goals.",

  // Blogs Page
  blogs_tag: "DEVELOPER JOURNAL",
  blogs_title_line1: "Architecture, Land &",
  blogs_title_line2: "Builder Perspectives.",
  blogs_subtitle:
    "Field notes from V.V Properties on Coimbatore residential layouts, DTCP planning, turnkey home engineering, and lasting real estate value.",
  blogs_empty_title: "New Articles Coming Soon",
  blogs_empty_subtitle:
    "Our engineering and development insights are being published shortly. Explore our active residential projects in the meantime.",

  // Contact Page
  contact_page_tag: "CONTACT US",
  contact_page_title_line1: "Let's Build & Plan",
  contact_page_title_line2: "Your Property.",
  contact_page_subtitle:
    "Visit our office in Saibaba Colony, Coimbatore, send an enquiry below, or connect via Google Business Profile and WhatsApp.",
  contact_form_heading: "Send an Enquiry",
  contact_form_subtitle:
    "Fill out the form below and our team will respond promptly.",

  // SEO
  seo_title: "V.V Properties · Real Estate Developer & Builder in Coimbatore",
  seo_description:
    "V.V Properties is a premier real estate developer and builder in Coimbatore, Tamil Nadu — developing DTCP/LPA approved residential plots, custom villas, turnkey homes, and commercial spaces.",
};

export const DEMO_BLOGS: BlogPost[] = [
  {
    id: "demo-blog-1",
    title: "Why Saravanampatti & Kalapatti Lead Coimbatore Residential Development",
    slug: "saravanampatti-kalapatti-coimbatore-development-corridor",
    excerpt:
      "Inside the infrastructure growth, IT corridor connectivity, and DTCP layout standards shaping Coimbatore's fastest-growing residential zones.",
    content:
      "Over the past decade, northern and eastern Coimbatore corridors such as Saravanampatti, Kalapatti, and Keeranatham have transformed from quiet suburban belts into well-connected residential districts.\n\nAs a real estate developer and builder, V.V Properties evaluates every layout site for road width, groundwater reliability, EB feeder access, and proximity to schools and hospitals before breaking ground.\n\nFor homeowners and long-term investors, buying directly from an engineering-led developer ensures blacktop roads, underground stormwater planning, clear parent documents, and transparent timeline execution from foundation to key handover.",
    category: "Development Insights",
    author_name: "V.V Properties Engineering Desk",
    images: ["/images/plot-layout.jpg", "/images/villa-duplex.jpg"],
    is_published: true,
    is_featured: true,
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "demo-blog-2",
    title: "Turnkey Villa Construction in Coimbatore: What to Verify Before Breaking Ground",
    slug: "turnkey-villa-construction-coimbatore-checklist",
    excerpt:
      "Soil testing, structural RCC grades, curing schedules, and statutory LPA approvals — a builder's checklist for stress-free home construction.",
    content:
      "Building an independent residence or duplex villa requires coordinated architectural planning, structural engineering, and disciplined site supervision.\n\nBefore starting construction in Coimbatore, verify soil bearing capacity, setback compliance under Tamil Nadu Combined Development and Building Rules, waterproofing specifications for terraces and wet areas, and stage-wise quality milestones.\n\nAt V.V Properties, our turnkey construction team handles soil investigation, 3D elevation & structural drawings, material procurement, and scheduled client walkthroughs through key handover.",
    category: "Architecture & Construction",
    author_name: "V.V Properties Builders",
    images: ["/images/service-construction.jpg", "/images/interior-living.jpg"],
    is_published: true,
    is_featured: false,
    created_at: "2026-11-24T10:00:00.000Z",
    updated_at: "2026-11-24T10:00:00.000Z",
  },
];
