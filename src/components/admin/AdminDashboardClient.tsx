"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  HardDrive,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { signOutAdmin } from "@/lib/firebase/auth";
import { firebaseRepo } from "@/lib/firebase/repository";
import { previewStore } from "@/lib/firebase/previewStore";
import { uploadMediaAsset } from "@/lib/firebase/storage";
import { downloadTextFile } from "@/lib/firebase/logs";
import {
  deleteMediaLibraryItem,
  fetchMediaAndStorageStats,
  formatStorageBytes,
  SPARK_FIRESTORE_QUOTA_BYTES,
  type MediaLibraryItem,
  type StorageUsageStats,
} from "@/lib/firebase/mediaLibrary";
import {
  ENQUIRY_STATUSES,
  type Enquiry,
  type EnquiryStatus,
  type Property,
  type Reel,
  type SiteSettings,
} from "@/types/database";
import { cn, formatPropertyPrice } from "@/lib/utils/format";
import { PropertyEditorModal } from "./PropertyEditorModal";
import { ReelEditorModal } from "./ReelEditorModal";
import { VisitsChartCard } from "./VisitsChartCard";
import { AdminSettingsTab } from "./AdminSettingsTab";
import { AdminLogsTab } from "./AdminLogsTab";

interface AdminDashboardClientProps {
  adminEmail: string;
  mode: "live" | "preview";
  initialPermissionDenied?: boolean;
  initialProperties: Property[];
  initialReels: Reel[];
  initialEnquiries: Enquiry[];
  initialSettings: SiteSettings;
}

type AdminTab =
  | "overview"
  | "hero"
  | "properties"
  | "reels"
  | "enquiries"
  | "logs"
  | "settings";

export function AdminDashboardClient({
  adminEmail,
  mode,
  initialPermissionDenied = false,
  initialProperties,
  initialReels,
  initialEnquiries,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>(() => {
    if (typeof window === "undefined") return "overview";
    const param = new URLSearchParams(window.location.search).get("tab");
    if (
      param === "overview" ||
      param === "hero" ||
      param === "properties" ||
      param === "reels" ||
      param === "enquiries" ||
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
  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [reels, setReels] = useState<Reel[]>(initialReels);
  const [enquiries, setEnquiries] = useState<Enquiry[]>(initialEnquiries);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);

  const [editingProperty, setEditingProperty] = useState<Property | null | undefined>(
    undefined
  );
  const [editingReel, setEditingReel] = useState<Reel | null | undefined>(undefined);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | "bulk" | null>(
    null
  );
  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaLibraryItem[]>([]);
  const [storageStats, setStorageStats] = useState<StorageUsageStats>({
    usedBytes: 0,
    quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
    availableBytes: SPARK_FIRESTORE_QUOTA_BYTES,
    percentUsed: 0,
    mediaBytes: 0,
    mediaCount: 0,
    dataBytes: 0,
    dataDocCount: 0,
  });
  const [refreshingStorage, setRefreshingStorage] = useState(false);
  const [clearingStorage, setClearingStorage] = useState(false);

  const loadStorageUsage = useCallback(async () => {
    setRefreshingStorage(true);
    try {
      const res = await fetchMediaAndStorageStats();
      setMediaItems(res.mediaItems);
      setStorageStats(res.stats);
    } finally {
      setRefreshingStorage(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchMediaAndStorageStats().then((res) => {
      if (!active) return;
      setMediaItems(res.mediaItems);
      setStorageStats(res.stats);
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshData = async () => {
    const [data, storageRes] = await Promise.all([
      firebaseRepo.fetchAllAdminData(),
      fetchMediaAndStorageStats(),
    ]);
    setProperties(data.properties);
    setReels(data.reels);
    setEnquiries(data.enquiries);
    setSettings(data.settings);
    setPermissionDenied(Boolean(data.permissionDenied));
    setMediaItems(storageRes.mediaItems);
    setStorageStats(storageRes.stats);
  };

  const handleClearAllStorage = async () => {
    if (
      !confirm(
        "WARNING: This will erase ALL stored data — uploaded media library photos, properties, reels, enquiries, analytics visits, activity logs, and custom site settings. Continue?"
      )
    ) {
      return;
    }
    setClearingStorage(true);
    try {
      await firebaseRepo.clearAllStorage();
      await refreshData();
      setSettingsStatus("All storage and database collections were erased.");
    } finally {
      setClearingStorage(false);
    }
  };

  const handleResetPreviewData = async () => {
    if (!confirm("Reset local preview properties, reels, and settings back to defaults?")) return;
    previewStore.reset();
    await refreshData();
  };

  const handleLogout = async () => {
    await signOutAdmin();
    router.push("/admin/login");
  };

  const deleteProperty = async (id: string) => {
    if (!confirm("Delete this property permanently?")) return;
    setBusyId(id);
    try {
      await firebaseRepo.deleteProperty(id);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const togglePropertyPublished = async (p: Property) => {
    setBusyId(p.id);
    try {
      await firebaseRepo.setPropertyPublished(p.id, !p.is_published);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await firebaseRepo.seedInitialData();
      await refreshData();
    } finally {
      setSeeding(false);
    }
  };

  const deleteReel = async (id: string) => {
    if (!confirm("Delete this reel?")) return;
    setBusyId(id);
    try {
      await firebaseRepo.deleteReel(id);
      await refreshData();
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
    try {
      await firebaseRepo.updateEnquiry(id, status, internal_notes);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!confirm("Delete this enquiry?")) return;
    setBusyId(id);
    try {
      await firebaseRepo.deleteEnquiry(id);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const deleteAllEnquiries = async () => {
    if (
      !confirm(
        `Delete all ${enquiries.length} enquiries permanently? Consider exporting first.`
      )
    )
      return;
    setBusyId("all-enquiries");
    try {
      await firebaseRepo.deleteAllEnquiries();
      await refreshData();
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
        `Property: ${e.property_title || "-"} | Type: ${e.interested_property_type || "-"} | Location: ${e.preferred_location || "-"} | Budget: ${e.budget_range || "-"}`,
        `Message: ${e.message || "-"}`,
        e.internal_notes ? `Internal Notes: ${e.internal_notes}` : null,
        "------------------------------------------------------------------------",
      ]
        .filter(Boolean)
        .join("\n")
    );
    const header = `V.V PROPERTIES — ENQUIRIES EXPORT (${enquiries.length} records)\nExported: ${new Date().toISOString()}\n========================================================================\n\n`;
    downloadTextFile(`vv-properties-enquiries-${dateStamp}.txt`, header + lines.join("\n"));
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsStatus(null);
    try {
      await firebaseRepo.saveSettings(settings);
      setSettingsStatus(
        mode === "live"
          ? "Settings saved to Firebase Firestore and synced live."
          : "Settings saved in Preview Mode and synced to your live frontend."
      );
    } catch (err) {
      setSettingsStatus(
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    try {
      const uploaded = await uploadMediaAsset(file, "brand-assets");
      setSettings((prev) => ({ ...prev, logo_url: uploaded.url }));
      await loadStorageUsage();
    } catch (err) {
      setSettingsStatus(
        err instanceof Error ? err.message : "Logo upload failed."
      );
    }
  };

  const HERO_DEFAULTS = [
    "/images/hero-villa.jpg",
    "/images/villa-duplex.jpg",
    "/images/intro-courtyard.jpg",
    "/images/independent-house.jpg",
    "/images/plot-layout.jpg",
    "/images/commercial-hub.jpg",
    "/images/cta-twilight.jpg",
  ];

  const currentHeroSlides =
    settings.hero_images && settings.hero_images.length > 0
      ? settings.hero_images.slice(0, 7)
      : HERO_DEFAULTS;

  const handleHeroImageUpload = async (index: number, file: File) => {
    setUploadingSlideIdx(index);
    setSettingsStatus(null);
    try {
      const uploaded = await uploadMediaAsset(file, "brand-assets");
      setSettings((prev) => {
        const base =
          prev.hero_images && prev.hero_images.length > 0
            ? [...prev.hero_images]
            : [...HERO_DEFAULTS];
        base[index] = uploaded.url;
        return { ...prev, hero_images: base.slice(0, 7) };
      });
      await loadStorageUsage();
      setSettingsStatus(
        `Uploaded "${file.name}" into Firebase and assigned to Slide #${index + 1}. Click "Save Hero Carousel" to publish.`
      );
    } catch (err) {
      setSettingsStatus(
        err instanceof Error ? err.message : "Hero image upload failed."
      );
    } finally {
      setUploadingSlideIdx(null);
    }
  };

  const handleBulkHeroUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploadingSlideIdx("bulk");
    setSettingsStatus(null);
    try {
      const toUpload = Array.from(files);
      const uploadedUrls: string[] = [];
      for (const file of toUpload) {
        const uploaded = await uploadMediaAsset(file, "brand-assets");
        uploadedUrls.push(uploaded.url);
      }

      let addedCount = 0;
      setSettings((prev) => {
        const base =
          prev.hero_images && prev.hero_images.length > 0
            ? [...prev.hero_images]
            : [...HERO_DEFAULTS];
        const next = [...base];
        for (const url of uploadedUrls) {
          if (next.length < 7) {
            next.push(url);
            addedCount++;
          }
        }
        return { ...prev, hero_images: next.slice(0, 7) };
      });

      await loadStorageUsage();
      setSettingsStatus(
        addedCount > 0
          ? `Uploaded ${uploadedUrls.length} photo(s) to Firebase and added ${addedCount} to the carousel. Click "Save Hero Carousel" to apply.`
          : `Uploaded ${uploadedUrls.length} photo(s) to Firebase Media Library below. Use "Use in Carousel" or remove a slide if all 7 slots are full.`
      );
    } catch (err) {
      setSettingsStatus(
        err instanceof Error ? err.message : "Hero image upload failed."
      );
    } finally {
      setUploadingSlideIdx(null);
    }
  };

  const appendMediaToHero = (url: string) => {
    if (currentHeroSlides.length >= 7) {
      setSettingsStatus(
        "Hero carousel has 7 slides (max). Remove a slide first before adding another."
      );
      return;
    }
    setSettings((prev) => {
      const base =
        prev.hero_images && prev.hero_images.length > 0
          ? [...prev.hero_images]
          : [...HERO_DEFAULTS];
      return { ...prev, hero_images: [...base, url].slice(0, 7) };
    });
    setSettingsStatus(
      'Added photo to Hero Carousel. Click "Save Hero Carousel" to publish.'
    );
  };

  const handleDeleteMediaItem = async (item: MediaLibraryItem) => {
    if (
      !confirm(
        `Delete "${item.fileName}" permanently from Firebase? Any slide or property referencing it will lose the image.`
      )
    )
      return;
    setBusyId(item.id);
    try {
      await deleteMediaLibraryItem(item.id);
      await loadStorageUsage();
      setSettingsStatus(`Deleted "${item.fileName}" from Firebase storage.`);
    } finally {
      setBusyId(null);
    }
  };

  const updateHeroImageUrl = (index: number, url: string) => {
    setSettings((prev) => {
      const base =
        prev.hero_images && prev.hero_images.length > 0
          ? [...prev.hero_images]
          : [...HERO_DEFAULTS];
      base[index] = url;
      return { ...prev, hero_images: base.slice(0, 7) };
    });
  };

  const moveHeroSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setSettings((prev) => {
      const base =
        prev.hero_images && prev.hero_images.length > 0
          ? [...prev.hero_images]
          : [...HERO_DEFAULTS];
      if (target < 0 || target >= base.length) return prev;
      const [item] = base.splice(index, 1);
      base.splice(target, 0, item);
      return { ...prev, hero_images: base };
    });
  };

  const addHeroSlide = () => {
    setSettings((prev) => {
      const base =
        prev.hero_images && prev.hero_images.length > 0
          ? [...prev.hero_images]
          : [...HERO_DEFAULTS];
      if (base.length >= 7) return prev;
      base.push(HERO_DEFAULTS[base.length % HERO_DEFAULTS.length]);
      return { ...prev, hero_images: base };
    });
  };

  const removeHeroSlide = (index: number) => {
    setSettings((prev) => {
      const base =
        prev.hero_images && prev.hero_images.length > 0
          ? [...prev.hero_images]
          : [...HERO_DEFAULTS];
      if (base.length <= 1) return prev;
      base.splice(index, 1);
      return { ...prev, hero_images: base };
    });
  };

  const stats = {
    total: properties.length,
    available: properties.filter((p) => p.availability_status === "Available")
      .length,
    booked: properties.filter((p) => p.availability_status === "Booked").length,
    sold: properties.filter((p) => p.availability_status === "Sold").length,
    featured: properties.filter((p) => p.is_featured).length,
    enquiries: enquiries.length,
    newEnquiries: enquiries.filter((e) => e.status === "New").length,
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "hero", label: "Hero Carousel", icon: Images },
    { id: "properties", label: "Properties", icon: Building2 },
    { id: "reels", label: "Reels & Tours", icon: Film },
    { id: "enquiries", label: "Enquiries", icon: MessageSquare },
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
        {permissionDenied && mode === "live" && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold">
                Firestore Security Rules Needed in Firebase Console
              </p>
              <p className="mt-0.5 text-xs text-amber-900">
                You are signed in as <strong>{adminEmail}</strong>, but Cloud
                Firestore is still using Production mode&apos;s locked default
                rules. Paste <code>admin-portal/backend/firestore.rules</code>{" "}
                into Firebase Console → Firestore Database → Rules and click{" "}
                <strong>Publish</strong>, then retry sync.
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
                  Manage live listings, reels, customer enquiries, and business
                  settings.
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

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: "Total Properties", val: stats.total },
                { label: "Available", val: stats.available },
                { label: "Sold", val: stats.sold },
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
                      className={`h-3.5 w-3.5 ${refreshingStorage ? "animate-spin" : ""}`}
                    />
                    <span>Recalculate</span>
                  </button>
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

            {/* Website Visits & Google Search Console Analytics */}
            <VisitsChartCard gscSiteUrl={settings.gsc_site_url} />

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
                        <span className="rounded-full bg-[#090D12]/80 backdrop-blur-xs text-white px-2.5 py-0.5 text-[11px] font-medium">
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
                          onClick={() => togglePropertyPublished(p)}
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
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => deleteProperty(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="ml-auto inline-flex items-center justify-center rounded-lg border border-red-200 text-red-600 p-1.5 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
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
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => deleteReel(r.id)}
                      className="rounded-xl border border-red-200 text-red-600 px-3 py-2 text-xs font-medium hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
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
                  Track leads, update statuses, export records, or clear old
                  enquiries.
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
                <button
                  type="button"
                  onClick={deleteAllEnquiries}
                  disabled={enquiries.length === 0 || busyId === "all-enquiries"}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white text-red-600 px-4 py-2 text-xs font-medium hover:bg-red-50 transition-colors disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete All</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {enquiries.map((enq) => (
                <EnquiryRow
                  key={enq.id}
                  enquiry={enq}
                  busy={busyId === enq.id}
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

        {/* ACTIVITY LOGS (IN-PAGE 24H) */}
        {tab === "logs" && <AdminLogsTab onCleared={loadStorageUsage} />}

        {/* SETTINGS (ADMIN SETTINGS + SITE SETTINGS) */}
        {tab === "settings" && (
          <AdminSettingsTab
            adminEmail={adminEmail}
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
                  Configure up to 7 homepage hero images, slide order, and
                  delay between transitions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8] bg-[#E0F2FE]/60 px-4 py-2.5 text-sm font-medium text-[#090D12] hover:bg-[#38BDF8] cursor-pointer transition-colors">
                  {uploadingSlideIdx === "bulk" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#0284C7]" />
                  ) : (
                    <Upload className="h-4 w-4 text-[#0284C7]" />
                  )}
                  <span>Upload Photos to Firebase</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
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
                  disabled={currentHeroSlides.length >= 7}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Slide ({currentHeroSlides.length}/7)</span>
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
                    step={0.5}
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
                  <span className="text-xs font-medium text-[#737373]">sec</span>
                </div>
              </div>
            </div>

            {/* Slides Grid (1..7) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {currentHeroSlides.map((val, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#090D12] text-white px-2.5 py-0.5 text-[11px] font-semibold">
                      #{idx + 1}
                    </span>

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
                        disabled={idx === currentHeroSlides.length - 1}
                        aria-label={`Move slide ${idx + 1} later`}
                        title="Move Later"
                        className="h-7 w-7 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#111111] hover:border-[#38BDF8] disabled:opacity-35"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeHeroSlide(idx)}
                        disabled={currentHeroSlides.length <= 1}
                        aria-label={`Remove slide ${idx + 1}`}
                        title="Remove Slide"
                        className="h-7 w-7 rounded-lg border border-red-200 bg-white flex items-center justify-center text-red-600 hover:bg-red-50 disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="relative h-32 w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F4F7FA]">
                    {val ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={val}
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
                        <span>Uploading...</span>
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
                    value={val}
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
                disabled={savingSettings}
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-3 text-sm font-medium transition-colors"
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
                    className={`h-3.5 w-3.5 ${refreshingStorage ? "animate-spin" : ""}`}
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
                        {currentHeroSlides.length < 7 ? (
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

                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDeleteMediaItem(item)}
                          title="Delete photo from Firebase"
                          className="h-7 w-7 rounded-lg border border-red-200 bg-white flex items-center justify-center text-red-600 hover:bg-red-50 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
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
          property={editingProperty}
          onClose={() => setEditingProperty(undefined)}
          onSaved={async () => {
            setEditingProperty(undefined);
            await refreshData();
          }}
        />
      )}

      {editingReel !== undefined && (
        <ReelEditorModal
          reel={editingReel}
          onClose={() => setEditingReel(undefined)}
          onSaved={async () => {
            setEditingReel(undefined);
            await refreshData();
          }}
        />
      )}
    </div>
  );
}

function EnquiryRow({
  enquiry,
  busy,
  onUpdate,
  onDelete,
}: {
  enquiry: Enquiry;
  busy: boolean;
  onUpdate: (id: string, status: EnquiryStatus, notes: string) => void;
  onDelete: (id: string) => void;
}) {
  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status);
  const [notes, setNotes] = useState(enquiry.internal_notes ?? "");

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

        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as EnquiryStatus)}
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
            onClick={() => onUpdate(enquiry.id, status, notes)}
            className="rounded-xl bg-[#090D12] text-white px-3.5 py-1.5 text-xs font-medium hover:bg-[#0284C7]"
          >
            Save
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(enquiry.id)}
            className="rounded-xl border border-red-200 text-red-600 p-1.5 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {enquiry.message && (
        <p className="rounded-xl bg-[#F4F7FA] p-3 text-sm text-[#111111]">
          {enquiry.message}
        </p>
      )}

      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Add internal team follow-up notes..."
        className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#111111]"
      />
    </div>
  );
}
