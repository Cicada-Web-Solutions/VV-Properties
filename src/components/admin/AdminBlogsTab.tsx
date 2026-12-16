"use client";

import { useState } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { firebaseRepo } from "@/lib/firebase/repository";
import { isTemporaryBlobUrl, uploadMediaAsset } from "@/lib/firebase/storage";
import { cn, slugify } from "@/lib/utils/format";
import type { BlogPost } from "@/types/database";

const BLOG_CATEGORIES = [
  "Development Insights",
  "Location Guide",
  "Buyer Checklist",
  "Construction Standards",
  "Project Updates",
];

interface AdminBlogsTabProps {
  blogs: BlogPost[];
  canDelete: boolean;
  onMutated: () => Promise<void>;
}

export function AdminBlogsTab({
  blogs,
  canDelete,
  onMutated,
}: AdminBlogsTabProps) {
  const [editing, setEditing] = useState<BlogPost | null | undefined>(
    undefined
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const togglePublish = async (blog: BlogPost) => {
    setBusyId(blog.id);
    setError(null);
    setStatusMessage(null);
    const nextPublished = !blog.is_published;
    try {
      await firebaseRepo.saveBlog(
        {
          title: blog.title,
          slug: blog.slug,
          excerpt: blog.excerpt,
          content: blog.content,
          category: blog.category,
          author_name: blog.author_name,
          images: blog.images,
          seo_title: blog.seo_title,
          seo_description: blog.seo_description,
          published_at: blog.published_at,
          is_published: nextPublished,
          is_featured: blog.is_featured,
        },
        blog.id
      );
      await onMutated();
      setStatusMessage(
        nextPublished
          ? `Published "${blog.title}" to /blogs/${blog.slug}.`
          : `Moved "${blog.title}" to Draft (hidden from public site).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update blog status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (blog: BlogPost) => {
    if (!canDelete) return;
    if (!confirm(`Delete blog "${blog.title}" permanently?`)) return;
    setBusyId(blog.id);
    setError(null);
    setStatusMessage(null);
    try {
      await firebaseRepo.deleteBlog(blog.id);
      await onMutated();
      setStatusMessage(`Deleted "${blog.title}" permanently.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete blog.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">Blogs &amp; Journal</h1>
          <p className="text-sm text-[#737373]">
            Publish architectural &amp; market insights with 0 to 5 images per
            article.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] text-[#090D12] px-5 py-2.5 text-sm font-medium hover:bg-[#0284C7] hover:text-white transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>New Blog Post</span>
        </button>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {blogs.map((blog) => (
          <div
            key={blog.id}
            className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden flex flex-col justify-between shadow-xs"
          >
            <div>
              {blog.images.length > 0 ? (
                <div className="relative aspect-[16/9] w-full bg-[#F4F7FA]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={blog.images[0]}
                    alt={blog.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 right-3 rounded-full bg-[#090D12]/80 text-white px-2.5 py-0.5 text-[11px] font-medium">
                    {blog.images.length}/5 Photos
                  </span>
                </div>
              ) : (
                <div className="px-5 pt-5 pb-2 flex items-center justify-between text-xs text-[#737373]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#0284C7]">
                    <BookOpen className="h-3.5 w-3.5" />
                    Text Article (0 Photos)
                  </span>
                </div>
              )}

              <div className="p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                  <span className="rounded-full bg-[#E0F2FE] text-[#0284C7] px-2.5 py-0.5">
                    {blog.category}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 border",
                      blog.is_published
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    )}
                  >
                    {blog.is_published ? "Published" : "Draft"}
                  </span>
                  {blog.is_featured && (
                    <span className="rounded-full bg-[#38BDF8] text-[#090D12] px-2.5 py-0.5 inline-flex items-center gap-1">
                      <Star className="h-3 w-3 fill-current" /> Featured
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-[#111111] line-clamp-2">
                  {blog.title}
                </h3>
                <p className="text-xs text-[#737373] line-clamp-3">
                  {blog.excerpt || blog.content}
                </p>
              </div>
            </div>

            <div className="px-5 pb-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyId === blog.id}
                onClick={() => void togglePublish(blog)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium",
                  blog.is_published
                    ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                    : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                )}
              >
                {blog.is_published ? (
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
                onClick={() => setEditing(blog)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              {canDelete && (
                <button
                  type="button"
                  disabled={busyId === blog.id}
                  onClick={() => void handleDelete(blog)}
                  aria-label={`Delete ${blog.title}`}
                  className="ml-auto inline-flex items-center justify-center rounded-lg border border-red-200 text-red-600 p-1.5 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}

        {blogs.length === 0 && (
          <div className="col-span-full rounded-2xl bg-white border border-[#E2E8F0] p-10 text-center text-sm text-[#737373]">
            No blog posts created yet. Click &ldquo;New Blog Post&rdquo; above
            to publish your first article (photos are completely optional).
          </div>
        )}
      </div>

      {editing !== undefined && (
        <BlogEditorModal
          blog={editing}
          onClose={() => setEditing(undefined)}
          onSaved={async (savedTitle, published, isEdit) => {
            setEditing(undefined);
            await onMutated();
            setError(null);
            setStatusMessage(
              isEdit
                ? `Updated "${savedTitle}" (${published ? "Published live" : "Saved as Draft"}).`
                : published
                ? `Published "${savedTitle}" live on /blogs.`
                : `Saved "${savedTitle}" as Draft.`
            );
          }}
        />
      )}
    </div>
  );
}

function BlogEditorModal({
  blog,
  onClose,
  onSaved,
}: {
  blog: BlogPost | null;
  onClose: () => void;
  onSaved: (
    title: string,
    isPublished: boolean,
    isEditing: boolean
  ) => Promise<void>;
}) {
  const isEditing = Boolean(blog);
  const [title, setTitle] = useState(blog?.title ?? "");
  const [slug, setSlug] = useState(blog?.slug ?? "");
  const [category, setCategory] = useState(
    blog?.category ?? "Development Insights"
  );
  const [authorName, setAuthorName] = useState(
    blog?.author_name ?? "V.V Properties Editorial"
  );
  const [excerpt, setExcerpt] = useState(blog?.excerpt ?? "");
  const [content, setContent] = useState(blog?.content ?? "");
  const [seoTitle, setSeoTitle] = useState(blog?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(
    blog?.seo_description ?? ""
  );
  const [images, setImages] = useState<string[]>((blog?.images ?? []).slice(0, 5));
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(blog?.is_featured ?? false);
  const [isPublished, setIsPublished] = useState(blog?.is_published ?? true);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 5 - images.length);
    if (remainingSlots === 0) {
      setError("Each blog post supports a maximum of 5 photos.");
      e.target.value = "";
      return;
    }

    setUploading(true);
    setError(null);
    const chosen = files.slice(0, remainingSlots);
    try {
      for (let i = 0; i < chosen.length; i++) {
        const res = await uploadMediaAsset(chosen[i], "blogs", (pct) => {
          setUploadPct(Math.round(((i + pct / 100) / chosen.length) * 100));
        });
        setImages((prev) =>
          prev.length < 5 ? [...prev, res.url] : prev
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      setUploadPct(0);
      e.target.value = "";
    }
  };

  const addImageByUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (isTemporaryBlobUrl(trimmed)) {
      setError("Temporary blob URLs cannot be saved.");
      return;
    }
    if (images.length >= 5) {
      setError("Maximum 5 images allowed per blog post.");
      return;
    }
    setError(null);
    setImages((prev) => [...prev, trimmed]);
    setNewImageUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;

    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) {
      setError("Blog title and article content are required.");
      return;
    }

    const pendingUrl = newImageUrl.trim();
    if (pendingUrl && isTemporaryBlobUrl(pendingUrl)) {
      setError("Temporary blob URLs cannot be saved.");
      return;
    }

    const finalImages = [
      ...images,
      ...(pendingUrl && images.length < 5 && !images.includes(pendingUrl)
        ? [pendingUrl]
        : []),
    ].slice(0, 5);

    const resolvedSlug =
      (slug.trim() || slugify(cleanTitle)).toLowerCase() ||
      `blog-${Date.now().toString(36)}`;
    const resolvedExcerpt =
      excerpt.trim() || cleanContent.slice(0, 180).trim();

    setSaving(true);
    setError(null);
    try {
      await firebaseRepo.saveBlog(
        {
          title: cleanTitle,
          slug: resolvedSlug,
          category: category.trim() || "Development Insights",
          author_name: authorName.trim() || "V.V Properties",
          excerpt: resolvedExcerpt,
          content: cleanContent,
          images: finalImages,
          seo_title: seoTitle.trim(),
          seo_description: seoDescription.trim(),
          published_at: blog?.published_at,
          is_featured: isFeatured,
          is_published: isPublished,
        },
        blog?.id
      );
      await onSaved(cleanTitle, isPublished, isEditing);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save blog post.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-[#090D12]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E2E8F0]">
          <h2 className="text-xl font-semibold text-[#111111]">
            {isEditing ? "Edit Blog Post" : "Create New Blog Post"}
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
                Blog Title *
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
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="auto-generated-from-title"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputCls}
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Author
              </label>
              <input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Short Excerpt
            </label>
            <input
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="2-sentence editorial summary (optional — auto-fills from article)..."
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Full Article Content *
            </label>
            <textarea
              required
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your article paragraphs here (separate paragraphs with a blank line)..."
              className={inputCls}
            />
          </div>

          {/* Optional Photos (0 to 5 max) */}
          <div className="rounded-2xl bg-[#F4F7FA] border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
                  Photos (Optional · {images.length}/5 attached)
                </p>
                <p className="text-[11px] text-[#737373]">
                  Posts work cleanly with 0 photos or up to 5 photos.
                </p>
              </div>
              {images.length < 5 && (
                <label className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] text-[#090D12] px-4 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] hover:text-white transition-colors">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {uploading ? `Uploading (${uploadPct}%)...` : "Upload Photos"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleUploadPhotos}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {images.length < 5 && (
              <div className="flex gap-2">
                <input
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste photo URL..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={addImageByUrl}
                  className="shrink-0 rounded-xl bg-[#090D12] text-white px-4 text-xs font-medium inline-flex items-center gap-1"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Blog photo ${idx + 1}`}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove blog photo"
                      className="absolute top-1 right-1 h-6 w-6 rounded-full bg-white/95 text-red-600 flex items-center justify-center shadow-xs"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional SEO Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                SEO Title (Optional)
              </label>
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Defaults to blog title..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                SEO Meta Description (Optional)
              </label>
              <input
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Defaults to short excerpt..."
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#0284C7]"
              />
              <span>Featured Article</span>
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
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? "Save Blog Post" : "Publish Blog Post"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
