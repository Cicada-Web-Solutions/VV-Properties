"use client";

import { useState } from "react";
import { Loader2, Plus, Star, Trash2, Upload, X } from "lucide-react";
import {
  AVAILABILITY_STATUSES,
  PROPERTY_TYPES,
  type AvailabilityStatus,
  type Property,
  type PropertyType,
} from "@/types/database";
import { slugify } from "@/lib/utils/format";
import { firebaseRepo } from "@/lib/firebase/repository";
import { uploadMediaAsset } from "@/lib/firebase/storage";

interface PropertyEditorModalProps {
  property: Property | null;
  onClose: () => void;
  onSaved: () => void;
}

interface GalleryDraft {
  image_url: string;
  alt_text: string;
  is_cover: boolean;
}

export function PropertyEditorModal({
  property,
  onClose,
  onSaved,
}: PropertyEditorModalProps) {
  const isEditing = Boolean(property);

  const [title, setTitle] = useState(property?.title ?? "");
  const [slug, setSlug] = useState(property?.slug ?? "");
  const [shortDesc, setShortDesc] = useState(property?.short_description ?? "");
  const [description, setDescription] = useState(property?.description ?? "");
  const [propertyType, setPropertyType] = useState<PropertyType>(
    property?.property_type ?? "Residential Plot"
  );
  const [location, setLocation] = useState(property?.location ?? "");
  const [microLocation, setMicroLocation] = useState(
    property?.micro_location ?? ""
  );
  const [price, setPrice] = useState(
    property?.price !== null && property?.price !== undefined
      ? String(property.price)
      : ""
  );
  const [priceLabel, setPriceLabel] = useState(property?.price_label ?? "");
  const [priceOnRequest, setPriceOnRequest] = useState(
    property?.price_on_request ?? false
  );
  const [areaValue, setAreaValue] = useState(
    property?.area_value !== null && property?.area_value !== undefined
      ? String(property.area_value)
      : ""
  );
  const [areaUnit, setAreaUnit] = useState(property?.area_unit ?? "sq ft");
  const [plotDimensions, setPlotDimensions] = useState(
    property?.plot_dimensions ?? ""
  );
  const [availabilityStatus, setAvailabilityStatus] =
    useState<AvailabilityStatus>(property?.availability_status ?? "Available");
  const [isFeatured, setIsFeatured] = useState(property?.is_featured ?? false);
  const [isPublished, setIsPublished] = useState(
    property?.is_published ?? true
  );
  const [amenitiesText, setAmenitiesText] = useState(
    property?.amenities?.join(", ") ?? ""
  );
  const [landmarksText, setLandmarksText] = useState(
    property?.nearby_landmarks?.join(", ") ?? ""
  );
  const [approvalDetails, setApprovalDetails] = useState(
    property?.approval_details ?? ""
  );
  const [coverImageUrl, setCoverImageUrl] = useState(
    property?.cover_image_url ||
      property?.images?.find((img) => img.is_cover)?.image_url ||
      property?.images?.[0]?.image_url ||
      ""
  );
  const [uploadingCover, setUploadingCover] = useState(false);

  const initialGallery: GalleryDraft[] =
    property?.images && property.images.length > 0
      ? property.images.map((img) => ({
          image_url: img.image_url,
          alt_text: img.alt_text,
          is_cover: img.is_cover,
        }))
      : property?.cover_image_url
      ? [
          {
            image_url: property.cover_image_url,
            alt_text: property.title,
            is_cover: true,
          },
        ]
      : [];

  const [gallery, setGallery] = useState<GalleryDraft[]>(initialGallery);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const result = await uploadMediaAsset(file, property?.id || "cover");
      setCoverImageUrl(result.url);
      setGallery((prev) => {
        const cleaned = prev.map((g) => ({ ...g, is_cover: false }));
        const existingIdx = cleaned.findIndex((g) => g.image_url === result.url);
        if (existingIdx >= 0) {
          cleaned[existingIdx].is_cover = true;
          return cleaned;
        }
        return [
          {
            image_url: result.url,
            alt_text: title || file.name,
            is_cover: true,
          },
          ...cleaned,
        ];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cover upload failed.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const uploaded: GalleryDraft[] = [];
      for (const file of files) {
        const result = await uploadMediaAsset(file, property?.id || "gallery");
        uploaded.push({
          image_url: result.url,
          alt_text: title || file.name,
          is_cover: gallery.length === 0 && uploaded.length === 0,
        });
      }
      setGallery((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addImageUrl = () => {
    if (!newImageUrl.trim()) return;
    setGallery((prev) => [
      ...prev,
      {
        image_url: newImageUrl.trim(),
        alt_text: title || "Property photo",
        is_cover: prev.length === 0,
      },
    ]);
    setNewImageUrl("");
  };

  const setCoverIndex = (idx: number) => {
    setGallery((prev) =>
      prev.map((img, i) => {
        if (i === idx) {
          setCoverImageUrl(img.image_url);
        }
        return { ...img, is_cover: i === idx };
      })
    );
  };

  const removeImageIndex = (idx: number) => {
    setGallery((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((img) => img.is_cover)) {
        next[0].is_cover = true;
        setCoverImageUrl(next[0].image_url);
      } else if (next.length === 0) {
        setCoverImageUrl("");
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const trimmedCover = coverImageUrl.trim();
    let finalGallery = [...gallery];
    if (trimmedCover) {
      const matchIdx = finalGallery.findIndex((g) => g.image_url === trimmedCover);
      finalGallery = finalGallery.map((g, i) => ({
        ...g,
        is_cover: i === matchIdx,
      }));
      if (matchIdx < 0) {
        finalGallery.unshift({
          image_url: trimmedCover,
          alt_text: title.trim() || "Cover photo",
          is_cover: true,
        });
      }
    }

    const coverUrl =
      trimmedCover ||
      finalGallery.find((g) => g.is_cover)?.image_url ||
      finalGallery[0]?.image_url ||
      null;

    const payload = {
      title: title.trim(),
      slug: (slug.trim() || slugify(title)).toLowerCase(),
      short_description: shortDesc.trim(),
      description: description.trim(),
      property_type: propertyType,
      location: location.trim(),
      micro_location: microLocation.trim() || null,
      price: price ? Number(price) : null,
      price_label: priceLabel.trim() || null,
      price_on_request: priceOnRequest,
      area_value: areaValue ? Number(areaValue) : null,
      area_unit: areaUnit.trim() || "sq ft",
      plot_dimensions: plotDimensions.trim() || null,
      availability_status: availabilityStatus,
      is_featured: isFeatured,
      is_published: isPublished,
      amenities: amenitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      nearby_landmarks: landmarksText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      approval_details: approvalDetails.trim() || null,
      map_url: null,
      latitude: null,
      longitude: null,
      cover_image_url: coverUrl,
      galleryImages: finalGallery,
    };

    try {
      await firebaseRepo.saveProperty(
        {
          ...payload,
          images: [],
        },
        isEditing ? property!.id : undefined
      );
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save property."
      );
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  return (
    <div className="fixed inset-0 z-[90] bg-[#090D12]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E2E8F0]">
          <h2 className="text-xl font-semibold text-[#111111]">
            {isEditing ? "Edit Property" : "Add New Property"}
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

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!isEditing) setSlug(slugify(e.target.value));
                }}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                URL Slug *
              </label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Property Type *
              </label>
              <select
                value={propertyType}
                onChange={(e) =>
                  setPropertyType(e.target.value as PropertyType)
                }
                className={inputCls}
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Location *
              </label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Saravanampatti, Coimbatore"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Micro Location
              </label>
              <input
                value={microLocation}
                onChange={(e) => setMicroLocation(e.target.value)}
                placeholder="Landmark / Road"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Numeric Price (INR)
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 6500000"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Display Price Label
              </label>
              <input
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
                placeholder="e.g. ₹65 Lakhs"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Availability
              </label>
              <select
                value={availabilityStatus}
                onChange={(e) =>
                  setAvailabilityStatus(e.target.value as AvailabilityStatus)
                }
                className={inputCls}
              >
                {AVAILABILITY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Area Value
              </label>
              <input
                type="number"
                step="any"
                value={areaValue}
                onChange={(e) => setAreaValue(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Area Unit
              </label>
              <input
                value={areaUnit}
                onChange={(e) => setAreaUnit(e.target.value)}
                placeholder="sq ft / Cents / Acres"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Dimensions
              </label>
              <input
                value={plotDimensions}
                onChange={(e) => setPlotDimensions(e.target.value)}
                placeholder="e.g. 40 ft × 60 ft"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Short Summary
            </label>
            <input
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Full Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Amenities (comma-separated)
              </label>
              <input
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
                placeholder="Blacktop Roads, Street Lights, Compound Wall"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Nearby Landmarks (comma-separated)
              </label>
              <input
                value={landmarksText}
                onChange={(e) => setLandmarksText(e.target.value)}
                placeholder="Tech Park — 5 mins, Airport — 15 mins"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Approval Details (optional)
            </label>
            <input
              value={approvalDetails}
              onChange={(e) => setApprovalDetails(e.target.value)}
              placeholder="DTCP Approved / LPA Approved / Leave blank if not applicable"
              className={inputCls}
            />
          </div>

          {/* Property Images: Dedicated Cover Image + Additional Gallery */}
          <div className="rounded-2xl border border-[#E2E8F0] p-4 space-y-4">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#111111]">
              Property Images
            </span>

            {/* Cover Image Option */}
            <div className="rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111111]">
                  Cover Image (Used on Property Card &amp; Main Preview)
                </span>
                <label className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-3.5 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] transition-colors">
                  {uploadingCover ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload Cover Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCover}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                {coverImageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={coverImageUrl}
                    alt="Cover preview"
                    className="h-20 w-28 rounded-lg object-cover border border-[#E2E8F0] bg-white shrink-0"
                  />
                )}
                <input
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="Cover image URL or upload cover photo above..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-medium text-[#737373]">
                Additional Gallery Photos
              </span>
              <label className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] hover:text-white transition-colors">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Upload Gallery Photos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadFiles}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste an image URL..."
                className={inputCls}
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="shrink-0 rounded-xl bg-[#090D12] text-white px-4 text-xs font-medium inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {gallery.map((img, idx) => (
                  <div
                    key={`${img.image_url}-${idx}`}
                    className="relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F4F7FA]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.image_url}
                      alt={img.alt_text}
                      className="h-24 w-full object-cover"
                    />
                    <div className="flex items-center justify-between p-1.5 bg-white text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCoverIndex(idx)}
                        className={`inline-flex items-center gap-1 font-medium ${
                          img.is_cover ? "text-[#0284C7]" : "text-[#737373]"
                        }`}
                      >
                        <Star
                          className={`h-3 w-3 ${
                            img.is_cover ? "fill-current" : ""
                          }`}
                        />
                        <span>{img.is_cover ? "Cover" : "Set Cover"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImageIndex(idx)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={priceOnRequest}
                onChange={(e) => setPriceOnRequest(e.target.checked)}
                className="h-4 w-4 accent-[#0284C7]"
              />
              <span>Price on Request</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#0284C7]"
              />
              <span>Featured Property</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#0284C7]"
              />
              <span>Published Live</span>
            </label>
          </div>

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
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-2.5 text-sm font-medium transition-colors"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? "Save Changes" : "Create Property"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
