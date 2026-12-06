export interface ServiceItem {
  index: string;
  slug: string;
  title: string;
  shortTitle: string;
  iconName:
    | "construction"
    | "lease"
    | "approval"
    | "liaison"
    | "registration"
    | "pmc";
  tagline: string;
  summary: string;
  overview: string[];
  deliverables: string[];
  process: { step: string; title: string; detail: string }[];
  image: string;
  cardTheme: "dark" | "sky" | "photo" | "light";
}

export const SERVICES_DATA: ServiceItem[] = [
  {
    index: "01",
    slug: "construction-services",
    title: "Construction Services",
    shortTitle: "Construction",
    iconName: "construction",
    tagline: "Turnkey villas, independent homes, and commercial construction.",
    summary:
      "End-to-end architectural design, RCC structural engineering, turnkey villa construction, independent homes, and commercial buildings in Coimbatore.",
    overview: [
      "From residential villas and custom family homes to boutique commercial showrooms, V.V Properties delivers disciplined civil engineering and timeless architectural execution across Coimbatore.",
      "Every build follows verified soil testing, branded steel and concrete specifications, staged milestone supervision, and transparent BOQ costing—transforming your approved plot into a high-craft space ready for possession.",
    ],
    deliverables: [
      "Turnkey Villa Construction",
      "Custom Independent Homes",
      "Architectural & Structural Design",
      "Commercial Buildings & Showrooms",
      "Interior Finishing & Site Supervision",
    ],
    process: [
      {
        step: "01",
        title: "Concept Brief & Soil Study",
        detail: "Assess plot dimensions, setback norms, soil bearing capacity, and functional lifestyle needs.",
      },
      {
        step: "02",
        title: "Architectural & Structural Drawings",
        detail: "Finalise 3D elevations, floor plans, structural steel schedules, and BOQ estimates.",
      },
      {
        step: "03",
        title: "Stage-Wise Execution",
        detail: "Supervised foundation, RCC framing, masonry, MEP conduits, waterproofing, and elevation finishes.",
      },
      {
        step: "04",
        title: "Quality Audit & Key Handover",
        detail: "Multi-point snag checks, testing, and timely turnkey handover with as-built drawings.",
      },
    ],
    image: "/images/service-construction.jpg",
    cardTheme: "dark",
  },
  {
    index: "02",
    slug: "rent-and-lease-services",
    title: "Rent & Lease Services",
    shortTitle: "Rent & Lease",
    iconName: "lease",
    tagline: "Strategic commercial, industrial, and residential leasing.",
    summary:
      "Leasing solutions for retail stores, offices, commercial centers, apartments, and warehouses.",
    overview: [
      "Finding the right tenant or commercial premises directly shapes operational success and rental yield. V.V Properties connects property owners with qualified businesses and families across Coimbatore's high-demand retail and industrial corridors.",
      "From street-facing retail storefronts and corporate offices to multi-bay warehouses and residential apartments, we assist with property positioning, tenant screening, commercial term alignment, and lease execution.",
    ],
    deliverables: [
      "Retail Stores",
      "Corporate Offices",
      "Commercial Centers",
      "Residential Apartments",
      "Warehouses & Industrial Spaces",
    ],
    process: [
      {
        step: "01",
        title: "Space & Yield Assessment",
        detail: "Review floor plate, power load, parking, frontage, and prevailing corridor rents.",
      },
      {
        step: "02",
        title: "Tenant / Premise Matching",
        detail: "Connect retail brands, offices, logistics operators, and families with suitable spaces.",
      },
      {
        step: "03",
        title: "Commercial Terms Alignment",
        detail: "Coordinate lock-in periods, escalation clauses, fit-out windows, and security deposits.",
      },
      {
        step: "04",
        title: "Lease Handover",
        detail: "Support documentation and smooth possession for both landlord and tenant.",
      },
    ],
    image: "/images/service-lease.jpg",
    cardTheme: "sky",
  },
  {
    index: "03",
    slug: "approval-services",
    title: "Approval Services",
    shortTitle: "Approvals",
    iconName: "approval",
    tagline: "Regulatory clearances for plots, layouts, and building plans.",
    summary:
      "DTCP, LPA, Corporation & Panchayat approvals, building plans, plot layouts, land use conversions, subdivisions, and regularization.",
    overview: [
      "Navigating statutory land and building approvals requires accurate drawings, coordinated filings, and familiarity with local authority norms across Coimbatore Corporation, Town Panchayats, LPA, and DTCP.",
      "V.V Properties supports landowners, developers, and individual homeowners through every regulatory milestone—from plot layout planning and land-use conversions to individual home building plan approvals and plot regularization.",
    ],
    deliverables: [
      "DTCP, LPA, Corporation & Panchayat Approvals",
      "Building Plan Approvals",
      "Individual Home Sanctions",
      "Plot Layout Approvals",
      "Land Use Conversions",
      "Plot Subdivisions",
      "Regularization of Plots",
    ],
    process: [
      {
        step: "01",
        title: "Site & Document Review",
        detail: "Assess survey boundaries, road width norms, zoning classification, and title records.",
      },
      {
        step: "02",
        title: "Technical Drawing Prep",
        detail: "Coordinate compliant layout or building plan submissions per authority guidelines.",
      },
      {
        step: "03",
        title: "Department Filing",
        detail: "Track scrutiny remarks and inspections across DTCP, LPA, Corporation, or Panchayat offices.",
      },
      {
        step: "04",
        title: "Sanction Issuance",
        detail: "Deliver approved plan copies and sanction orders ready for construction or sale.",
      },
    ],
    image: "/images/service-approval.jpg",
    cardTheme: "photo",
  },
  {
    index: "04",
    slug: "liaison-services",
    title: "Liaison Services",
    shortTitle: "Liaison",
    iconName: "liaison",
    tagline: "Thorough legal opinion, due diligence, and feasibility insight.",
    summary:
      "Legal opinion, due diligence, Encumbrance Certificate (EC), VLT, and project feasibility reports.",
    overview: [
      "Sound real estate decisions rest on verified paperwork before a single rupee is committed. Our Liaison Services team coordinates comprehensive background checks, title chain reviews, and statutory verifications so buyers and investors proceed with confidence.",
      "We facilitate independent legal opinions, Encumbrance Certificate (EC) checks, Vacant Land Tax (VLT) verifications, and ground-level feasibility assessments tailored for residential, commercial, and industrial acquisitions.",
    ],
    deliverables: [
      "Independent Legal Opinion",
      "Title & Property Due Diligence",
      "Encumbrance Certificate (EC)",
      "Vacant Land Tax (VLT) Coordination",
      "Site & Project Feasibility Reports",
    ],
    process: [
      {
        step: "01",
        title: "Document Collection",
        detail: "Gather parent deeds, patta/chitta, FMB sketches, and prior tax receipts.",
      },
      {
        step: "02",
        title: "Verification & EC Audit",
        detail: "Cross-check sub-registrar records, revenue entries, and statutory tax clearances.",
      },
      {
        step: "03",
        title: "Legal & Feasibility Review",
        detail: "Obtain structured legal opinion and technical viability notes.",
      },
      {
        step: "04",
        title: "Clearance Summary",
        detail: "Present an actionable due-diligence dossier before agreement signing.",
      },
    ],
    image: "/images/service-liaison.jpg",
    cardTheme: "light",
  },
  {
    index: "05",
    slug: "registration-services",
    title: "Registration Services",
    shortTitle: "Registration",
    iconName: "registration",
    tagline: "Accurate drafting and smooth Sub-Registrar execution.",
    summary:
      "Agreement drafts, sale deed drafts, Power of Attorney (POA) drafts, and Memorandum of Deposit (MOD) drafts.",
    overview: [
      "Precision in legal drafting protects your ownership rights for decades. V.V Properties coordinates clear, accurate preparation of sale agreements, final sale deeds, Power of Attorney instruments, and Memorandum of Deposit of Title Deed (MOD) documents.",
      "From stamp duty calculation and token scheduling to smooth coordination at the Sub-Registrar Office, we remove friction from the final transfer of ownership.",
    ],
    deliverables: [
      "Sale Agreement Drafts",
      "Sale Deed Drafts",
      "Power of Attorney (POA) Drafts",
      "Memorandum of Deposit (MOD) Drafts",
    ],
    process: [
      {
        step: "01",
        title: "Schedule & Party Verification",
        detail: "Verify buyer, seller, witness details, PAN/Aadhaar records, and exact property schedules.",
      },
      {
        step: "02",
        title: "Deed Drafting",
        detail: "Prepare crystal-clear agreement, sale deed, POA, or MOD drafts for review.",
      },
      {
        step: "03",
        title: "Stamp Duty & Slot Booking",
        detail: "Coordinate stamp duty guidance, registration fee challans, and SRO appointment slots.",
      },
      {
        step: "04",
        title: "Registration & Handover",
        detail: "Assist on registration day and follow through until registered document collection.",
      },
    ],
    image: "/images/service-registration.jpg",
    cardTheme: "dark",
  },
  {
    index: "06",
    slug: "property-management-consultancy",
    title: "Property Management Consultancy",
    shortTitle: "Property Management",
    iconName: "pmc",
    tagline: "Ongoing stewardship for residential and commercial assets.",
    summary:
      "End-to-end PMC covering rental management, general property maintenance, and periodic tax updation.",
    overview: [
      "Owning property—especially for busy professionals and NRI families—comes with recurring operational responsibilities. Our Property Management Consultancy (PMC) keeps your Coimbatore asset well-maintained, compliant, and income-producing.",
      "From tenant coordination and rent collection tracking to scheduled property upkeep and municipal/property tax updations, V.V Properties acts as your dependable local custodian.",
    ],
    deliverables: [
      "Rental & Tenant Coordination",
      "General Maintenance & Periodic Inspections",
      "Property & Land Tax Updation",
    ],
    process: [
      {
        step: "01",
        title: "Asset Onboarding",
        detail: "Inspect property condition, utility connections, and current tax/rental records.",
      },
      {
        step: "02",
        title: "Maintenance Plan",
        detail: "Establish preventive upkeep schedules, vendor supervision, and inspection updates.",
      },
      {
        step: "03",
        title: "Rental & Tax Compliance",
        detail: "Track rent renewals, utility bills, and municipal/panchayat tax updations.",
      },
      {
        step: "04",
        title: "Periodic Reporting",
        detail: "Receive clear status updates so your property remains protected year-round.",
      },
    ],
    image: "/images/service-pmc.jpg",
    cardTheme: "sky",
  },
];

export const ASSET_SECTORS = [
  {
    title: "Residential & Living",
    desc: "Plots, villas, apartments, and independent homes.",
  },
  {
    title: "Industrial",
    desc: "Factory sheds and industrial land corridors.",
  },
  {
    title: "Warehousing",
    desc: "Logistics hubs and storage facilities.",
  },
  {
    title: "Retail",
    desc: "High-street storefronts and showrooms.",
  },
  {
    title: "Commercial & Office Spaces",
    desc: "Business centers and corporate workplaces.",
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES_DATA.find((s) => s.slug === slug);
}
