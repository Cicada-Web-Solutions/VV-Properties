"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ExternalLink,
  Film,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { signOutAdmin } from "@/lib/firebase/auth";
import { firebaseRepo } from "@/lib/firebase/repository";
import { previewStore } from "@/lib/firebase/previewStore";
import { uploadMediaAsset } from "@/lib/firebase/storage";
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

interface AdminDashboardClientProps {
  adminEmail: string;
  mode: "live" | "preview";
  initialProperties: Property[];
  initialReels: Reel[];
  initialEnquiries: Enquiry[];
  initialSettings: SiteSettings;
}

type AdminTab = "overview" | "properties" | "reels" | "enquiries" | "settings";

export function AdminDashboardClient({
  adminEmail,
  mode,
  initialProperties,
  initialReels,
  initialEnquiries,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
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
  const [busyId, setBusyId] = useState<string | null>(null);

  const refreshData = async () => {
    const data = await firebaseRepo.fetchAllAdminData();
    setProperties(data.properties);
    setReels(data.reels);
    setEnquiries(data.enquiries);
    setSettings(data.settings);
    router.refresh();
  };

  const handleResetPreviewData = async () => {
    if (!confirm("Reset local preview properties, reels, and settings back to defaults?")) return;
    previewStore.reset();
    await refreshData();
  };

  const handleLogout = async () => {
    await signOutAdmin();
    router.push("/admin/login");
    router.refresh();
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
      router.refresh();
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
    } catch (err) {
      setSettingsStatus(
        err instanceof Error ? err.message : "Hero image upload failed."
      );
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
    { id: "properties", label: "Properties", icon: Building2 },
    { id: "reels", label: "Reels & Tours", icon: Film },
    { id: "enquiries", label: "Enquiries", icon: MessageSquare },
    { id: "settings", label: "Site Settings", icon: Settings },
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
              <button
                type="button"
                onClick={() => {
                  setTab("properties");
                  setEditingProperty(null);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Add Property</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "Total Properties", val: stats.total },
                { label: "Available", val: stats.available },
                { label: "Booked", val: stats.booked },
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
              <button
                type="button"
                onClick={() => setEditingProperty(null)}
                className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>New Property</span>
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E8F0] overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F4F7FA] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#737373]">
                  <tr>
                    <th className="p-4">Property</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Visibility</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {properties.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F4F7FA]/50">
                      <td className="p-4">
                        <p className="font-medium text-[#111111]">{p.title}</p>
                        <p className="text-xs text-[#737373]">{p.location}</p>
                      </td>
                      <td className="p-4">{p.property_type}</td>
                      <td className="p-4 font-medium">
                        {formatPropertyPrice(p)}
                      </td>
                      <td className="p-4">
                        <span className="rounded-full bg-[#E0F2FE] text-[#0284C7] px-2.5 py-1 text-xs font-medium">
                          {p.availability_status}
                        </span>
                      </td>
                      <td className="p-4 text-xs">
                        {p.is_published ? "Published" : "Draft"}{" "}
                        {p.is_featured ? "· Featured" : ""}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProperty(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium mr-2 hover:border-[#38BDF8]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => deleteProperty(p.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 text-red-600 px-3 py-1.5 text-xs font-medium hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {properties.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-[#737373]"
                      >
                        No properties yet. Click &ldquo;New Property&rdquo; to
                        publish your first listing.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold">
                Enquiry Management
              </h1>
              <p className="text-sm text-[#737373]">
                Track leads, update statuses, and record internal follow-up
                notes.
              </p>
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

        {/* SITE SETTINGS */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 space-y-5 max-w-3xl"
          >
            <div>
              <h1 className="text-2xl font-semibold">Website Settings</h1>
              <p className="text-sm text-[#737373]">
                Configure official contact details, social links, logo, and
                Google Business Profile links.
              </p>
            </div>

            {settingsStatus && (
              <p className="rounded-xl bg-[#E0F2FE] text-[#0284C7] px-4 py-2.5 text-sm font-medium">
                {settingsStatus}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Business Name
                </label>
                <input
                  value={settings.business_name}
                  onChange={(e) =>
                    setSettings({ ...settings, business_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                    Logo URL
                  </label>
                  <label className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] cursor-pointer">
                    <Upload className="h-3 w-3" />
                    <span>Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleLogoUpload(f);
                      }}
                    />
                  </label>
                </div>
                <input
                  value={settings.logo_url}
                  onChange={(e) =>
                    setSettings({ ...settings, logo_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Phone Number
                </label>
                <input
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  WhatsApp Number
                </label>
                <input
                  value={settings.whatsapp_number}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      whatsapp_number: e.target.value,
                    })
                  }
                  placeholder="91XXXXXXXXXX"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Email Address
                </label>
                <input
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Business Hours
                </label>
                <input
                  value={settings.business_hours}
                  onChange={(e) =>
                    setSettings({ ...settings, business_hours: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Office Address
              </label>
              <input
                value={settings.office_address}
                onChange={(e) =>
                  setSettings({ ...settings, office_address: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Google Business Profile URL
                </label>
                <input
                  value={settings.google_business_url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      google_business_url: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Google Place ID (Live Reviews)
                </label>
                <input
                  value={settings.google_place_id}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      google_place_id: e.target.value,
                    })
                  }
                  placeholder="ChIJ..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Google Maps Embed URL
                </label>
                <input
                  value={settings.google_maps_embed_url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      google_maps_embed_url: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Instagram URL
                </label>
                <input
                  value={settings.instagram_url}
                  onChange={(e) =>
                    setSettings({ ...settings, instagram_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Instagram Handle
                </label>
                <input
                  value={settings.instagram_handle}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      instagram_handle: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Facebook URL
                </label>
                <input
                  value={settings.facebook_url}
                  onChange={(e) =>
                    setSettings({ ...settings, facebook_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  YouTube URL
                </label>
                <input
                  value={settings.youtube_url}
                  onChange={(e) =>
                    setSettings({ ...settings, youtube_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  LinkedIn URL
                </label>
                <input
                  value={settings.linkedin_url}
                  onChange={(e) =>
                    setSettings({ ...settings, linkedin_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  X (Twitter) URL
                </label>
                <input
                  value={settings.x_url}
                  onChange={(e) =>
                    setSettings({ ...settings, x_url: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Hero Carousel (Up to 7 Images, Order & Delay) */}
            <div className="rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
                    Homepage Hero Carousel ({currentHeroSlides.length} / 7 Slides)
                  </p>
                  <p className="text-xs text-[#737373] mt-0.5">
                    Add up to 7 architectural photos, reorder slides with arrows,
                    upload or paste URLs, and control the auto-advance delay.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-1.5">
                    <label
                      htmlFor="hero-slide-delay"
                      className="text-xs font-medium text-[#737373] whitespace-nowrap"
                    >
                      Slide Delay (sec):
                    </label>
                    <input
                      id="hero-slide-delay"
                      type="number"
                      min={1.5}
                      max={20}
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
                              Math.min(20, Math.max(1.5, sec)) * 1000
                            ),
                          }));
                        }
                      }}
                      className="w-16 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-semibold text-[#111111]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={addHeroSlide}
                    disabled={currentHeroSlides.length >= 7}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-4 py-2 text-xs font-medium hover:bg-[#0284C7] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Slide ({currentHeroSlides.length}/7)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {currentHeroSlides.map((val, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA]/60 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full bg-[#090D12] text-white px-2.5 py-0.5 text-[11px] font-semibold">
                        Order #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveHeroSlide(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move slide ${idx + 1} earlier`}
                          title="Move Earlier"
                          className="h-6 w-6 rounded-md border border-[#E2E8F0] bg-white flex items-center justify-center text-[#111111] hover:border-[#38BDF8] disabled:opacity-35"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveHeroSlide(idx, 1)}
                          disabled={idx === currentHeroSlides.length - 1}
                          aria-label={`Move slide ${idx + 1} later`}
                          title="Move Later"
                          className="h-6 w-6 rounded-md border border-[#E2E8F0] bg-white flex items-center justify-center text-[#111111] hover:border-[#38BDF8] disabled:opacity-35"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHeroSlide(idx)}
                          disabled={currentHeroSlides.length <= 1}
                          aria-label={`Remove slide ${idx + 1}`}
                          title="Remove Slide"
                          className="h-6 w-6 rounded-md border border-red-200 bg-white flex items-center justify-center text-red-600 hover:bg-red-50 disabled:opacity-35"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {val && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={val}
                        alt={`Hero slide ${idx + 1}`}
                        className="h-24 w-full rounded-lg object-cover border border-[#E2E8F0] bg-white"
                      />
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] cursor-pointer hover:underline">
                        <Upload className="h-3 w-3" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleHeroImageUpload(idx, f);
                          }}
                        />
                      </label>
                    </div>

                    <input
                      value={val}
                      onChange={(e) =>
                        updateHeroImageUrl(idx, e.target.value)
                      }
                      placeholder="/images/hero-villa.jpg"
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-3 text-sm font-medium transition-colors"
            >
              {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Website Settings</span>
            </button>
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
