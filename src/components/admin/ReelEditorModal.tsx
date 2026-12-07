"use client";

import { useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import {
  REEL_CATEGORIES,
  type Reel,
  type ReelCategory,
  type ReelSourceType,
} from "@/types/database";
import { firebaseRepo } from "@/lib/firebase/repository";
import {
  isTemporaryBlobUrl,
  uploadMediaAsset,
} from "@/lib/firebase/storage";

interface ReelEditorModalProps {
  reel: Reel | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ReelEditorModal({
  reel,
  onClose,
  onSaved,
}: ReelEditorModalProps) {
  const isEditing = Boolean(reel);

  const [title, setTitle] = useState(reel?.title ?? "");
  const [description, setDescription] = useState(reel?.description ?? "");
  const [category, setCategory] = useState<ReelCategory>(
    reel?.category ?? "Property Tour"
  );
  const [location, setLocation] = useState(reel?.location ?? "");
  const [sourceType, setSourceType] = useState<ReelSourceType>(
    reel?.source_type ?? "instagram"
  );
  const [instagramUrl, setInstagramUrl] = useState(reel?.instagram_url ?? "");
  const [videoUrl, setVideoUrl] = useState(reel?.video_url ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(
    reel?.thumbnail_url ?? "/images/reel-villa-tour.jpg"
  );
  const [durationLabel, setDurationLabel] = useState(
    reel?.duration_label ?? ""
  );
  const [displayOrder, setDisplayOrder] = useState(
    String(reel?.display_order ?? 0)
  );
  const [isPublished, setIsPublished] = useState(reel?.is_published ?? true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadMedia = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    try {
      const uploaded = await uploadMediaAsset(file, "reels", (pct) =>
        setUploadProgress(pct)
      );
      onDone(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      isTemporaryBlobUrl(thumbnailUrl) ||
      isTemporaryBlobUrl(videoUrl)
    ) {
      setError("Temporary blob: URLs cannot be saved. Wait for uploads to complete.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await firebaseRepo.saveReel(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          location: location.trim() || null,
          source_type: sourceType,
          instagram_url: instagramUrl.trim() || null,
          video_url: videoUrl.trim() || null,
          thumbnail_url: thumbnailUrl.trim(),
          duration_label: durationLabel.trim() || null,
          property_id: reel?.property_id ?? null,
          display_order: Number(displayOrder) || 0,
          is_published: isPublished,
        },
        isEditing ? reel!.id : undefined
      );
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save reel.");
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  return (
    <div className="fixed inset-0 z-[90] bg-[#090D12]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E2E8F0]">
          <h2 className="text-xl font-semibold text-[#111111]">
            {isEditing ? "Edit Reel / Video Tour" : "Add Reel / Video Tour"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full bg-[#F4F7FA] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ReelCategory)}
                className={inputCls}
              >
                {REEL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Location
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Vadavalli, Coimbatore"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Source Type
              </label>
              <select
                value={sourceType}
                onChange={(e) =>
                  setSourceType(e.target.value as ReelSourceType)
                }
                className={inputCls}
              >
                <option value="instagram">Instagram Reel URL</option>
                <option value="hosted_video">Direct Hosted Video URL</option>
                <option value="uploaded_video">Uploaded Video File</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Display Order
              </label>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Duration Label
              </label>
              <input
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="0:45"
                className={inputCls}
              />
            </div>
          </div>

          {sourceType === "instagram" ? (
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Instagram Reel URL
              </label>
              <input
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://www.instagram.com/reel/SHORTCODE/"
                className={inputCls}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                  Video File URL (MP4 / WebM)
                </label>
                <label className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] text-[#090D12] px-3 py-1 text-xs font-medium cursor-pointer">
                  <Upload className="h-3 w-3" />
                  <span>Upload Video</span>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadMedia(f, (url) => setVideoUrl(url));
                    }}
                  />
                </label>
              </div>
              <input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Thumbnail Image URL *
              </label>
              <label className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-3 py-1 text-xs font-medium cursor-pointer">
                <Upload className="h-3 w-3" />
                <span>Upload Thumbnail</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadMedia(f, (url) => setThumbnailUrl(url));
                  }}
                />
              </label>
            </div>
            <input
              required
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              className={inputCls}
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium pt-1">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-[#0284C7]"
            />
            <span>Published on Website</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#E2E8F0] px-6 py-2.5 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-2.5 text-sm font-medium transition-colors"
            >
              {(saving || uploading) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              <span>
                {uploading
                  ? `Uploading (${uploadProgress}%)...`
                  : isEditing
                  ? "Save Reel"
                  : "Add Reel"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
