"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  Copy,
  HardDrive,
  ImagePlus,
  Loader2,
  Pencil,
  RefreshCw,
  Replace,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  deleteMediaLibraryItem,
  formatStorageBytes,
  renameMediaLibraryItem,
  replaceMediaLibraryItem,
  replaceStaticSiteMedia,
  type MediaLibraryItem,
  type SiteReferencedMediaItem,
  type StorageUsageStats,
} from "@/lib/firebase/mediaLibrary";
import { uploadMediaAsset } from "@/lib/firebase/storage";
import { cn } from "@/lib/utils/format";

type MediaSortOption =
  | "size-desc"
  | "size-asc"
  | "name-asc"
  | "name-desc"
  | "date-desc"
  | "date-asc"
  | "unused-first"
  | "most-used";

type MediaFilterOption = "all" | "unused" | "used" | "site-refs";

interface AdminStorageTabProps {
  mediaItems: MediaLibraryItem[];
  siteMediaItems: SiteReferencedMediaItem[];
  storageStats: StorageUsageStats;
  refreshingStorage: boolean;
  clearingStorage: boolean;
  canDelete: boolean;
  onRecalculate: () => Promise<void>;
  onClearAllStorage: () => Promise<void>;
  onDataMutated: () => Promise<void>;
}

export function AdminStorageTab({
  mediaItems,
  siteMediaItems,
  storageStats,
  refreshingStorage,
  clearingStorage,
  canDelete,
  onRecalculate,
  onClearAllStorage,
  onDataMutated,
}: AdminStorageTabProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<MediaSortOption>("size-desc");
  const [filterBy, setFilterBy] = useState<MediaFilterOption>("all");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const unusedCount = useMemo(
    () => mediaItems.filter((m) => m.isUnused).length,
    [mediaItems]
  );

  const filteredAndSortedMedia = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = mediaItems.filter((item) => {
      if (filterBy === "unused" && !item.isUnused) return false;
      if (filterBy === "used" && item.isUnused) return false;
      if (filterBy === "site-refs") return false;
      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.usages.some((u) => u.label.toLowerCase().includes(q))
      );
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case "size-desc":
          return b.sizeBytes - a.sizeBytes;
        case "size-asc":
          return a.sizeBytes - b.sizeBytes;
        case "name-asc":
          return a.fileName.localeCompare(b.fileName);
        case "name-desc":
          return b.fileName.localeCompare(a.fileName);
        case "date-asc":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "unused-first":
          if (a.isUnused !== b.isUnused) return a.isUnused ? -1 : 1;
          return b.sizeBytes - a.sizeBytes;
        case "most-used":
          if (a.usageCount !== b.usageCount) return b.usageCount - a.usageCount;
          return b.sizeBytes - a.sizeBytes;
        case "date-desc":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

    return list;
  }, [mediaItems, filterBy, search, sortBy]);

  const filteredSiteMedia = useMemo(() => {
    if (filterBy === "unused") return [];
    const q = search.trim().toLowerCase();
    return siteMediaItems
      .filter((item) => {
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.url.toLowerCase().includes(q) ||
          item.usages.some((u) => u.label.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === "name-asc") return a.label.localeCompare(b.label);
        if (sortBy === "name-desc") return b.label.localeCompare(a.label);
        return b.usageCount - a.usageCount;
      });
  }, [siteMediaItems, filterBy, search, sortBy]);

  const handleUploadMedia = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingNew(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await Promise.all(
        Array.from(files).map((file) => uploadMediaAsset(file, "brand-assets"))
      );
      await onRecalculate();
      setStatusMessage(
        `Uploaded ${files.length} image(s) to Firebase Media Library.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload image."
      );
    } finally {
      setUploadingNew(false);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    if (!renameDraft.trim()) {
      setErrorMessage("File name cannot be empty.");
      return;
    }
    setBusyKey(`rename-${id}`);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await renameMediaLibraryItem(id, renameDraft.trim());
      setRenamingId(null);
      await onRecalculate();
      setStatusMessage(`Renamed media file to "${renameDraft.trim()}".`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to rename image."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleReplaceUploaded = async (item: MediaLibraryItem, file: File) => {
    setBusyKey(`replace-${item.id}`);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await replaceMediaLibraryItem(item.id, file);
      await Promise.all([onDataMutated(), onRecalculate()]);
      setStatusMessage(
        `Replaced "${item.fileName}" with "${file.name}". Updated ${res.updatedDocs} record(s) across the website.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to replace image."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleReplaceStatic = async (
    item: SiteReferencedMediaItem,
    file: File
  ) => {
    setBusyKey(`replace-static-${item.key}`);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await replaceStaticSiteMedia(item.url, file);
      await Promise.all([onDataMutated(), onRecalculate()]);
      setStatusMessage(
        `Replaced "${item.label}" everywhere (${res.updatedDocs} record(s) updated).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to replace site media."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteOne = async (item: MediaLibraryItem) => {
    const promptMsg = item.isUnused
      ? `Delete unused image "${item.fileName}" (${formatStorageBytes(
          item.sizeBytes
        )})?`
      : `WARNING: "${item.fileName}" is currently used in ${item.usageCount} place(s) (${item.usages
          .map((u) => u.label)
          .slice(0, 3)
          .join(", ")}). Deleting it will break those image links. Continue?`;

    if (!confirm(promptMsg)) return;
    setBusyKey(`delete-${item.id}`);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await deleteMediaLibraryItem(item.id);
      await onRecalculate();
      setStatusMessage(`Deleted "${item.fileName}" from Firebase storage.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete media."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteAllUnused = async () => {
    const unused = mediaItems.filter((m) => m.isUnused);
    if (unused.length === 0) return;
    const totalUnusedBytes = unused.reduce((s, m) => s + m.sizeBytes, 0);
    if (
      !confirm(
        `Delete all ${unused.length} unused uploaded image(s) (${formatStorageBytes(
          totalUnusedBytes
        )})? Images actively used in Properties, Hero Carousel, Reels, or Testimonials will NOT be touched.`
      )
    ) {
      return;
    }

    setBusyKey("delete-unused");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await Promise.all(unused.map((item) => deleteMediaLibraryItem(item.id)));
      await onRecalculate();
      setStatusMessage(
        `Freed ${formatStorageBytes(totalUnusedBytes)} by deleting ${
          unused.length
        } unused image(s).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to clean up unused images."
      );
    } finally {
      setBusyKey(null);
    }
  };

  const copyUrl = (key: string, url: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Storage &amp; Media Manager
          </h1>
          <p className="text-sm text-[#737373]">
            Inspect all website media, detect unused uploads, sort by size or
            usage, rename files, or replace any image site-wide.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white cursor-pointer transition-colors">
          {uploadingNew ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          <span>{uploadingNew ? "Uploading..." : "Upload Media"}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploadingNew}
            className="hidden"
            onChange={(e) => {
              void handleUploadMedia(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {/* Quota Summary Bar */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#111111]">
                Storage Usage ({mediaItems.length} Uploaded ·{" "}
                {siteMediaItems.length} Site Assets)
              </h2>
              <p className="text-xs text-[#737373]">
                {unusedCount > 0 ? (
                  <span className="text-amber-700 font-medium">
                    {unusedCount} unused uploaded image
                    {unusedCount === 1 ? "" : "s"} flagged below
                  </span>
                ) : (
                  <span>All uploaded images are actively referenced on site</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void onRecalculate()}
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

            {canDelete && unusedCount > 0 && (
              <button
                type="button"
                onClick={() => void handleDeleteAllUnused()}
                disabled={busyKey === "delete-unused" || clearingStorage}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors disabled:opacity-50"
              >
                {busyKey === "delete-unused" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                <span>Delete Unused ({unusedCount})</span>
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => void onClearAllStorage()}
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
              <strong>{formatStorageBytes(storageStats.usedBytes)}</strong> used
              ({storageStats.percentUsed.toFixed(2)}%)
            </span>
            <span className="text-[#0284C7]">
              <strong>{formatStorageBytes(storageStats.availableBytes)}</strong>{" "}
              available of {formatStorageBytes(storageStats.quotaBytes)}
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

      {statusMessage && (
        <div className="rounded-xl bg-[#E0F2FE] border border-[#38BDF8] px-4 py-3 text-sm text-[#090D12]">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, URL, or property..."
            className="w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All (${mediaItems.length + siteMediaItems.length})` },
              { id: "unused", label: `Unused (${unusedCount})` },
              { id: "used", label: `Used (${mediaItems.length - unusedCount})` },
              { id: "site-refs", label: `Site Assets (${siteMediaItems.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterBy(f.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
                filterBy === f.id
                  ? "bg-[#090D12] text-white border-[#090D12]"
                  : "bg-[#F4F7FA] text-[#111111] border-[#E2E8F0] hover:border-[#38BDF8]"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-[#737373]" />
          <select
            aria-label="Sort media items"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as MediaSortOption)}
            className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-2 text-xs font-medium text-[#111111]"
          >
            <option value="size-desc">Size: Largest First</option>
            <option value="size-asc">Size: Smallest First</option>
            <option value="unused-first">Usage: Unused First</option>
            <option value="most-used">Usage: Most Used</option>
            <option value="name-asc">Name: A → Z</option>
            <option value="name-desc">Name: Z → A</option>
            <option value="date-desc">Date: Newest First</option>
            <option value="date-asc">Date: Oldest First</option>
          </select>
        </div>
      </div>

      {/* Uploaded Firebase Media Grid */}
      {filterBy !== "site-refs" && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[#111111]">
            Uploaded Firebase Media ({filteredAndSortedMedia.length})
          </h2>

          {filteredAndSortedMedia.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#737373]">
              {mediaItems.length === 0
                ? "No uploaded images stored in Firebase yet."
                : "No uploaded images match the selected filter/search."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredAndSortedMedia.map((item) => {
                const isRenaming = renamingId === item.id;
                const isReplacing = busyKey === `replace-${item.id}`;
                const isDeleting = busyKey === `delete-${item.id}`;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-2xl bg-white border overflow-hidden flex flex-col justify-between shadow-xs transition-colors",
                      item.isUnused
                        ? "border-amber-300 bg-amber-50/20"
                        : "border-[#E2E8F0]"
                    )}
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full bg-[#F4F7FA] overflow-hidden border-b border-[#E2E8F0]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.fileName}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          {item.isUnused ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-white px-2.5 py-0.5 text-[11px] font-semibold shadow-xs">
                              <AlertTriangle className="h-3 w-3" />
                              <span>Unused · Not Used Anywhere</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[11px] font-semibold shadow-xs">
                              <Check className="h-3 w-3" />
                              <span>
                                Used ({item.usageCount}{" "}
                                {item.usageCount === 1 ? "place" : "places"})
                              </span>
                            </span>
                          )}
                        </div>
                        <span className="absolute top-3 right-3 rounded-full bg-[#090D12]/80 backdrop-blur-xs text-white px-2.5 py-0.5 text-[11px] font-semibold">
                          {formatStorageBytes(item.sizeBytes)}
                        </span>
                      </div>

                      <div className="p-4 space-y-3">
                        {/* Name / Inline Rename */}
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleRenameSubmit(item.id);
                                }
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              aria-label="New file name"
                              className="flex-1 rounded-lg border border-[#38BDF8] bg-[#F4F7FA] px-2.5 py-1.5 text-xs font-medium text-[#111111]"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={busyKey === `rename-${item.id}`}
                              onClick={() => void handleRenameSubmit(item.id)}
                              className="rounded-lg bg-[#090D12] text-white px-2.5 py-1.5 text-xs font-medium hover:bg-[#0284C7]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              aria-label="Cancel rename"
                              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#737373] hover:text-[#111111]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className="text-sm font-semibold text-[#111111] truncate"
                              title={item.fileName}
                            >
                              {item.fileName}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(item.id);
                                setRenameDraft(item.fileName);
                              }}
                              title="Rename file"
                              aria-label={`Rename ${item.fileName}`}
                              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#737373] hover:border-[#38BDF8] hover:text-[#0284C7] shrink-0"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#737373]">
                          <span className="rounded-md bg-[#F4F7FA] border border-[#E2E8F0] px-2 py-0.5 font-medium text-[#111111]">
                            {item.scope}
                          </span>
                          <span>{item.mimeType}</span>
                          <span>·</span>
                          <span>
                            {new Date(item.createdAt).toLocaleDateString("en-IN")}
                          </span>
                        </div>

                        {/* Usage Locations */}
                        {item.usages.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {item.usages.slice(0, 4).map((u, idx) => (
                              <span
                                key={`${u.collection}-${u.docId}-${idx}`}
                                className="rounded-md bg-[#E0F2FE]/70 text-[#0284C7] px-2 py-0.5 text-[11px] font-medium truncate max-w-full"
                              >
                                {u.label}
                              </span>
                            ))}
                            {item.usages.length > 4 && (
                              <span className="text-[11px] text-[#737373]">
                                +{item.usages.length - 4} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            Flagged unused: Not referenced in Hero Carousel,
                            Properties, Reels, Testimonials, or Logo.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions Row */}
                    <div className="px-4 py-3 bg-[#F4F7FA]/60 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#38BDF8] hover:text-[#0284C7] cursor-pointer transition-colors">
                        {isReplacing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Replace className="h-3.5 w-3.5 text-[#0284C7]" />
                        )}
                        <span>{isReplacing ? "Replacing..." : "Replace"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isReplacing}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleReplaceUploaded(item, f);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => copyUrl(item.id, item.url)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#38BDF8]"
                      >
                        {copiedKey === item.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>URL</span>
                          </>
                        )}
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          disabled={isDeleting || isReplacing}
                          onClick={() => void handleDeleteOne(item)}
                          aria-label={`Delete ${item.fileName}`}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Site Assets (Static / External Images actively referenced on Website) */}
      {(filterBy === "all" || filterBy === "site-refs" || filterBy === "used") &&
        filteredSiteMedia.length > 0 && (
          <div className="space-y-3 pt-2">
            <div>
              <h2 className="text-base font-semibold text-[#111111]">
                Website Referenced Assets ({filteredSiteMedia.length})
              </h2>
              <p className="text-xs text-[#737373]">
                Local and external images currently displayed across the site.
                Replace any asset here to update it everywhere automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSiteMedia.map((item) => {
                const isReplacing = busyKey === `replace-static-${item.key}`;
                return (
                  <div
                    key={item.key}
                    className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full bg-[#F4F7FA] overflow-hidden border-b border-[#E2E8F0]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.label}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-3 left-3 rounded-full bg-[#090D12]/80 text-white px-2.5 py-0.5 text-[11px] font-medium">
                          {item.source === "local_asset"
                            ? "Built-in Site Asset"
                            : "External URL"}
                        </span>
                      </div>

                      <div className="p-4 space-y-2">
                        <p
                          className="text-sm font-semibold text-[#111111] truncate"
                          title={item.url}
                        >
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#737373] truncate">
                          {item.url}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.usages.slice(0, 4).map((u, idx) => (
                            <span
                              key={`${u.docId}-${idx}`}
                              className="rounded-md bg-[#E0F2FE]/70 text-[#0284C7] px-2 py-0.5 text-[11px] font-medium truncate max-w-full"
                            >
                              {u.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-[#F4F7FA]/60 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] hover:border-[#38BDF8] hover:text-[#0284C7] cursor-pointer transition-colors">
                        {isReplacing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5 text-[#0284C7]" />
                        )}
                        <span>
                          {isReplacing
                            ? "Replacing Site-Wide..."
                            : "Replace Everywhere"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isReplacing}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleReplaceStatic(item, f);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => copyUrl(item.key, item.url)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#38BDF8]"
                      >
                        {copiedKey === item.key ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedKey === item.key ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
    </div>
  );
}
