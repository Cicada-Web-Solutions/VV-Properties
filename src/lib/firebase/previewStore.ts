import {
  DEFAULT_SITE_COPY,
  DEFAULT_SITE_SETTINGS,
  DEMO_BLOGS,
  DEMO_PROPERTIES,
  DEMO_REELS,
} from "@/lib/data/demo-data";
import {
  normalizeAvailabilityStatus,
  type BlogPost,
  type Enquiry,
  type Property,
  type Reel,
  type SiteCopy,
  type SiteSettings,
  type SupportTicket,
  type Testimonial,
} from "@/types/database";

export interface PreviewState {
  properties: Property[];
  reels: Reel[];
  blogs: BlogPost[];
  tickets: SupportTicket[];
  enquiries: Enquiry[];
  testimonials: Testimonial[];
  settings: SiteSettings;
  siteCopy: SiteCopy;
}

const STORAGE_KEY = "vv_properties_firebase_preview_v1";
const EVENT_NAME = "vv-preview-updated";

function getDefaultState(): PreviewState {
  return {
    properties: [...DEMO_PROPERTIES],
    reels: [...DEMO_REELS],
    blogs: [...DEMO_BLOGS],
    tickets: [],
    enquiries: [],
    testimonials: [],
    settings: { ...DEFAULT_SITE_SETTINGS },
    siteCopy: { ...DEFAULT_SITE_COPY },
  };
}

export const previewStore = {
  getSnapshot(): PreviewState {
    if (typeof window === "undefined") {
      return getDefaultState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw) as Partial<PreviewState>;
      return {
        properties: Array.isArray(parsed.properties)
          ? parsed.properties.map((p) => ({
              ...p,
              availability_status: normalizeAvailabilityStatus(
                p.availability_status
              ),
            }))
          : [...DEMO_PROPERTIES],
        reels: Array.isArray(parsed.reels) ? parsed.reels : [...DEMO_REELS],
        blogs: Array.isArray(parsed.blogs) ? parsed.blogs : [...DEMO_BLOGS],
        tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
        enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
        testimonials: Array.isArray(parsed.testimonials)
          ? parsed.testimonials
          : [],
        settings: {
          ...DEFAULT_SITE_SETTINGS,
          ...(parsed.settings ?? {}),
        },
        siteCopy: {
          ...DEFAULT_SITE_COPY,
          ...(parsed.siteCopy ?? {}),
        },
      };
    } catch {
      return getDefaultState();
    }
  },

  saveSnapshot(next: PreviewState): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(EVENT_NAME));
    } catch {
      // Ignore quota errors
    }
  },

  mutate(updater: (draft: PreviewState) => void): PreviewState {
    const current = this.getSnapshot();
    const draft: PreviewState = {
      properties: [...current.properties],
      reels: [...current.reels],
      blogs: [...current.blogs],
      tickets: [...current.tickets],
      enquiries: [...current.enquiries],
      testimonials: [...current.testimonials],
      settings: {
        ...current.settings,
        hero_images: [...(current.settings.hero_images ?? [])],
        hero_banners: current.settings.hero_banners
          ? current.settings.hero_banners.map((b) => ({ ...b }))
          : undefined,
      },
      siteCopy: { ...current.siteCopy },
    };
    updater(draft);
    this.saveSnapshot(draft);
    return draft;
  },

  reset(): PreviewState {
    const fresh = getDefaultState();
    this.saveSnapshot(fresh);
    return fresh;
  },

  subscribe(listener: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const onCustom = () => listener();
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) listener();
    };
    window.addEventListener(EVENT_NAME, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  },
};
