"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookOpen,
  Building2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Globe,
  HardDrive,
  Images,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  LogOut,
  MessageCircle,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Star,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import { signOutAdmin } from "@/lib/firebase/auth";
import { firebaseRepo } from "@/lib/firebase/repository";
import { previewStore } from "@/lib/firebase/previewStore";
import { DEFAULT_SITE_COPY } from "@/lib/data/demo-data";
import {
  shouldBypassImageOptimizer,
  uploadMediaAsset,
} from "@/lib/firebase/storage";
import { adminLogs, downloadTextFile } from "@/lib/firebase/logs";
import {
  VERIFIED_GMB_REVIEWS,
  type GoogleReviewsPayload,
} from "@/lib/data/google-reviews";
import {
  autoPruneUnusedMedia,
  deleteMediaLibraryItem,
  fetchMediaAndStorageStats,
  formatStorageBytes,
  SPARK_FIRESTORE_QUOTA_BYTES,
  type MediaLibraryItem,
  type SiteReferencedMediaItem,
  type StorageUsageStats,
} from "@/lib/firebase/mediaLibrary";
import {
  ENQUIRY_NOTIFICATION_EMAILS,
  ENQUIRY_STATUSES,
  type AdminRole,
  type BlogPost,
  type Enquiry,
  type EnquiryStatus,
  type HeroBannerItem,
  type Property,
  type Reel,
  type SiteCopy,
  type SiteSettings,
  type SupportTicket,
  type Testimonial,
} from "@/types/database";
import {
  buildWhatsAppUrl,
  cn,
  formatPropertyPrice,
} from "@/lib/utils/format";
import { PropertyEditorModal } from "./PropertyEditorModal";
import { ReelEditorModal } from "./ReelEditorModal";
import { TestimonialEditorModal } from "./TestimonialEditorModal";
import { AdminSettingsTab } from "./AdminSettingsTab";
import { AdminLogsTab } from "./AdminLogsTab";
import { AdminStorageTab } from "./AdminStorageTab";
import { AdminBlogsTab } from "./AdminBlogsTab";
import { AdminCopyTab } from "./AdminCopyTab";
import { AdminTicketsTab } from "./AdminTicketsTab";

interface AdminDashboardClientProps {
  adminEmail: string;
  adminRole: AdminRole;
  mode: "live" | "preview";
  initialPermissionDenied?: boolean;
  initialProperties: Property[];
  initialReels: Reel[];
  initialEnquiries: Enquiry[];
  initialTestimonials: Testimonial[];
  initialBlogs?: BlogPost[];
  initialTickets?: SupportTicket[];
  initialSettings: SiteSettings;
  initialSiteCopy?: SiteCopy;
}

type AdminTab =
  | "overview"
  | "hero"
  | "properties"
  | "blogs"
  | "reels"
  | "testimonials"
  | "enquiries"
  | "copy"
  | "tickets"
  | "storage"
  | "logs"
  | "settings";

const HERO_DEFAULTS = [
  "/images/hero-villa.jpg",
  "/images/villa-duplex.jpg",
  "/images/intro-courtyard.jpg",
  "/images/independent-house.jpg",
  "/images/plot-layout.jpg",
  "/images/commercial-hub.jpg",
  "/images/cta-twilight.jpg",
];

function deriveHeroBanners(settings: SiteSettings): HeroBannerItem[] {
  if (settings.hero_banners && settings.hero_banners.length > 0) {
    return settings.hero_banners.slice(0, 7);
  }
  const imgs =
    settings.hero_images && settings.hero_images.length > 0
      ? settings.hero_images.slice(0, 7)
      : HERO_DEFAULTS;
  return imgs.map((url, idx) => ({
    id: `banner-${idx + 1}`,
    image_url: url,
    caption: "",
    is_active: true,
    display_order: idx,
  }));
}

export function AdminDashboardClient({
  adminEmail,
  adminRole,
  mode,
  initialPermissionDenied = false,
  initialProperties,
  initialReels,
  initialEnquiries,
  initialTestimonials,
  initialBlogs = [],
  initialTickets = [],
  initialSettings,
  initialSiteCopy = DEFAULT_SITE_COPY,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const canDelete = adminRole === "super_admin";
  const isNotificationRecipient = (ENQUIRY_NOTIFICATION_EMAILS as readonly string[]).includes(
    adminEmail.trim().toLowerCase()
  );

  const [tab, setTab] = useState<AdminTab>(() => {
    if (typeof window === "undefined") return "overview";
    const param = new URLSearchParams(window.location.search).get("tab");
    if (
      param === "overview" ||
      param === "hero" ||
      param === "properties" ||
      param === "blogs" ||
      param === "reels" ||
      param === "testimonials" ||
      param === "enquiries" ||
      param === "copy" ||
      param === "tickets" ||
      param === "storage" ||
      param === "logs" ||
      param === "settings"
    ) {
      return param;
    }
    return "overview";
  });

  const [permissionDenied, setPermissionDenied] = useState(
    initialPermissionDenied
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [reels, setReels] = useState<Reel[]>(initialReels);
  const [enquiries, setEnquiries] = useState<Enquiry[]>(initialEnquiries);
  const [testimonials, setTestimonials] =
    useState<Testimonial[]>(initialTestimonials);
  const [blogs, setBlogs] = useState<BlogPost[]>(initialBlogs);
  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);
  const [siteCopy, setSiteCopy] = useState<SiteCopy>(initialSiteCopy);
  const [settings, setSettingsState] = useState<SiteSettings>(initialSettings);
  const [pushPermission, setPushPermission] = useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const [liveEnquiryAlert, setLiveEnquiryAlert] = useState<Enquiry | null>(null);
  const knownEnquiryIdsRef = useRef<Set<string>>(
    new Set(initialEnquiries.map((e) => e.id))
  );
  const settingsDirtyRef = useRef(false);

  const setSettings: React.Dispatch<React.SetStateAction<SiteSettings>> =
    useCallback((updater) => {
      settingsDirtyRef.current = true;
      setSettingsState(updater);
    }, []);

  const [editingProperty, setEditingProperty] = useState<
    Property | null | undefined
  >(undefined);
  const [editingReel, setEditingReel] = useState<Reel | null | undefined>(
    undefined
  );
  const [editingTestimonial, setEditingTestimonial] = useState<
    Testimonial | null | undefined
  >(undefined);

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<
    number | "bulk" | null
  >(null);
  const [slideUploadProgress, setSlideUploadProgress] = useState(0);
  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaLibraryItem[]>([]);
  const [siteMediaItems, setSiteMediaItems] = useState<
    SiteReferencedMediaItem[]
  >([]);
  const [storageStats, setStorageStats] = useState<StorageUsageStats>({
    usedBytes: 0,
    quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
    availableBytes: SPARK_FIRESTORE_QUOTA_BYTES,
    percentUsed: 0,
    mediaBytes: 0,
    mediaCount: 0,
    unusedMediaCount: 0,
    dataBytes: 0,
    dataDocCount: 0,
  });
  const [refreshingStorage, setRefreshingStorage] = useState(false);
  const [clearingStorage, setClearingStorage] = useState(false);
  const [googleReviews, setGoogleReviews] =
    useState<GoogleReviewsPayload>(VERIFIED_GMB_REVIEWS);
  const [syncingGoogleReviews, setSyncingGoogleReviews] = useState(false);

  const syncGoogleReviews = useCallback(
    async (fresh = false) => {
      setSyncingGoogleReviews(true);
      try {
        const params = new URLSearchParams();
        if (settings.google_place_id?.trim()) {
          params.set("placeId", settings.google_place_id.trim());
        }
        if (fresh) params.set("fresh", "1");
        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`/api/google-reviews${qs}`);
        if (res.ok) {
          const payload = (await res.json()) as GoogleReviewsPayload;
          if (payload && Array.isArray(payload.reviews)) {
            setGoogleReviews(payload);
            if (fresh) {
              void adminLogs.append(
                "GOOGLE_REVIEWS_SYNCED",
                `Synced ${payload.reviews.length} reviews (${payload.source})`
              );
            }
          }
        }
      } catch {
        // Keep current snapshot on offline/network error
      } finally {
        setSyncingGoogleReviews(false);
      }
    },
    [settings.google_place_id]
  );

  useEffect(() => {
    let active = true;
    const placeParam = settings.google_place_id?.trim()
      ? `?placeId=${encodeURIComponent(settings.google_place_id.trim())}`
      : "";
    void fetch(`/api/google-reviews${placeParam}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: GoogleReviewsPayload | null) => {
        if (!active || !payload || !Array.isArray(payload.reviews)) return;
        setGoogleReviews(payload);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [settings.google_place_id]);

  const loadStorageUsage = useCallback(async () => {
    setRefreshingStorage(true);
    try {
      const res = await fetchMediaAndStorageStats();
      setMediaItems(res.mediaItems);
      setSiteMediaItems(res.siteMediaItems);
      setStorageStats(res.stats);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to calculate storage usage."
      );
    } finally {
      setRefreshingStorage(false);
    }
  }, []);

  // Register PWA service worker for Paul & Sarankanth mobile/browser notifications
  useEffect(() => {
    if (
      isNotificationRecipient &&
      typeof window !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [isNotificationRecipient]);

  const enableMobileNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPushPermission(perm);
  };

  // Safely and idempotently migrate any legacy property statuses (e.g., Available -> Ongoing)
  useEffect(() => {
    void firebaseRepo.migrateLegacyPropertyStatuses().catch(() => null);
  }, []);

  // Live Firestore subscriptions for Admin Dashboard (cross-device sync + live enquiries)
  useEffect(() => {
    const unsub = firebaseRepo.subscribeAdminData({
      onProperties: setProperties,
      onReels: setReels,
      onBlogs: setBlogs,
      onTickets: setTickets,
      onSiteCopy: setSiteCopy,
      onEnquiries: (nextList) => {
        setEnquiries(nextList);
        const unseen = nextList.find(
          (item) => !knownEnquiryIdsRef.current.has(item.id)
        );
        if (unseen) {
          knownEnquiryIdsRef.current.add(unseen.id);
          if (isNotificationRecipient) {
            setLiveEnquiryAlert(unseen);
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              const title = `New Enquiry: ${unseen.name}`;
              const body = `${unseen.phone}${
                unseen.property_title ? ` · ${unseen.property_title}` : ""
              }\n${unseen.message}`;
              if ("serviceWorker" in navigator) {
                void navigator.serviceWorker.ready
                  .then((reg) =>
                    reg.showNotification(title, {
                      body,
                      icon: "/assets/logo.png",
                      badge: "/assets/logo.png",
                      data: { url: "/admin?tab=enquiries" },
                    })
                  )
                  .catch(() => {
                    new Notification(title, { body, icon: "/assets/logo.png" });
                  });
              } else {
                new Notification(title, { body, icon: "/assets/logo.png" });
              }
            }
          }
        }
        nextList.forEach((item) => knownEnquiryIdsRef.current.add(item.id));
      },
      onTestimonials: setTestimonials,
      onSettings: (nextSettings) => {
        if (!settingsDirtyRef.current) {
          setSettingsState(nextSettings);
        }
      },
      onPermissionDenied: setPermissionDenied,
    });
    return () => unsub();
  }, [isNotificationRecipient]);

  useEffect(() => {
    let active = true;
    void fetchMediaAndStorageStats()
      .then(async (res) => {
        if (!active) return;
        setMediaItems(res.mediaItems);
        setSiteMediaItems(res.siteMediaItems);
        setStorageStats(res.stats);
        if (canDelete && res.stats.unusedMediaCount > 0) {
          const pruned = await autoPruneUnusedMedia({
            graceMs: 5 * 60 * 1000,
          }).catch(() => ({ deletedCount: 0, freedBytes: 0 }));
          if (active && pruned.deletedCount > 0) {
            const refreshed = await fetchMediaAndStorageStats().catch(() => null);
            if (active && refreshed) {
              setMediaItems(refreshed.mediaItems);
              setSiteMediaItems(refreshed.siteMediaItems);
              setStorageStats(refreshed.stats);
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canDelete]);

  const refreshData = async () => {
    setActionError(null);
    try {
      const [data, storageRes] = await Promise.all([
        firebaseRepo.fetchAllAdminData(),
        fetchMediaAndStorageStats(),
      ]);
      setProperties(data.properties);
      setReels(data.reels);
      setEnquiries(data.enquiries);
      setTestimonials(data.testimonials);
      setBlogs(data.blogs);
      setTickets(data.tickets);
      setSiteCopy(data.siteCopy);
      settingsDirtyRef.current = false;
      setSettingsState(data.settings);
      setPermissionDenied(Boolean(data.permissionDenied));
      setMediaItems(storageRes.mediaItems);
      setSiteMediaItems(storageRes.siteMediaItems);
      setStorageStats(storageRes.stats);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to refresh dashboard data."
      );
    }
  };

  const handleClearAllStorage = async () => {
    if (!canDelete) return;
    if (
      !confirm(
        "WARNING: This will erase ALL stored data — uploaded media library photos, properties, reels, blogs, tickets, testimonials, enquiries, activity logs, and custom site settings. Continue?"
      )
    ) {
      return;
    }
    setClearingStorage(true);
    setActionError(null);
    try {
      await firebaseRepo.clearAllStorage();
      await refreshData();
      setSettingsStatus("All storage and database collections were erased.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to clear storage."
      );
    } finally {
      setClearingStorage(false);
    }
  };

  const handleResetPreviewData = async () => {
    if (
      !confirm(
        "Reset local preview properties, reels, testimonials, and settings back to defaults?"
      )
    )
      return;
    previewStore.reset();
    await refreshData();
  };

  const handleLogout = async () => {
    await signOutAdmin();
    router.push("/admin/login");
  };

  const deleteProperty = async (id: string) => {
    if (!canDelete) return;
    if (
      !confirm(
        "Delete this property and automatically remove its unused uploaded images?"
      )
    )
      return;
    setBusyId(id);
    setActionError(null);
    try {
      await firebaseRepo.deleteProperty(id);
      await loadStorageUsage();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete property."
      );
    } finally {
      setBusyId(null);
    }
  };

  const togglePropertyPublished = async (p: Property) => {
    setBusyId(p.id);
    setActionError(null);
    try {
      await firebaseRepo.setPropertyPublished(p.id, !p.is_published);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update property visibility."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setActionError(null);
    try {
      await firebaseRepo.seedInitialData();
      await refreshData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to seed starter listings."
      );
    } finally {
      setSeeding(false);
    }
  };

  const deleteReel = async (id: string) => {
    if (!canDelete) return;
    if (!confirm("Delete this reel?")) return;
    setBusyId(id);
    setActionError(null);
    try {
      await firebaseRepo.deleteReel(id);
      await loadStorageUsage();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete reel."
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleGoogleReviewVisibility = async (
    reviewId: string,
    authorName: string
  ) => {
    setBusyId(reviewId);
    setActionError(null);
    const currentHidden = new Set(settings.hidden_google_review_ids ?? []);
    const willHide = !currentHidden.has(reviewId);
    if (willHide) currentHidden.add(reviewId);
    else currentHidden.delete(reviewId);

    const nextSettings: SiteSettings = {
      ...settings,
      hidden_google_review_ids: Array.from(currentHidden),
    };
    setSettingsState(nextSettings);

    try {
      await firebaseRepo.saveSettings(nextSettings);
      await adminLogs.append(
        willHide ? "GOOGLE_REVIEW_HIDDEN" : "GOOGLE_REVIEW_SHOWN",
        `${authorName} (${reviewId})`
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update Google review visibility."
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleTestimonialPublished = async (t: Testimonial) => {
    setBusyId(t.id);
    setActionError(null);
    try {
      await firebaseRepo.setTestimonialPublished(t.id, !t.is_published);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update testimonial visibility."
      );
    } finally {
      setBusyId(null);
    }
  };

  const deleteTestimonial = async (id: string) => {
    if (!canDelete) return;
    if (!confirm("Delete this testimonial permanently?")) return;
    setBusyId(id);
    setActionError(null);
    try {
      await firebaseRepo.deleteTestimonial(id);
      await loadStorageUsage();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete testimonial."
      );
    } finally {
      setBusyId(null);
    }
  };

  const updateEnquiry = async (
    id: string,
    status: EnquiryStatus,
    internal_notes: string
  ) => {
    setBusyId(id);
    setActionError(null);
    try {
      await firebaseRepo.updateEnquiry(id, status, internal_notes);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update enquiry."
      );
      throw err;
    } finally {
      setBusyId(null);
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!canDelete) return;
    if (!confirm("Delete this enquiry?")) return;
    setBusyId(id);
    setActionError(null);
    try {
      await firebaseRepo.deleteEnquiry(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete enquiry."
      );
    } finally {
      setBusyId(null);
    }
  };

  const deleteAllEnquiries = async () => {
    if (!canDelete) return;
    if (
      !confirm(
        `Delete all ${enquiries.length} enquiries permanently? Consider exporting first.`
      )
    )
      return;
    setBusyId("all-enquiries");
    setActionError(null);
    try {
      await firebaseRepo.deleteAllEnquiries();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete all enquiries."
      );
    } finally {
      setBusyId(null);
    }
  };

  const exportEnquiriesTxt = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const lines = enquiries.map((e, i) =>
      [
        `#${i + 1} | ${e.created_at} | Status: ${e.status}`,
        `Name: ${e.name} | Phone: ${e.phone}${e.email ? ` | Email: ${e.email}` : ""}`,
        `Property: ${e.property_title || "-"} | Type: ${
          e.interested_property_type || "-"
        } | Location: ${e.preferred_location || "-"} | Budget: ${
          e.budget_range || "-"
        }`,
        `Message: ${e.message || "-"}`,
        e.internal_notes ? `Internal Notes: ${e.internal_notes}` : null,
        "------------------------------------------------------------------------",
      ]
        .filter(Boolean)
        .join("\n")
    );
    const header = `V.V PROPERTIES — ENQUIRIES EXPORT (${enquiries.length} records)\nExported: ${new Date().toISOString()}\n========================================================================\n\n`;
    downloadTextFile(
      `vv-properties-enquiries-${dateStamp}.txt`,
      header + lines.join("\n")
    );
  };

  const exportEnquiriesCsv = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const esc = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
    const rows = [
      [
        "Date",
        "Name",
        "Phone",
        "Email",
        "Status",
        "Property",
        "Type",
        "Location",
        "Budget",
        "Message",
        "Notes",
        "Source Page",
      ].join(","),
      ...enquiries.map((e) =>
        [
          esc(e.created_at),
          esc(e.name),
          esc(e.phone),
          esc(e.email),
          esc(e.status),
          esc(e.property_title),
          esc(e.interested_property_type),
          esc(e.preferred_location),
          esc(e.budget_range),
          esc(e.message),
          esc(e.internal_notes),
          esc(e.source_page),
        ].join(",")
      ),
    ];
    downloadTextFile(
      `vv-properties-enquiries-${dateStamp}.csv`,
      rows.join("\n"),
      "text/csv;charset=utf-8"
    );
  };

  const applyBannerUpdate = (
    updater: (banners: HeroBannerItem[]) => HeroBannerItem[]
  ) => {
    setSettings((prev) => {
      const nextBanners = updater(deriveHeroBanners(prev))
        .slice(0, 7)
        .map((b, idx) => ({ ...b, display_order: idx }));
      const activeUrls = nextBanners
        .filter((b) => b.is_active && b.image_url.trim())
        .map((b) => b.image_url.trim());
      return {
        ...prev,
        hero_banners: nextBanners,
        hero_images:
          activeUrls.length > 0
            ? activeUrls
            : nextBanners.map((b) => b.image_url).filter(Boolean),
      };
    });
  };

  const currentHeroBanners = deriveHeroBanners(settings);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsStatus(null);
    setActionError(null);
    try {
      await firebaseRepo.saveSettings(settings);
      settingsDirtyRef.current = false;
      setSettingsStatus(
        mode === "live"
          ? "Settings saved to Firebase Firestore and synced live."
          : "Settings saved in Preview Mode and synced to your live frontend."
      );
      await loadStorageUsage();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save settings.";
      setSettingsStatus(msg);
      setActionError(msg);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setActionError(null);
    try {
      const uploaded = await uploadMediaAsset(file, "brand-assets");
      setSettings((prev) => ({ ...prev, logo_url: uploaded.url }));
      await loadStorageUsage();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Logo upload failed.";
      setSettingsStatus(msg);
      setActionError(msg);
    }
  };

  const handleHeroImageUpload = async (index: number, file: File) => {
    setUploadingSlideIdx(index);
    setSlideUploadProgress(0);
    setSettingsStatus(null);
    setActionError(null);
    try {
      const uploaded = await uploadMediaAsset(file, "banners", (pct) =>
        setSlideUploadProgress(pct)
      );
      applyBannerUpdate((banners) =>
        banners.map((b, i) =>
          i === index ? { ...b, image_url: uploaded.url } : b
        )
      );
      await loadStorageUsage();
      setSettingsStatus(
        `Uploaded "${file.name}" into Firebase and assigned to Slide #${
          index + 1
        }. Click "Save Hero Carousel" to publish.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Hero image upload failed.";
      setSettingsStatus(msg);
      setActionError(msg);
    } finally {
      setUploadingSlideIdx(null);
      setSlideUploadProgress(0);
    }
  };

  const handleBulkHeroUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploadingSlideIdx("bulk");
    setSlideUploadProgress(0);
    setSettingsStatus(null);
    setActionError(null);
    try {
      const toUpload = Array.from(files);
      const uploadedUrls: string[] = [];
      for (let i = 0; i < toUpload.length; i++) {
        const file = toUpload[i];
        const uploaded = await uploadMediaAsset(file, "banners", (pct) => {
          const overall = Math.round(((i + pct / 100) / toUpload.length) * 100);
          setSlideUploadProgress(overall);
        });
        uploadedUrls.push(uploaded.url);
      }

      let addedCount = 0;
      applyBannerUpdate((banners) => {
        const next = [...banners];
        for (const url of uploadedUrls) {
          if (next.length < 7) {
            next.push({
              id: `banner-${Date.now()}-${next.length}`,
              image_url: url,
              caption: "",
              is_active: true,
              display_order: next.length,
            });
            addedCount++;
          }
        }
        return next;
      });

      await loadStorageUsage();
      setSettingsStatus(
        addedCount > 0
          ? `Uploaded ${uploadedUrls.length} photo(s) to Firebase and added ${addedCount} to the carousel. Click "Save Hero Carousel" to apply.`
          : `Uploaded ${uploadedUrls.length} photo(s) to Firebase Media Library below. Remove a slide if all 7 slots are full.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Hero image upload failed.";
      setSettingsStatus(msg);
      setActionError(msg);
    } finally {
      setUploadingSlideIdx(null);
      setSlideUploadProgress(0);
    }
  };

  const appendMediaToHero = (url: string) => {
    if (currentHeroBanners.length >= 7) {
      setSettingsStatus(
        "Hero carousel has 7 slides (max). Remove a slide first before adding another."
      );
      return;
    }
    applyBannerUpdate((banners) => [
      ...banners,
      {
        id: `banner-${Date.now()}`,
        image_url: url,
        caption: "",
        is_active: true,
        display_order: banners.length,
      },
    ]);
    setSettingsStatus(
      'Added photo to Hero Carousel. Click "Save Hero Carousel" to publish.'
    );
  };

  const handleDeleteMediaItem = async (item: MediaLibraryItem) => {
    if (!canDelete) return;
    if (
      !confirm(
        `Delete "${item.fileName}" permanently from Firebase? Any slide or property referencing it will lose the image.`
      )
    )
      return;
    setBusyId(item.id);
    setActionError(null);
    try {
      await deleteMediaLibraryItem(item.id);
      await loadStorageUsage();
      setSettingsStatus(`Deleted "${item.fileName}" from Firebase storage.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete media item."
      );
    } finally {
      setBusyId(null);
    }
  };

  const updateHeroImageUrl = (index: number, url: string) => {
    applyBannerUpdate((banners) =>
      banners.map((b, i) => (i === index ? { ...b, image_url: url } : b))
    );
  };

  const toggleHeroSlideActive = (index: number) => {
    const activeCount = currentHeroBanners.filter((b) => b.is_active).length;
    const target = currentHeroBanners[index];
    if (target?.is_active && activeCount <= 1) {
      setSettingsStatus("At least 1 hero slide must remain active.");
      return;
    }
    applyBannerUpdate((banners) =>
      banners.map((b, i) =>
        i === index ? { ...b, is_active: !b.is_active } : b
      )
    );
  };

  const moveHeroSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    applyBannerUpdate((banners) => {
      if (target < 0 || target >= banners.length) return banners;
      const copy = [...banners];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const addHeroSlide = () => {
    applyBannerUpdate((banners) => {
      if (banners.length >= 7) return banners;
      return [
        ...banners,
        {
          id: `banner-${Date.now()}`,
          image_url: HERO_DEFAULTS[banners.length % HERO_DEFAULTS.length],
          caption: "",
          is_active: true,
          display_order: banners.length,
        },
      ];
    });
  };

  const removeHeroSlide = (index: number) => {
    applyBannerUpdate((banners) => {
      if (banners.length <= 1) return banners;
      const next = banners.filter((_, i) => i !== index);
      if (!next.some((b) => b.is_active) && next.length > 0) {
        next[0] = { ...next[0], is_active: true };
      }
      return next;
    });
  };

  const stats = {
    total: properties.length,
    ongoing: properties.filter((p) => p.availability_status === "Ongoing")
      .length,
    soldOut: properties.filter((p) => p.availability_status === "Sold Out")
      .length,
    prelaunch: properties.filter((p) => p.availability_status === "Prelaunch")
      .length,
    upcoming: properties.filter((p) => p.availability_status === "Upcoming")
      .length,
    featured: properties.filter((p) => p.is_featured).length,
    enquiries: enquiries.length,
    newEnquiries: enquiries.filter((e) => e.status === "New").length,
    openTickets: tickets.filter((t) => t.status !== "Closed").length,
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "hero", label: "Hero Carousel", icon: Images },
    { id: "properties", label: "Properties", icon: Building2 },
    { id: "blogs", label: "Blogs", icon: BookOpen },
    { id: "reels", label: "Reels & Tours", icon: Film },
    { id: "testimonials", label: "Testimonials", icon: Star },
    { id: "enquiries", label: "Enquiries", icon: MessageSquare },
    { id: "copy", label: "Copy", icon: Type },
    { id: "tickets", label: "Tickets", icon: LifeBuoy },
    { id: "storage", label: "Storage", icon: HardDrive },
    { id: "logs", label: "Logs", icon: FileText },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#111111] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-68 bg-[#090D12] text-white p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-3 pb-6 border-b border-white/15">
            <div className="h-10 w-10 rounded-xl bg-white p-1 flex items-center justify-center">
              <Image
                src={settings.logo_url || "/assets/logo.png"}
                alt="V.V Properties"
                width={36}
                height={36}
                unoptimized={shouldBypassImageOptimizer(settings.logo_url)}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="font-semibold text-sm">V.V Properties</p>
              <p className="text-[11px] text-[#38BDF8] truncate max-w-[150px]">
                {adminEmail}
              </p>
              <span
                className={cn(
                  "mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium",
                  mode === "live"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-[#38BDF8]/20 text-[#38BDF8]"
                )}
              >
                {mode === "live" ? "Firebase Live" : "Preview Sync"}
              </span>
            </div>
          </div>

          <nav className="mt-6 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors",
                    active
                      ? "bg-[#38BDF8] text-[#090D12]"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === "enquiries" && stats.newEnquiries > 0 && (
                    <span className="ml-auto rounded-full bg-white text-[#090D12] px-2 py-0.5 text-[11px] font-semibold">
                      {stats.newEnquiries}
                    </span>
                  )}
                  {item.id === "storage" && storageStats.unusedMediaCount > 0 && (
                    <span
                      title="Unused uploaded images"
                      className="ml-auto rounded-full bg-amber-400 text-[#090D12] px-2 py-0.5 text-[11px] font-semibold"
                    >
                      {storageStats.unusedMediaCount}
                    </span>
                  )}
                  {item.id === "tickets" && stats.openTickets > 0 && (
                    <span
                      title="Open support tickets"
                      className="ml-auto rounded-full bg-[#38BDF8] text-[#090D12] px-2 py-0.5 text-[11px] font-semibold"
                    >
                      {stats.openTickets}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-white/15 flex lg:flex-col gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-white/75 hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" />
            <span>View Live Site</span>
          </Link>
          {mode === "preview" && (
            <button
              type="button"
              onClick={handleResetPreviewData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-white/75 hover:bg-white/10 hover:text-[#38BDF8]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Preview Data</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-red-300 hover:bg-red-500/15"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl">
        {isNotificationRecipient && pushPermission === "default" && (
          <div className="mb-5 rounded-2xl border border-[#38BDF8]/60 bg-[#E0F2FE] px-4 py-3 text-xs sm:text-sm text-[#090D12] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-[#0284C7] shrink-0" />
              <span>
                Enable instant mobile &amp; browser alerts for new customer
                enquiries ({adminEmail}).
              </span>
            </div>
            <button
              type="button"
              onClick={() => void enableMobileNotifications()}
              className="rounded-full bg-[#090D12] text-white px-4 py-1.5 text-xs font-medium hover:bg-[#0284C7] transition-colors"
            >
              Enable Alerts
            </button>
          </div>
        )}

        {liveEnquiryAlert && (
          <div className="mb-5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BellRing className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                <strong>New Enquiry:</strong> {liveEnquiryAlert.name} (
                {liveEnquiryAlert.phone})
                {liveEnquiryAlert.property_title
                  ? ` — ${liveEnquiryAlert.property_title}`
                  : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab("enquiries");
                  setLiveEnquiryAlert(null);
                }}
                className="rounded-full bg-emerald-600 text-white px-3 py-1 text-xs font-medium"
              >
                View
              </button>
              <button
                type="button"
                onClick={() => setLiveEnquiryAlert(null)}
                aria-label="Dismiss notification"
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Dismiss error"
              className="text-red-500 hover:text-red-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {permissionDenied && mode === "live" && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold">
                Firestore Security Rules Needed in Firebase Console
              </p>
              <p className="mt-0.5 text-xs text-amber-900">
                You are signed in as <strong>{adminEmail}</strong>, but Cloud
                Firestore denied access to one or more admin collections. Verify
                your admin record in Settings, then publish{" "}
                <code>admin-portal/backend/firestore.rules</code> in Firebase
                Console → Firestore Database → Rules and retry sync.
              </p>
            </div>
            <button
              type="button"
              onClick={refreshData}
              className="rounded-full bg-[#090D12] text-white px-4 py-2 text-xs font-medium hover:bg-[#0284C7] transition-colors"
            >
              Retry Live Sync
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                  Dashboard Overview
                </h1>
                <p className="text-sm text-[#737373]">
                  Manage live listings, reels, testimonials, customer enquiries,
                  and business settings.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setTab("properties");
                    setEditingProperty(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Properties</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Total Properties", val: stats.total },
                { label: "Ongoing", val: stats.ongoing },
                { label: "Featured", val: stats.featured },
                { label: "Total Enquiries", val: stats.enquiries },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-white border border-[#E2E8F0] p-5"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-semibold text-[#111111]">
                    {card.val}
                  </p>
                </div>
              ))}
            </div>

            {/* Storage */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                    <HardDrive className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-semibold text-[#111111]">
                    Storage
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={loadStorageUsage}
                    disabled={refreshingStorage || clearingStorage}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#38BDF8] transition-colors disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        refreshingStorage ? "animate-spin" : ""
                      }`}
                    />
                    <span>Recalculate</span>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={handleClearAllStorage}
                      disabled={clearingStorage}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      {clearingStorage ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>Clear Everything</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium mb-2">
                  <span className="text-[#111111]">
                    <strong>{formatStorageBytes(storageStats.usedBytes)}</strong>{" "}
                    used ({storageStats.percentUsed.toFixed(2)}%)
                  </span>
                  <span className="text-[#0284C7]">
                    <strong>
                      {formatStorageBytes(storageStats.availableBytes)}
                    </strong>{" "}
                    available of{" "}
                    {formatStorageBytes(storageStats.quotaBytes)}
                  </span>
                </div>

                <div className="h-3.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden border border-[#E2E8F0]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      storageStats.percentUsed > 90
                        ? "bg-red-500"
                        : storageStats.percentUsed > 70
                        ? "bg-amber-500"
                        : "bg-[#38BDF8]"
                    )}
                    style={{
                      width: `${
                        storageStats.usedBytes > 0
                          ? Math.min(100, Math.max(1.5, storageStats.percentUsed))
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Recent Enquiries */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Recent Enquiries</h2>
                <button
                  type="button"
                  onClick={() => setTab("enquiries")}
                  className="text-sm font-medium text-[#0284C7] hover:underline"
                >
                  View all →
                </button>
              </div>
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#737373]">
                  No enquiries submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {enquiries.slice(0, 5).map((enq) => (
                    <div
                      key={enq.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-medium text-sm">{enq.name}</p>
                        <p className="text-xs text-[#737373]">
                          {enq.phone}
                          {enq.property_title ? ` · ${enq.property_title}` : ""}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#E0F2FE] text-[#0284C7] px-3 py-1 text-xs font-medium">
                        {enq.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PROPERTIES */}
        {tab === "properties" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold">
                  Properties Management
                </h1>
                <p className="text-sm text-[#737373]">
                  {properties.length} properties in database
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {mode === "live" && properties.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedDatabase}
                    className="inline-flex items-center gap-2 rounded-full border border-[#0284C7] bg-white text-[#0284C7] px-5 py-2.5 text-sm font-medium hover:bg-[#E0F2FE] transition-colors disabled:opacity-50"
                  >
                    {seeding ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Database className="h-4 w-4" />
                    )}
                    <span>Seed Starter Listings</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingProperty(null)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Property</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((p) => {
                const cover =
                  p.cover_image_url ||
                  p.images?.[0]?.image_url ||
                  "/images/villa-duplex.jpg";
                return (
                  <div
                    key={p.id}
                    className="group rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden flex flex-col shadow-xs hover:border-[#38BDF8] transition-colors"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F7FA]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cover}
                        alt={p.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span
                          className={cn(
                            "rounded-full backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-medium border",
                            p.availability_status === "Sold Out"
                              ? "bg-red-950/90 text-red-100 border-red-400/40"
                              : p.availability_status === "Prelaunch" ||
                                p.availability_status === "Upcoming"
                              ? "bg-[#E0F2FE]/95 text-[#0284C7] border-[#38BDF8]/40"
                              : "bg-[#090D12]/80 text-white border-white/15"
                          )}
                        >
                          {p.availability_status}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-medium border",
                            p.is_published
                              ? "bg-emerald-50/95 text-emerald-700 border-emerald-200"
                              : "bg-amber-50/95 text-amber-700 border-amber-200"
                          )}
                        >
                          {p.is_published ? "Published" : "Draft"}
                        </span>
                        {p.is_published && p.availability_status === "Sold Out" && (
                          <span className="rounded-full bg-[#090D12]/85 text-white/90 border border-white/15 px-2.5 py-0.5 text-[11px] font-medium">
                            Hidden Publicly
                          </span>
                        )}
                      </div>
                      {p.is_featured && (
                        <span className="absolute top-3 right-3 rounded-full bg-[#38BDF8] text-[#090D12] px-2.5 py-0.5 text-[11px] font-semibold">
                          Featured
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#737373]">
                          <span className="font-medium text-[#0284C7]">
                            {p.property_type}
                          </span>
                          <span className="truncate">{p.location}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#111111] line-clamp-2">
                          {p.title}
                        </h3>
                        <p className="text-lg font-bold text-[#090D12]">
                          {formatPropertyPrice(p)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E2E8F0]">
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => void togglePropertyPublished(p)}
                          title={
                            p.is_published
                              ? "Unpublish from public site"
                              : "Publish to public site"
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                            p.is_published
                              ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          )}
                        >
                          {p.is_published ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Unpublish</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Publish</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProperty(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void deleteProperty(p.id)}
                            aria-label={`Delete ${p.title}`}
                            className="ml-auto inline-flex items-center justify-center rounded-lg border border-red-200 text-red-600 p-1.5 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {properties.length === 0 && (
                <div className="col-span-full rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#737373]">
                  No properties yet. Click &ldquo;New Property&rdquo; to publish
                  your first listing.
                </div>
              )}
            </div>
          </div>
        )}

        {/* REELS */}
        {tab === "reels" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold">
                  Reels &amp; Video Tours
                </h1>
                <p className="text-sm text-[#737373]">
                  Add Instagram Reels, hosted MP4 URLs, or uploaded site tour
                  videos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReel(null)}
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Add Reel</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {reels.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={r.thumbnail_url}
                      alt={r.title}
                      className="h-48 w-full object-cover"
                    />
                    <div className="p-4">
                      <div className="flex items-center justify-between text-xs text-[#0284C7] font-medium">
                        <span>{r.category}</span>
                        <span>Order #{r.display_order}</span>
                      </div>
                      <h3 className="mt-1 font-medium text-base">{r.title}</h3>
                      <p className="mt-1 text-xs text-[#737373]">
                        {r.source_type} ·{" "}
                        {r.is_published ? "Published" : "Hidden"}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 pt-0 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingReel(r)}
                      className="flex-1 rounded-xl border border-[#E2E8F0] py-2 text-xs font-medium hover:border-[#38BDF8]"
                    >
                      Edit
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void deleteReel(r.id)}
                        className="rounded-xl border border-red-200 text-red-600 px-3 py-2 text-xs font-medium hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TESTIMONIALS */}
        {tab === "testimonials" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold">
                  Testimonials &amp; Google Reviews
                </h1>
                <p className="text-sm text-[#737373]">
                  Manage live Google reviews and custom client testimonials
                  displayed on the homepage carousel.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={syncingGoogleReviews}
                  onClick={() => void syncGoogleReviews(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white text-[#111111] px-4 py-2.5 text-sm font-medium hover:border-[#38BDF8] transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 text-[#0284C7] ${
                      syncingGoogleReviews ? "animate-spin" : ""
                    }`}
                  />
                  <span>Sync from Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTestimonial(null)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Testimonial</span>
                </button>
              </div>
            </div>

            {/* Live Synced Google Reviews Section */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#111111]">
                        Google Business Reviews ({googleReviews.reviews.length})
                      </h2>
                      <span className="rounded-full bg-[#E0F2FE] text-[#0284C7] px-2.5 py-0.5 text-[11px] font-medium">
                        {googleReviews.rating.toFixed(1)} ★ ·{" "}
                        {googleReviews.totalReviews} Google Reviews
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-medium border",
                          googleReviews.source === "google_places_api"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-[#F4F7FA] text-[#737373] border-[#E2E8F0]"
                        )}
                      >
                        {googleReviews.source === "google_places_api"
                          ? "Live Google Places API"
                          : "Synced Google Profile"}
                      </span>
                    </div>
                    <p className="text-xs text-[#737373] mt-0.5">
                      Fetched directly from Google. Hide any review below to
                      remove it from the public website carousel.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {googleReviews.reviews.map((rev) => {
                  const isHidden = (
                    settings.hidden_google_review_ids ?? []
                  ).includes(rev.id);
                  const initial = rev.authorName.trim().charAt(0).toUpperCase();
                  return (
                    <div
                      key={rev.id}
                      className={cn(
                        "rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-opacity",
                        isHidden
                          ? "bg-[#F4F7FA]/70 border-amber-200 opacity-80"
                          : "bg-[#F4F7FA]/40 border-[#E2E8F0]"
                      )}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5 text-[#F2B705]">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11px] font-medium border",
                              isHidden
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            )}
                          >
                            {isHidden ? "Hidden" : "Visible"}
                          </span>
                        </div>

                        <p className="text-sm text-[#111111] leading-relaxed line-clamp-4">
                          &ldquo;{rev.text}&rdquo;
                        </p>

                        <div className="flex items-center gap-3 pt-2 border-t border-[#E2E8F0]">
                          <span className="h-9 w-9 rounded-full bg-[#38BDF8] text-[#090D12] font-semibold text-xs flex items-center justify-center shrink-0">
                            {initial || "G"}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#111111] truncate">
                              {rev.authorName}
                            </p>
                            <p className="text-xs text-[#737373] truncate">
                              {rev.relativeTime}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-[#0284C7]">
                          Google
                        </span>
                        <button
                          type="button"
                          disabled={busyId === rev.id}
                          onClick={() =>
                            void toggleGoogleReviewVisibility(
                              rev.id,
                              rev.authorName
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                            isHidden
                              ? "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                              : "border-amber-200 bg-white text-amber-700 hover:bg-amber-50"
                          )}
                        >
                          {isHidden ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Show on Site</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide Review</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Firestore Client Testimonials Section */}
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-[#111111]">
                Custom Client Testimonials ({testimonials.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {testimonials.map((t) => {
                const initial = t.author_name.trim().charAt(0).toUpperCase();
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5 text-[#F2B705]">
                          {Array.from({ length: t.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-medium border",
                            t.is_published
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}
                        >
                          {t.is_published ? "Published" : "Hidden"}
                        </span>
                      </div>

                      <p className="text-sm text-[#111111] leading-relaxed line-clamp-4">
                        &ldquo;{t.quote}&rdquo;
                      </p>

                      <div className="flex items-center gap-3 pt-2 border-t border-[#E2E8F0]">
                        {t.avatar_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={t.avatar_url}
                            alt={t.author_name}
                            className="h-10 w-10 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                          />
                        ) : (
                          <span className="h-10 w-10 rounded-full bg-[#38BDF8] text-[#090D12] font-semibold text-sm flex items-center justify-center shrink-0">
                            {initial || "C"}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111111] truncate">
                            {t.author_name}
                          </p>
                          <p className="text-xs text-[#737373] truncate">
                            {[t.author_role, t.location]
                              .filter(Boolean)
                              .join(" · ")}{" "}
                            · #{t.display_order}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => void toggleTestimonialPublished(t)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                          t.is_published
                            ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        )}
                      >
                        {t.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTestimonial(t)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => void deleteTestimonial(t.id)}
                          aria-label={`Delete testimonial by ${t.author_name}`}
                          className="ml-auto inline-flex items-center justify-center rounded-lg border border-red-200 text-red-600 p-1.5 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {testimonials.length === 0 && (
                <div className="col-span-full rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center text-sm text-[#737373]">
                  No custom client testimonials added yet. Click &ldquo;Add
                  Testimonial&rdquo; above if you want to feature extra client
                  quotes alongside Google reviews.
                </div>
              )}
              </div>
            </div>
          </div>
        )}

        {/* ENQUIRIES */}
        {tab === "enquiries" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold">
                  Enquiry Management
                </h1>
                <p className="text-sm text-[#737373]">
                  Track leads, update statuses, dispatch via WhatsApp, export
                  records, or clear old enquiries.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={exportEnquiriesTxt}
                  disabled={enquiries.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#111111] hover:border-[#38BDF8] transition-colors disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>Export (.txt)</span>
                </button>
                <button
                  type="button"
                  onClick={exportEnquiriesCsv}
                  disabled={enquiries.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-2 text-xs font-medium hover:bg-[#0284C7] hover:text-white transition-colors disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export (.csv)</span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void deleteAllEnquiries()}
                    disabled={
                      enquiries.length === 0 || busyId === "all-enquiries"
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white text-red-600 px-4 py-2 text-xs font-medium hover:bg-red-50 transition-colors disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete All</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {enquiries.map((enq) => (
                <EnquiryRow
                  key={`${enq.id}-${enq.updated_at}`}
                  enquiry={enq}
                  busy={busyId === enq.id}
                  canDelete={canDelete}
                  onUpdate={updateEnquiry}
                  onDelete={deleteEnquiry}
                />
              ))}
              {enquiries.length === 0 && (
                <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#737373]">
                  No customer enquiries received yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* BLOGS */}
        {tab === "blogs" && (
          <AdminBlogsTab
            blogs={blogs}
            canDelete={canDelete}
            onMutated={refreshData}
          />
        )}

        {/* COPY MANAGER */}
        {tab === "copy" && (
          <AdminCopyTab
            siteCopy={siteCopy}
            onSaved={(nextCopy) => setSiteCopy(nextCopy)}
          />
        )}

        {/* SUPPORT TICKETS */}
        {tab === "tickets" && (
          <AdminTicketsTab
            tickets={tickets}
            adminEmail={adminEmail}
            canDelete={canDelete}
            onMutated={refreshData}
          />
        )}

        {/* STORAGE & MEDIA MANAGER */}
        {tab === "storage" && (
          <AdminStorageTab
            mediaItems={mediaItems}
            siteMediaItems={siteMediaItems}
            storageStats={storageStats}
            refreshingStorage={refreshingStorage}
            clearingStorage={clearingStorage}
            canDelete={canDelete}
            onRecalculate={loadStorageUsage}
            onClearAllStorage={handleClearAllStorage}
            onDataMutated={refreshData}
          />
        )}

        {/* ACTIVITY LOGS (IN-PAGE 7 DAYS) */}
        {tab === "logs" && (
          <AdminLogsTab canDelete={canDelete} onCleared={loadStorageUsage} />
        )}

        {/* SETTINGS (ADMIN SETTINGS + SITE SETTINGS) */}
        {tab === "settings" && (
          <AdminSettingsTab
            adminEmail={adminEmail}
            adminRole={adminRole}
            settings={settings}
            setSettings={setSettings}
            savingSettings={savingSettings}
            settingsStatus={settingsStatus}
            onSaveSiteSettings={handleSaveSettings}
            onUploadLogo={handleLogoUpload}
          />
        )}

        {/* HERO CAROUSEL TAB */}
        {tab === "hero" && (
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold">
                  Hero Section Carousel
                </h1>
                <p className="text-sm text-[#737373]">
                  Configure up to 7 homepage hero images, active/hidden status,
                  slide order, and delay between transitions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8] bg-[#E0F2FE]/60 px-4 py-2.5 text-sm font-medium text-[#090D12] hover:bg-[#38BDF8] cursor-pointer transition-colors">
                  {uploadingSlideIdx === "bulk" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#0284C7]" />
                  ) : (
                    <Upload className="h-4 w-4 text-[#0284C7]" />
                  )}
                  <span>
                    {uploadingSlideIdx === "bulk"
                      ? `Uploading (${slideUploadProgress}%)...`
                      : "Upload Photos to Firebase"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingSlideIdx !== null}
                    className="hidden"
                    onChange={(e) => {
                      void handleBulkHeroUpload(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={addHeroSlide}
                  disabled={currentHeroBanners.length >= 7}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Slide ({currentHeroBanners.length}/7)</span>
                </button>
              </div>
            </div>

            {settingsStatus && (
              <div className="rounded-xl bg-[#E0F2FE] border border-[#38BDF8] px-4 py-3 text-sm text-[#090D12]">
                {settingsStatus}
              </div>
            )}

            {/* Delay */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                  <label
                    htmlFor="hero-slide-delay"
                    className="text-sm font-semibold text-[#111111]"
                  >
                    Delay
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="hero-slide-delay"
                    type="number"
                    min={1}
                    max={30}
                    step={0.1}
                    value={Number(
                      ((settings.hero_slide_delay_ms ?? 4800) / 1000).toFixed(1)
                    )}
                    onChange={(e) => {
                      const sec = Number(e.target.value);
                      if (Number.isFinite(sec)) {
                        setSettings((prev) => ({
                          ...prev,
                          hero_slide_delay_ms: Math.round(
                            Math.min(30, Math.max(1, sec)) * 1000
                          ),
                        }));
                      }
                    }}
                    className="w-24 rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-2 text-sm font-semibold text-[#111111]"
                  />
                  <span className="text-xs font-medium text-[#737373]">
                    sec
                  </span>
                </div>
              </div>
            </div>

            {/* Slides Grid (1..7) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {currentHeroBanners.map((banner, idx) => (
                <div
                  key={banner.id || idx}
                  className={cn(
                    "rounded-2xl border bg-white p-4 space-y-3 shadow-xs transition-opacity",
                    banner.is_active
                      ? "border-[#E2E8F0]"
                      : "border-amber-200 opacity-75"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-[#090D12] text-white px-2.5 py-0.5 text-[11px] font-semibold">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleHeroSlideActive(idx)}
                        title={
                          banner.is_active
                            ? "Hide slide from homepage"
                            : "Show slide on homepage"
                        }
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border",
                          banner.is_active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}
                      >
                        {banner.is_active ? (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>Inactive</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveHeroSlide(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move slide ${idx + 1} earlier`}
                        title="Move Earlier"
                        className="h-7 w-7 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#111111] hover:border-[#38BDF8] disabled:opacity-35"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveHeroSlide(idx, 1)}
                        disabled={idx === currentHeroBanners.length - 1}
                        aria-label={`Move slide ${idx + 1} later`}
                        title="Move Later"
                        className="h-7 w-7 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#111111] hover:border-[#38BDF8] disabled:opacity-35"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeHeroSlide(idx)}
                        disabled={currentHeroBanners.length <= 1}
                        aria-label={`Remove slide ${idx + 1}`}
                        title="Remove Slide"
                        className="h-7 w-7 rounded-lg border border-red-200 bg-white flex items-center justify-center text-red-600 hover:bg-red-50 disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="relative h-32 w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F4F7FA]">
                    {banner.image_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={banner.image_url}
                        alt={`Hero slide ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-[#737373]">
                        No image selected
                      </div>
                    )}
                    {uploadingSlideIdx === idx && (
                      <div className="absolute inset-0 bg-[#090D12]/60 flex items-center justify-center text-white text-xs gap-1.5">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Uploading ({slideUploadProgress}%)...</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0284C7] cursor-pointer hover:underline">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Replace Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingSlideIdx !== null}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleHeroImageUpload(idx, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <span className="text-[11px] text-[#737373]">
                      {idx === 0 ? "Opens First" : `Slide ${idx + 1}`}
                    </span>
                  </div>

                  <input
                    value={banner.image_url}
                    onChange={(e) => updateHeroImageUrl(idx, e.target.value)}
                    placeholder="/images/hero-villa.jpg or https://..."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={savingSettings || uploadingSlideIdx !== null}
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-3 text-sm font-medium transition-colors disabled:opacity-50"
              >
                {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Hero Carousel</span>
              </button>
              <Link
                href="/"
                className="text-sm font-medium text-[#0284C7] hover:underline"
              >
                Preview Homepage Hero ↗
              </Link>
            </div>

            {/* Media Library */}
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#111111]">
                  Media Library ({mediaItems.length}{" "}
                  {mediaItems.length === 1 ? "item" : "items"} uploaded)
                </h2>
                <button
                  type="button"
                  onClick={loadStorageUsage}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] px-3.5 py-1.5 text-xs font-medium hover:border-[#38BDF8]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      refreshingStorage ? "animate-spin" : ""
                    }`}
                  />
                  <span>Refresh Library</span>
                </button>
              </div>

              {mediaItems.length === 0 ? (
                <p className="text-sm text-[#737373] py-4">
                  No uploaded media items yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {mediaItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/60 p-3 space-y-2.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.fileName}
                        className="h-28 w-full rounded-lg object-cover border border-[#E2E8F0] bg-white"
                      />
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium text-[#111111] truncate">
                          {item.fileName}
                        </span>
                        <span className="text-[#737373] shrink-0">
                          {formatStorageBytes(item.sizeBytes)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        {currentHeroBanners.length < 7 ? (
                          <button
                            type="button"
                            onClick={() => appendMediaToHero(item.url)}
                            className="flex-1 rounded-lg bg-[#090D12] text-white px-2.5 py-1.5 text-[11px] font-medium hover:bg-[#0284C7]"
                          >
                            + Add to Carousel
                          </button>
                        ) : (
                          <span className="flex-1 text-[11px] text-[#737373]">
                            Carousel full (7/7)
                          </span>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void handleDeleteMediaItem(item)}
                            title="Delete photo from Firebase"
                            className="h-7 w-7 rounded-lg border border-red-200 bg-white flex items-center justify-center text-red-600 hover:bg-red-50 shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Modals */}
      {editingProperty !== undefined && (
        <PropertyEditorModal
          key={editingProperty?.id ?? "new"}
          property={editingProperty}
          onClose={() => setEditingProperty(undefined)}
          onSaved={async () => {
            setEditingProperty(undefined);
            await loadStorageUsage();
          }}
        />
      )}

      {editingReel !== undefined && (
        <ReelEditorModal
          reel={editingReel}
          onClose={() => setEditingReel(undefined)}
          onSaved={async () => {
            setEditingReel(undefined);
            await loadStorageUsage();
          }}
        />
      )}

      {editingTestimonial !== undefined && (
        <TestimonialEditorModal
          testimonial={editingTestimonial}
          onClose={() => setEditingTestimonial(undefined)}
          onSaved={async () => {
            setEditingTestimonial(undefined);
            await loadStorageUsage();
          }}
        />
      )}
    </div>
  );
}

function EnquiryRow({
  enquiry,
  busy,
  canDelete,
  onUpdate,
  onDelete,
}: {
  enquiry: Enquiry;
  busy: boolean;
  canDelete: boolean;
  onUpdate: (
    id: string,
    status: EnquiryStatus,
    notes: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status);
  const [notes, setNotes] = useState(enquiry.internal_notes ?? "");
  const [savedFlag, setSavedFlag] = useState(false);

  const waReplyUrl = buildWhatsAppUrl(
    enquiry.phone,
    `Hello ${enquiry.name}, thank you for contacting V.V Properties${
      enquiry.property_title ? ` regarding "${enquiry.property_title}"` : ""
    }. How may our Coimbatore team assist you further?`
  );

  const handleSave = async () => {
    setSavedFlag(false);
    try {
      await onUpdate(enquiry.id, status, notes);
      setSavedFlag(true);
    } catch {
      // Error surfaced in parent banner
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-semibold text-base">{enquiry.name}</p>
          <p className="text-sm text-[#737373]">
            {enquiry.phone}
            {enquiry.email ? ` · ${enquiry.email}` : ""} ·{" "}
            {new Date(enquiry.created_at).toLocaleString("en-IN")}
          </p>
          {(enquiry.property_title ||
            enquiry.interested_property_type ||
            enquiry.preferred_location ||
            enquiry.budget_range) && (
            <p className="mt-1 text-xs font-medium text-[#0284C7]">
              {[
                enquiry.property_title && `Property: ${enquiry.property_title}`,
                enquiry.interested_property_type,
                enquiry.preferred_location,
                enquiry.budget_range,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {waReplyUrl && (
            <a
              href={waReplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Reply on WhatsApp"
              className="inline-flex items-center gap-1 rounded-xl bg-[#1FA855] text-white px-3 py-1.5 text-xs font-medium hover:opacity-95 transition-opacity"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </a>
          )}
          <select
            value={status}
            onChange={(e) => {
              setSavedFlag(false);
              setStatus(e.target.value as EnquiryStatus);
            }}
            className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-1.5 text-xs font-medium"
          >
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSave()}
            className="rounded-xl bg-[#090D12] text-white px-3.5 py-1.5 text-xs font-medium hover:bg-[#0284C7] disabled:opacity-50"
          >
            {savedFlag ? "Saved" : "Save"}
          </button>
          {canDelete && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDelete(enquiry.id)}
              aria-label={`Delete enquiry from ${enquiry.name}`}
              className="rounded-xl border border-red-200 text-red-600 p-1.5 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {enquiry.message && (
        <p className="rounded-xl bg-[#F4F7FA] p-3 text-sm text-[#111111]">
          {enquiry.message}
        </p>
      )}

      <input
        value={notes}
        onChange={(e) => {
          setSavedFlag(false);
          setNotes(e.target.value);
        }}
        placeholder="Add internal team follow-up notes..."
        className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#111111]"
      />
    </div>
  );
}
