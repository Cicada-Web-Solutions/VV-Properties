'use client';

import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Film,
  Globe,
  MessageSquareQuote,
  Upload,
  Trash2,
  Plus,
  Check,
  X,
  Star,
  FileText,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { OFFICIAL_BUSINESS_PROFILE } from '@/lib/demo/businessProfile';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { hasPermission } from '@/lib/rbac';
import { cn, formatBytes, formatDate } from '@/lib/utils';
import { contentRepo } from '@/lib/repositories/contentRepo';
import type { MediaCategory, MediaItem, Testimonial, WebsitePage } from '@/types/models';

type ContentTab = 'media' | 'reels' | 'pages' | 'testimonials';

export default function ContentPage() {
  const { role } = useAuth();
  const { toast } = useToast();
  const canWrite = hasPermission(role, 'content:write');
  const canApprove = hasPermission(role, 'content:approve');

  const [tab, setTab] = useState<ContentTab>('media');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [pages, setPages] = useState<WebsitePage[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [uploadPct, setUploadPct] = useState<number | null>(null);

  // Page modal
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<WebsitePage | null>(null);
  const [previewPage, setPreviewPage] = useState<WebsitePage | null>(null);
  const [pageForm, setPageForm] = useState({
    slug: '',
    title: '',
    content: '',
    metaTitle: '',
    metaDescription: '',
    keywords: '',
    published: true,
  });
  const [savingPage, setSavingPage] = useState(false);

  // Testimonial modal
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testForm, setTestForm] = useState({
    authorName: '',
    company: '',
    rating: '5',
    feedback: '',
  });

  // Delete confirm
  const [deleteMediaTarget, setDeleteMediaTarget] = useState<MediaItem | null>(null);

  useEffect(() => {
    const unsubs = [
      contentRepo.subscribeMedia((items) => setMedia(items), () => {}),
      contentRepo.subscribePages((items) => setPages(items), () => {}),
      contentRepo.subscribeTestimonials((items) => setTestimonials(items), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const libraryItems = media.filter((m) => m.category === 'image' || m.category === 'document');
  const reelItems = media.filter((m) => m.category === 'reel' || m.category === 'video');

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: MediaCategory
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      for (const file of Array.from(files)) {
        setUploadPct(0);
        await contentRepo.uploadMedia(file, category, 'global', file.name, '', setUploadPct);
      }
      toast({ title: 'Uploaded to Firebase Storage', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Check Storage rules/config',
        variant: 'error',
      });
    } finally {
      setUploadPct(null);
      e.target.value = '';
    }
  };

  const openPageEditor = (pg?: WebsitePage) => {
    if (pg) {
      setEditingPage(pg);
      setPageForm({
        slug: pg.slug,
        title: pg.title,
        content: pg.content,
        metaTitle: pg.seo?.metaTitle || '',
        metaDescription: pg.seo?.metaDescription || '',
        keywords: (pg.seo?.keywords || []).join(', '),
        published: pg.published ?? true,
      });
    } else {
      setEditingPage(null);
      setPageForm({
        slug: '',
        title: '',
        content: '',
        metaTitle: '',
        metaDescription: '',
        keywords: '',
        published: true,
      });
    }
    setPageModalOpen(true);
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPage(true);
    try {
      await contentRepo.savePage(
        {
          slug: pageForm.slug.trim(),
          title: pageForm.title.trim(),
          content: pageForm.content,
          published: pageForm.published,
          seo: {
            metaTitle: pageForm.metaTitle.trim(),
            metaDescription: pageForm.metaDescription.trim(),
            keywords: pageForm.keywords
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          },
        },
        editingPage?.pageId
      );
      toast({ title: 'Website page saved', variant: 'success' });
      setPageModalOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save page',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setSavingPage(false);
    }
  };

  const handleCreateTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await contentRepo.createTestimonial({
        authorName: testForm.authorName.trim(),
        company: testForm.company.trim(),
        rating: Number(testForm.rating) || 5,
        feedback: testForm.feedback.trim(),
        status: 'pending',
      });
      toast({ title: 'Testimonial added for approval', variant: 'success' });
      setTestModalOpen(false);
      setTestForm({ authorName: '', company: '', rating: '5', feedback: '' });
    } catch (err) {
      toast({
        title: 'Failed to create testimonial',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  return (
    <ProtectedRoute division="content">
      <PortalShell
        title="Content"
        subtitle="Manage official business profile, media library, video tours, website pages, and testimonials"
      >
        {/* Official Business Profile Summary */}
        <Card className="mb-6 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">{OFFICIAL_BUSINESS_PROFILE.name}</h2>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#101722]">
                  Verified Official Profile
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {OFFICIAL_BUSINESS_PROFILE.description}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                <strong>Address:</strong> {OFFICIAL_BUSINESS_PROFILE.location} &middot;{' '}
                <strong>Hours:</strong> {OFFICIAL_BUSINESS_PROFILE.hours}
              </p>
            </div>
            <div className="text-xs space-y-1.5">
              <p className="font-semibold text-slate-700">Services Offered</p>
              <div className="flex flex-wrap gap-1.5 max-w-sm">
                {OFFICIAL_BUSINESS_PROFILE.services.map((s) => (
                  <span
                    key={s}
                    className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2 py-0.5 text-[11px] text-slate-700"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
            {[
              { id: 'media' as ContentTab, label: 'Media Library', icon: ImageIcon },
              { id: 'reels' as ContentTab, label: 'Reels & Videos', icon: Film },
              { id: 'pages' as ContentTab, label: 'Pages & SEO', icon: Globe },
              { id: 'testimonials' as ContentTab, label: 'Testimonials', icon: MessageSquareQuote },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                    tab === t.id
                      ? 'bg-[#EEF4FC] text-[#2863A8]'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'media' && canWrite && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#3478C8] px-4 py-2 text-xs font-medium text-white hover:bg-[#2863A8]">
              <Upload className="h-4 w-4" />
              Upload Image / Doc
              <input
                type="file"
                accept="image/*,.pdf"
                multiple
                className="hidden"
                onChange={(e) => handleUpload(e, 'image')}
              />
            </label>
          )}

          {tab === 'reels' && canWrite && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#3478C8] px-4 py-2 text-xs font-medium text-white hover:bg-[#2863A8]">
              <Upload className="h-4 w-4" />
              Upload Reel / Video
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => handleUpload(e, 'reel')}
              />
            </label>
          )}

          {tab === 'pages' && canWrite && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => openPageEditor()}>
              New Page
            </Button>
          )}

          {tab === 'testimonials' && canWrite && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setTestModalOpen(true)}>
              Add Testimonial
            </Button>
          )}
        </div>

        {uploadPct !== null && (
          <Card className="mb-5 p-4">
            <div className="flex justify-between text-xs text-slate-600 mb-1.5">
              <span>Uploading to Firebase Storage...</span>
              <span>{uploadPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#3478C8] transition-all"
                style={{ width: `${uploadPct}%` }}
              />
            </div>
          </Card>
        )}

        {/* Media Library Tab */}
        {tab === 'media' && (
          libraryItems.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="h-6 w-6" />}
              title="Media library is empty"
              description="Upload property images or brochures to store them in Firebase Storage."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {libraryItems.map((m) => (
                <Card key={m.mediaId} className="overflow-hidden">
                  <div className="h-40 bg-slate-100">
                    {m.mimeType.startsWith('image/') ? (
                      <img src={m.url} alt={m.fileName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-slate-500">
                        <FileText className="h-8 w-8" />
                        <span className="mt-1 text-xs">{m.mimeType}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3.5">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {m.title || m.fileName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatBytes(m.sizeBytes)} &middot; {formatDate(m.createdAt)}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-[#2863A8] hover:underline"
                      >
                        Open
                      </a>
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => setDeleteMediaTarget(m)}
                          className="text-rose-600 hover:text-rose-700 cursor-pointer"
                          aria-label="Delete media"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )
        )}

        {/* Reels & Videos Tab */}
        {tab === 'reels' && (
          reelItems.length === 0 ? (
            <EmptyState
              icon={<Film className="h-6 w-6" />}
              title="No reels or videos uploaded"
              description="Upload vertical reels or property walkthrough videos to Firebase Storage."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reelItems.map((r) => (
                <Card key={r.mediaId} className="overflow-hidden">
                  {r.mimeType === 'video/youtube' ? (
                    <div className="flex h-56 flex-col items-center justify-center bg-slate-900 p-4 text-center text-white">
                      <Film className="h-8 w-8 text-[#3478C8]" />
                      <p className="mt-2 text-xs font-medium line-clamp-2">{r.title}</p>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 rounded-lg bg-[#3478C8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2863A8]"
                      >
                        Watch on YouTube
                      </a>
                    </div>
                  ) : (
                    <video src={r.url} controls className="h-56 w-full bg-slate-900 object-cover" />
                  )}
                  <div className="flex items-center justify-between p-4">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {r.title || r.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500">{formatBytes(r.sizeBytes)}</p>
                    </div>
                    {canWrite && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteMediaTarget(r)}
                        icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                      />
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )
        )}

        {/* Pages & SEO Tab */}
        {tab === 'pages' && (
          pages.length === 0 ? (
            <EmptyState
              icon={<Globe className="h-6 w-6" />}
              title="No website pages configured"
              description="Create CMS pages and configure SEO metadata stored in Firestore."
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Slug</th>
                      <th className="px-4 py-3">SEO Meta Title</th>
                      <th className="px-4 py-3">Updated</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pages.map((pg) => (
                      <tr key={pg.pageId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">{pg.title}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">/{pg.slug}</td>
                        <td className="px-4 py-3 text-slate-600">{pg.seo?.metaTitle || '—'}</td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(pg.updatedAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => setPreviewPage(pg)}>
                              Preview
                            </Button>
                            {canWrite && (
                              <>
                                <Button size="sm" variant="ghost" onClick={() => openPageEditor(pg)}>
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => contentRepo.deletePage(pg.pageId)}
                                >
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        )}

        {/* Testimonials Tab */}
        {tab === 'testimonials' && (
          testimonials.length === 0 ? (
            <EmptyState
              icon={<MessageSquareQuote className="h-6 w-6" />}
              title="No testimonials yet"
              description="Client reviews and approval workflow items will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {testimonials.map((t) => (
                <Card key={t.testimonialId} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{t.authorName}</p>
                      {t.company && <p className="text-xs text-slate-500">{t.company}</p>}
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{t.feedback}</p>
                  {canApprove && (
                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                      {t.status !== 'approved' && (
                        <Button
                          size="sm"
                          variant="green"
                          icon={<Check className="h-3.5 w-3.5" />}
                          onClick={() =>
                            contentRepo.updateTestimonialStatus(t.testimonialId, 'approved')
                          }
                        >
                          Approve
                        </Button>
                      )}
                      {t.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<X className="h-3.5 w-3.5" />}
                          onClick={() =>
                            contentRepo.updateTestimonialStatus(t.testimonialId, 'rejected')
                          }
                        >
                          Reject
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => contentRepo.deleteTestimonial(t.testimonialId)}
                      >
                        Delete
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )
        )}

        {/* Page Editor Modal */}
        <Modal
          open={pageModalOpen}
          onClose={() => setPageModalOpen(false)}
          title={editingPage ? 'Edit Website Page' : 'Create Website Page'}
          size="lg"
          footer={
            <>
              <Button variant="outline" onClick={() => setPageModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="page-form" loading={savingPage}>
                Save Page
              </Button>
            </>
          }
        >
          <form id="page-form" onSubmit={handleSavePage} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Page Title *</label>
                <input
                  type="text"
                  required
                  value={pageForm.title}
                  onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={pageForm.slug}
                  onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })}
                  placeholder="about-us"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Content *</label>
                <textarea
                  required
                  rows={5}
                  value={pageForm.content}
                  onChange={(e) => setPageForm({ ...pageForm, content: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  SEO Meta Title
                </label>
                <input
                  type="text"
                  value={pageForm.metaTitle}
                  onChange={(e) => setPageForm({ ...pageForm, metaTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={pageForm.keywords}
                  onChange={(e) => setPageForm({ ...pageForm, keywords: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  SEO Meta Description
                </label>
                <textarea
                  rows={2}
                  value={pageForm.metaDescription}
                  onChange={(e) => setPageForm({ ...pageForm, metaDescription: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
            </div>
          </form>
        </Modal>

        {/* Testimonial Modal */}
        <Modal
          open={testModalOpen}
          onClose={() => setTestModalOpen(false)}
          title="Add Client Testimonial"
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setTestModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="testimonial-form">
                Submit Testimonial
              </Button>
            </>
          }
        >
          <form id="testimonial-form" onSubmit={handleCreateTestimonial} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Author Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={testForm.authorName}
                onChange={(e) => setTestForm({ ...testForm, authorName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Company / Role
                </label>
                <input
                  type="text"
                  value={testForm.company}
                  onChange={(e) => setTestForm({ ...testForm, company: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Rating</label>
                <select
                  value={testForm.rating}
                  onChange={(e) => setTestForm({ ...testForm, rating: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Feedback *</label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={testForm.feedback}
                onChange={(e) => setTestForm({ ...testForm, feedback: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
              />
            </div>
          </form>
        </Modal>

        {/* Page Preview Modal */}
        <Modal
          open={Boolean(previewPage)}
          onClose={() => setPreviewPage(null)}
          title={previewPage ? `Preview: ${previewPage.title}` : 'Page Preview'}
          subtitle={previewPage ? `/${previewPage.slug}` : ''}
          size="lg"
          footer={
            <Button variant="outline" onClick={() => setPreviewPage(null)}>
              Close Preview
            </Button>
          }
        >
          {previewPage && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Search Engine Snippet Preview
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#3478C8]">
                  {previewPage.seo?.metaTitle || previewPage.title}
                </p>
                <p className="text-[11px] text-slate-500">
                  https://www.vvpropertiesrealty.com/{previewPage.slug}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {previewPage.seo?.metaDescription || 'No meta description configured.'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-display text-xl font-semibold text-[#101722]">
                  {previewPage.title}
                </h3>
                <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {previewPage.content}
                </div>
              </div>
            </div>
          )}
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteMediaTarget)}
          onClose={() => setDeleteMediaTarget(null)}
          onConfirm={async () => {
            if (!deleteMediaTarget) return;
            await contentRepo.deleteMedia(
              deleteMediaTarget.mediaId,
              deleteMediaTarget.storagePath
            );
            toast({ title: 'Media deleted', variant: 'success' });
            setDeleteMediaTarget(null);
          }}
          title="Delete Media File"
          description={`Remove "${deleteMediaTarget?.fileName}" from Firebase Storage and Media Library?`}
          confirmLabel="Delete"
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
