"use client";

import { useState } from "react";
import { Loader2, Star, Upload, X } from "lucide-react";
import type { Testimonial } from "@/types/database";
import { firebaseRepo } from "@/lib/firebase/repository";
import {
  isTemporaryBlobUrl,
  uploadMediaAsset,
} from "@/lib/firebase/storage";

interface TestimonialEditorModalProps {
  testimonial: Testimonial | null;
  onClose: () => void;
  onSaved: () => void;
}

export function TestimonialEditorModal({
  testimonial,
  onClose,
  onSaved,
}: TestimonialEditorModalProps) {
  const isEditing = Boolean(testimonial);

  const [authorName, setAuthorName] = useState(testimonial?.author_name ?? "");
  const [authorRole, setAuthorRole] = useState(
    testimonial?.author_role ?? "Verified Buyer"
  );
  const [location, setLocation] = useState(
    testimonial?.location ?? "Coimbatore"
  );
  const [quote, setQuote] = useState(testimonial?.quote ?? "");
  const [rating, setRating] = useState(testimonial?.rating ?? 5);
  const [avatarUrl, setAvatarUrl] = useState(testimonial?.avatar_url ?? "");
  const [displayOrder, setDisplayOrder] = useState(
    String(testimonial?.display_order ?? 0)
  );
  const [isPublished, setIsPublished] = useState(
    testimonial?.is_published ?? true
  );
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    try {
      const uploaded = await uploadMediaAsset(file, "testimonials", (pct) =>
        setUploadProgress(pct)
      );
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) {
      setError("Please wait for the customer photo upload to finish.");
      return;
    }
    if (isTemporaryBlobUrl(avatarUrl)) {
      setError("Temporary blob: URLs cannot be saved.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await firebaseRepo.saveTestimonial(
        {
          author_name: authorName.trim(),
          author_role: authorRole.trim() || "Verified Buyer",
          location: location.trim() || "Coimbatore",
          quote: quote.trim(),
          rating,
          avatar_url: avatarUrl.trim() || null,
          display_order: Number(displayOrder) || 0,
          is_published: isPublished,
        },
        isEditing ? testimonial!.id : undefined
      );
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save testimonial."
      );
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
            {isEditing ? "Edit Testimonial" : "Add Client Testimonial"}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Customer Name *
              </label>
              <input
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Karthik Subramanian"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Role / Property Purchased
              </label>
              <input
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="e.g. Villa Buyer · Verified Client"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Location
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Coimbatore"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Rating (1–5)
              </label>
              <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Set rating to ${star}`}
                    className={
                      star <= rating ? "text-[#F2B705]" : "text-[#CBD5E1]"
                    }
                  >
                    <Star className="h-4 w-4 fill-current" />
                  </button>
                ))}
              </div>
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
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Customer Review / Quote *
            </label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Share the verified customer feedback..."
              className={inputCls}
            />
          </div>

          <div className="rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111111]">
                Customer Photo (Optional)
              </span>
              <label className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-3.5 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] transition-colors">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploading
                    ? `Uploading (${uploadProgress}%)...`
                    : "Upload Photo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleUploadAvatar}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex items-center gap-3">
              {avatarUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarUrl}
                  alt={authorName || "Customer"}
                  className="h-12 w-12 rounded-full object-cover border border-[#E2E8F0] bg-white shrink-0"
                />
              )}
              <input
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Optional image URL or upload above..."
                className={inputCls}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium pt-1">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-[#0284C7]"
            />
            <span>Published on Homepage</span>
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
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {(saving || uploading) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              <span>{isEditing ? "Save Testimonial" : "Add Testimonial"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
