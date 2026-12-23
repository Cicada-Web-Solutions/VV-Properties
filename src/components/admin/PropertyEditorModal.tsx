"use client";

import { useState } from "react";
import { Loader2, Plus, Star, Trash2, Upload, Video, X } from "lucide-react";
import {
  AVAILABILITY_STATUSES,
  PRESET_AMENITIES,
  PROPERTY_TYPES,
  normalizeAvailabilityStatus,
  type AvailabilityStatus,
  type Property,
  type PropertyType,
  type PropertyVideo,
} from "@/types/database";
import { slugify } from "@/lib/utils/format";
import { firebaseRepo } from "@/lib/firebase/repository";
import {
  isTemporaryBlobUrl,
  uploadMediaAsset,
  uploadPropertyVideoAsset,
} from "@/lib/firebase/storage";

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

function parseCommaList(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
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
    useState<AvailabilityStatus>(
      property
        ? normalizeAvailabilityStatus(property.availability_status)
        : "Ongoing"
    );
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
  const [coverProgress, setCoverProgress] = useState(0);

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
  const [videos, setVideos] = useState<PropertyVideo[]>(property?.videos ?? []);
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoSource, setNewVideoSource] =
    useState<PropertyVideo["source_type"]>("youtube");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeAmenities = parseCommaList(amenitiesText);

  const togglePresetAmenity = (amenity: string) => {
    const current = parseCommaList(amenitiesText);
    const exists = current.some(
      (a) => a.toLowerCase() === amenity.toLowerCase()
    );
    const next = exists
      ? current.filter((a) => a.toLowerCase() !== amenity.toLowerCase())
      : [...current, amenity];
    setAmenitiesText(next.join(", "));
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setCoverProgress(0);
    setError(null);
    try {
      const result = await uploadMediaAsset(
        file,
        property?.id || "cover",
        (pct) => setCoverProgress(pct)
      );
      setCoverImageUrl(result.url);
      setGallery((prev) => {
        const cleaned = prev.map((g) => ({ ...g, is_cover: false }));
        const existingIdx = cleaned.findIndex(
          (g) => g.image_url === result.url
        );
        if (existingIdx >= 0) {
          cleaned[existingIdx].is_cover = true;
          return cleaned;
        }
        return [
          {
            image_url: result.url,
            alt_text: title.trim() || file.name,
            is_cover: true,
          },
          ...cleaned,
        ];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cover upload failed.");
    } finally {
      setUploadingCover(false);
      setCoverProgress(0);
      e.target.value = "";
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    const failedNames: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadStatusText(`Uploading ${i + 1} of ${files.length} (0%)...`);
        try {
          const result = await uploadMediaAsset(
            file,
            property?.id || "gallery",
            (pct) =>
              setUploadStatusText(
                `Uploading ${i + 1} of ${files.length} (${pct}%)...`
              )
          );
          // Append each uploaded image immediately so successful uploads are never lost
          setGallery((prev) => {
            const shouldBeCover = prev.length === 0 && !coverImageUrl.trim();
            return [
              ...prev,
              {
                image_url: result.url,
                alt_text: title.trim() || file.name,
                is_cover: shouldBeCover,
              },
            ];
          });
          if (!coverImageUrl.trim() && i === 0) {
            setCoverImageUrl(result.url);
          }
        } catch (err) {
          const reason = err instanceof Error ? err.message : "Upload failed";
          failedNames.push(`${file.name}: ${reason}`);
        }
      }

      if (failedNames.length > 0) {
        setError(
          `Some gallery uploads failed (${failedNames.length}/${files.length}): ${failedNames[0]}`
        );
      }
    } finally {
      setUploading(false);
      setUploadStatusText(null);
      e.target.value = "";
    }
  };

  const addImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (isTemporaryBlobUrl(trimmed)) {
      setError(
        "Temporary browser blob: URLs cannot be saved. Upload the photo file instead."
      );
      return;
    }
    setError(null);
    const shouldBeCover = gallery.length === 0 && !coverImageUrl.trim();
    setGallery((prev) => [
      ...prev,
      {
        image_url: trimmed,
        alt_text: title.trim() || "Property photo",
        is_cover: shouldBeCover,
      },
    ]);
    if (shouldBeCover) {
      setCoverImageUrl(trimmed);
    }
    setNewImageUrl("");
  };

  const setCoverIndex = (idx: number) => {
    const target = gallery[idx];
    if (!target) return;
    setCoverImageUrl(target.image_url);
    setGallery((prev) =>
      prev.map((img, i) => ({ ...img, is_cover: i === idx }))
    );
  };

  const removeImageIndex = (idx: number) => {
    const next = gallery.filter((_, i) => i !== idx);
    if (next.length > 0 && !next.some((img) => img.is_cover)) {
      const updated = next.map((img, i) => ({ ...img, is_cover: i === 0 }));
      setGallery(updated);
      setCoverImageUrl(updated[0].image_url);
    } else if (next.length === 0) {
      setGallery([]);
      setCoverImageUrl("");
    } else {
      setGallery(next);
      const currentCover = next.find((img) => img.is_cover);
      if (currentCover) setCoverImageUrl(currentCover.image_url);
    }
  };

  const detectVideoSource = (
    rawUrl: string
  ): PropertyVideo["source_type"] => {
    const lower = rawUrl.toLowerCase();
    if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
      return "youtube";
    }
    if (lower.includes("instagram.com")) {
      return "instagram";
    }
    return newVideoSource;
  };

  const addVideoEntry = () => {
    const trimmed = newVideoUrl.trim();
    if (!trimmed) return;
    if (isTemporaryBlobUrl(trimmed)) {
      setError("Temporary blob URLs cannot be saved for videos.");
      return;
    }
    setError(null);
    const sourceType = detectVideoSource(trimmed);
    setVideos((prev) => [
      ...prev,
      {
        id: `vid-${Date.now()}-${prev.length}`,
        title: newVideoTitle.trim() || `Property Video ${prev.length + 1}`,
        url: trimmed,
        source_type: sourceType,
        display_order: prev.length,
      },
    ]);
    setNewVideoTitle("");
    setNewVideoUrl("");
  };

  const handleUploadVideoFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setVideoProgress(0);
    setError(null);
    try {
      const uploaded = await uploadPropertyVideoAsset(
        file,
        property?.id || "videos",
        (pct) => setVideoProgress(pct)
      );
      setVideos((prev) => [
        ...prev,
        {
          id: `vid-${Date.now()}-${prev.length}`,
          title:
            newVideoTitle.trim() ||
            file.name.replace(/\.[^.]+$/, "") ||
            `Uploaded Video ${prev.length + 1}`,
          url: uploaded.url,
          source_type: "uploaded",
          display_order: prev.length,
        },
      ]);
      setNewVideoTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video upload failed.");
    } finally {
      setUploadingVideo(false);
      setVideoProgress(0);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading || uploadingCover || uploadingVideo) {
      setError("Please wait for all media uploads to complete before saving.");
      return;
    }

    const trimmedCover = coverImageUrl.trim();
    if (
      isTemporaryBlobUrl(trimmedCover) ||
      gallery.some((g) => isTemporaryBlobUrl(g.image_url))
    ) {
      setError(
        "Temporary blob: image URLs cannot be saved. Please upload files cleanly first."
      );
      return;
    }

    setSaving(true);
    setError(null);

    let finalGallery = [...gallery];
    if (trimmedCover) {
      const matchIdx = finalGallery.findIndex(
        (g) => g.image_url === trimmedCover
      );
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
      amenities: parseCommaList(amenitiesText),
      nearby_landmarks: parseCommaList(landmarksText),
      approval_details: approvalDetails.trim() || null,
      map_url: property?.map_url ?? null,
      latitude: property?.latitude ?? null,
      longitude: property?.longitude ?? null,
      cover_image_url: coverUrl,
      galleryImages: finalGallery,
      videos: videos.map((v, idx) => ({ ...v, display_order: idx })),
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

  const isBusy = saving || uploading || uploadingCover || uploadingVideo;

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
              <label
                htmlFor="property-availability-status"
                className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1"
              >
                Project Status
              </label>
              <select
                id="property-availability-status"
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

          {/* Preset + Custom Amenities & Landmarks */}
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1.5">
                Quick-Toggle Preset Amenities
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_AMENITIES.map((item) => {
                  const selected = activeAmenities.some(
                    (a) => a.toLowerCase() === item.toLowerCase()
                  );
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => togglePresetAmenity(item)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                        selected
                          ? "bg-[#090D12] text-white border-[#090D12]"
                          : "bg-[#F4F7FA] text-[#111111] border-[#E2E8F0] hover:border-[#38BDF8]"
                      }`}
                    >
                      {selected ? "✓ " : "+ "}
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Amenities (preset + custom, comma-separated)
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
              Property Images ({gallery.length} saved in gallery)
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
                  <span>
                    {uploadingCover
                      ? `Uploading (${coverProgress}%)...`
                      : "Upload Cover Photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCover}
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
                {uploadStatusText ? ` · ${uploadStatusText}` : ""}
              </span>
              <label className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] hover:text-white transition-colors">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploading ? "Uploading..." : "Upload Gallery Photos"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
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

          {/* Property Videos (YouTube, Instagram, Direct URL, or Upload) */}
          <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#111111]">
                <Video className="h-4 w-4 text-[#0284C7]" />
                <span>Property Videos ({videos.length} attached)</span>
              </span>
              <label className="inline-flex items-center gap-1.5 rounded-full bg-[#090D12] text-white px-4 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] transition-colors">
                {uploadingVideo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploadingVideo
                    ? `Uploading (${videoProgress}%)...`
                    : "Upload Video File"}
                </span>
                <input
                  type="file"
                  accept="video/*"
                  disabled={uploadingVideo}
                  onChange={handleUploadVideoFile}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto_auto] gap-2">
              <input
                value={newVideoTitle}
                onChange={(e) => setNewVideoTitle(e.target.value)}
                placeholder="Video label (e.g. Drone Tour)"
                className={inputCls}
              />
              <input
                value={newVideoUrl}
                onChange={(e) => setNewVideoUrl(e.target.value)}
                placeholder="Paste YouTube, Instagram, or MP4 URL..."
                className={inputCls}
              />
              <select
                value={newVideoSource}
                onChange={(e) =>
                  setNewVideoSource(
                    e.target.value as PropertyVideo["source_type"]
                  )
                }
                className={inputCls}
              >
                <option value="youtube">YouTube</option>
                <option value="instagram">Instagram</option>
                <option value="url">Direct URL</option>
              </select>
              <button
                type="button"
                onClick={addVideoEntry}
                className="shrink-0 rounded-xl bg-[#38BDF8] text-[#090D12] px-4 py-2.5 text-xs font-semibold hover:bg-[#0284C7] hover:text-white transition-colors inline-flex items-center justify-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Attach</span>
              </button>
            </div>

            {videos.length > 0 && (
              <div className="space-y-2 pt-1">
                {videos.map((v, idx) => (
                  <div
                    key={v.id || `${v.url}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#111111] truncate">
                        {v.title}
                      </p>
                      <p className="text-[#737373] truncate">
                        [{v.source_type}] {v.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setVideos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-red-500 hover:text-red-700 p-1 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {uploading || uploadingCover
                  ? "Uploading Images..."
                  : isEditing
                  ? "Save Changes"
                  : "Create Property"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
