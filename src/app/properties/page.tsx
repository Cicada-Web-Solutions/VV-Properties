'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  LayoutGrid,
  List,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Eye,
  Upload,
  Trash2,
  Edit3,
  CheckCircle2,
  Archive,
  FileText,
  Star,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal, Drawer, ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, SkeletonRow } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { hasPermission } from '@/lib/rbac';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import type { Property, PropertyCategory, PropertyMedia, PropertyStatus } from '@/types/models';

const PAGE_SIZE = 9;

interface PropertyFormState {
  title: string;
  description: string;
  categoryId: string;
  price: string;
  currency: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  bedrooms: string;
  bathrooms: string;
  areaSqFt: string;
  amenitiesText: string;
  status: PropertyStatus;
  media: PropertyMedia[];
}

const EMPTY_FORM: PropertyFormState = {
  title: '',
  description: '',
  categoryId: '',
  price: '',
  currency: 'INR',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  bedrooms: '3',
  bathrooms: '3',
  areaSqFt: '1800',
  amenitiesText: '24/7 Security, Covered Parking, Clubhouse',
  status: 'draft',
  media: [],
};

export default function PropertiesPage() {
  const { profile, role } = useAuth();
  const { toast } = useToast();

  const canWrite = hasPermission(role, 'properties:write');
  const canDelete = hasPermission(role, 'properties:delete');

  const [loading, setLoading] = useState(true);
  const [properties, setProperties] = useState<Property[]>([]);
  const [categories, setCategories] = useState<PropertyCategory[]>([]);

  // View & Filters
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'views'>('newest');
  const [page, setPage] = useState(1);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals / Drawers
  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [form, setForm] = useState<PropertyFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [detailProperty, setDetailProperty] = useState<Property | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Inline category creation
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('q');
      const action = params.get('action');
      if (q) setSearch(q);
      if (action === 'new' && canWrite) {
        setEditingProperty(null);
        setForm(EMPTY_FORM);
        setFormOpen(true);
      }
    }
  }, [canWrite]);

  useEffect(() => {
    const unsubProps = propertiesRepo.subscribeAll(
      (items) => {
        setProperties(items);
        setLoading(false);
      },
      () => setLoading(false)
    );
    const unsubCats = propertiesRepo.subscribeCategories(
      (cats) => setCategories(cats),
      () => {}
    );
    return () => {
      unsubProps();
      unsubCats();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = properties.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.location.city.toLowerCase().includes(q) ||
        p.location.address.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'views') list.sort((a, b) => b.viewsCount - a.viewsCount);

    return list;
  }, [properties, search, statusFilter, categoryFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setEditingProperty(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.categoryId || '',
    });
    setFormOpen(true);
  };

  const openEdit = (p: Property) => {
    setEditingProperty(p);
    setForm({
      title: p.title,
      description: p.description,
      categoryId: p.categoryId,
      price: String(p.price),
      currency: p.currency || 'INR',
      address: p.location.address,
      city: p.location.city,
      state: p.location.state,
      zipCode: p.location.zipCode,
      bedrooms: String(p.specifications.bedrooms),
      bathrooms: String(p.specifications.bathrooms),
      areaSqFt: String(p.specifications.areaSqFt),
      amenitiesText: p.amenities.join(', '),
      status: p.status,
      media: p.media || [],
    });
    setFormOpen(true);
  };

  const handleMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mediaType: 'image' | 'video' | 'document'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const targetPropId = editingProperty?.propertyId || `temp_${Date.now()}`;
    try {
      for (const file of Array.from(files)) {
        setUploadProgress(0);
        const uploaded = await propertiesRepo.uploadPropertyMedia(
          targetPropId,
          file,
          mediaType,
          form.media.length === 0 && mediaType === 'image',
          (pct) => setUploadProgress(pct)
        );
        setForm((prev) => ({
          ...prev,
          media: [...prev.media, uploaded],
        }));
      }
      toast({ title: 'Media uploaded to Firebase Storage', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Check Firebase Storage rules/config',
        variant: 'error',
      });
    } finally {
      setUploadProgress(null);
      e.target.value = '';
    }
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 3) {
      toast({ title: 'Title must be at least 3 characters', variant: 'error' });
      return;
    }
    if (form.description.trim().length < 10) {
      toast({ title: 'Description must be at least 10 characters', variant: 'error' });
      return;
    }

    setSaving(true);
    try {
      const cat = categories.find((c) => c.categoryId === form.categoryId);
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        categoryId: form.categoryId || 'general',
        categoryName: cat?.name || '',
        price: Number(form.price) || 0,
        currency: form.currency || 'INR',
        location: {
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          zipCode: form.zipCode.trim(),
        },
        amenities: form.amenitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        specifications: {
          bedrooms: Number(form.bedrooms) || 0,
          bathrooms: Number(form.bathrooms) || 0,
          areaSqFt: Number(form.areaSqFt) || 0,
        },
        media: form.media,
        agentId: editingProperty?.agentId || profile?.userId || '',
        status: form.status,
      };

      if (editingProperty) {
        await propertiesRepo.update(editingProperty.propertyId, payload);
        toast({ title: 'Property updated', variant: 'success' });
      } else {
        await propertiesRepo.create(payload);
        toast({ title: 'Property created', variant: 'success' });
      }
      setFormOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save property',
        description: err instanceof Error ? err.message : 'Firestore write failed',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (prop: Property, status: PropertyStatus) => {
    try {
      await propertiesRepo.update(prop.propertyId, { status });
      toast({ title: `Property marked as ${status}`, variant: 'success' });
      if (detailProperty?.propertyId === prop.propertyId) {
        setDetailProperty({ ...prop, status });
      }
    } catch (err) {
      toast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Permission denied',
        variant: 'error',
      });
    }
  };

  const handleBulkStatus = async (status: PropertyStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await propertiesRepo.bulkUpdateStatus(selectedIds, status);
      toast({ title: `${selectedIds.length} properties updated to ${status}`, variant: 'success' });
      setSelectedIds([]);
    } catch (err) {
      toast({
        title: 'Bulk update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await propertiesRepo.remove(deleteTarget.propertyId);
      toast({ title: 'Property deleted', variant: 'success' });
      setDeleteTarget(null);
      if (detailProperty?.propertyId === deleteTarget.propertyId) {
        setDetailProperty(null);
      }
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Admin role required',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const id = await propertiesRepo.createCategory(newCatName.trim());
      setForm((prev) => ({ ...prev, categoryId: id }));
      setNewCatName('');
      setNewCatOpen(false);
      toast({ title: 'Category created', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Failed to create category',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <ProtectedRoute division="properties">
      <PortalShell
        title="Properties"
        subtitle="Manage real-estate listings, media galleries, pricing, and publication status"
      >
        {/* Top Toolbar */}
        <Card className="mb-6 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search title, city, address..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs focus:border-[#3478C8] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as PropertyStatus | 'all');
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active (Published)</option>
                <option value="draft">Draft</option>
                <option value="sold">Sold</option>
                <option value="inactive">Archived / Inactive</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort properties"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="views">Most Viewed</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-[#F5F7FA] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={cn(
                    'rounded-md p-1.5 cursor-pointer',
                    viewMode === 'grid' ? 'bg-white text-[#3478C8] shadow-xs' : 'text-slate-500'
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                  className={cn(
                    'rounded-md p-1.5 cursor-pointer',
                    viewMode === 'table' ? 'bg-white text-[#3478C8] shadow-xs' : 'text-slate-500'
                  )}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              {canWrite && (
                <Button
                  size="md"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={openCreate}
                >
                  Add Property
                </Button>
              )}
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && canWrite && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C5D9F1] bg-[#EEF4FC] px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#2863A8]">
                {selectedIds.length} property(ies) selected
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="green" onClick={() => handleBulkStatus('active')}>
                  Publish
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleBulkStatus('draft')}>
                  Unpublish
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleBulkStatus('inactive')}>
                  Archive
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                  Clear
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Content Area */}
        {loading ? (
          <Card>
            <table className="w-full">
              <tbody>
                <SkeletonRow cols={5} />
                <SkeletonRow cols={5} />
                <SkeletonRow cols={5} />
              </tbody>
            </table>
          </Card>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No matching properties found"
            description="Adjust your search or filters, or add a new property listing to Firestore."
            action={
              canWrite ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                  Add Property
                </Button>
              ) : undefined
            }
          />
        ) : viewMode === 'grid' ? (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {paginated.map((prop) => {
                const thumb =
                  prop.media?.find((m) => m.isPrimary)?.url ||
                  prop.media?.find((m) => m.type === 'image')?.url;
                const isSelected = selectedIds.includes(prop.propertyId);
                return (
                  <Card
                    key={prop.propertyId}
                    className={cn(
                      'overflow-hidden flex flex-col transition-all hover:border-slate-300',
                      isSelected && 'ring-2 ring-[#3478C8]'
                    )}
                  >
                    <div className="relative h-48 bg-slate-100">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={prop.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                          <Building2 className="h-8 w-8" />
                          <span className="mt-1 text-xs">No image</span>
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                        {canWrite && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(prop.propertyId)}
                            aria-label={`Select ${prop.title}`}
                            className="h-4 w-4 rounded border-slate-300 accent-[#3478C8] cursor-pointer"
                          />
                        )}
                        <StatusBadge status={prop.status} />
                      </div>
                      <div className="absolute right-3 top-3 rounded-lg bg-[#101722]/80 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
                        {prop.priceDisplay || formatCurrency(prop.price, prop.currency)}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="truncate text-sm font-semibold text-slate-900">{prop.title}</h3>
                      <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {prop.location.city}, {prop.location.state}
                      </p>

                      <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                          {prop.specifications.bedrooms} Beds
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Bath className="h-3.5 w-3.5 text-slate-400" />
                          {prop.specifications.bathrooms} Baths
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                          {prop.specifications.areaSqFt} sqft
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<Eye className="h-3.5 w-3.5" />}
                          onClick={() => setDetailProperty(prop)}
                        >
                          View Details
                        </Button>
                        <div className="flex items-center gap-1">
                          {canWrite && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEdit(prop)}
                              aria-label="Edit property"
                              icon={<Edit3 className="h-3.5 w-3.5" />}
                            />
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDeleteTarget(prop)}
                              aria-label="Delete property"
                              icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
            <Card className="mt-5">
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </Card>
          </>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    {canWrite && <th className="px-4 py-3 w-10"></th>}
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Specs</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((prop) => (
                    <tr key={prop.propertyId} className="hover:bg-slate-50/70">
                      {canWrite && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(prop.propertyId)}
                            onChange={() => toggleSelect(prop.propertyId)}
                            className="h-4 w-4 accent-[#3478C8] cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3 font-semibold text-[#101722]">
                        {prop.title}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {prop.location.city}, {prop.location.state}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 tabular-nums">
                        {prop.priceDisplay || formatCurrency(prop.price, prop.currency)}
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {prop.specifications.bedrooms}B / {prop.specifications.bathrooms}Ba ·{' '}
                        {prop.specifications.areaSqFt} sqft
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={prop.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDetailProperty(prop)}
                          >
                            View
                          </Button>
                          {canWrite && (
                            <Button size="sm" variant="ghost" onClick={() => openEdit(prop)}>
                              Edit
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDeleteTarget(prop)}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </Card>
        )}

        {/* Create / Edit Property Modal */}
        <Modal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editingProperty ? 'Edit Property' : 'Add New Property'}
          subtitle="All changes sync directly with Firestore and Firebase Storage"
          size="xl"
          footer={
            <>
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="property-form" loading={saving}>
                {editingProperty ? 'Save Changes' : 'Create Property'}
              </Button>
            </>
          }
        >
          <form id="property-form" onSubmit={handleSaveProperty} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Property Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Skyview Luxury Villa in ECR"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Category *</label>
                  <button
                    type="button"
                    onClick={() => setNewCatOpen((v) => !v)}
                    className="text-[11px] font-medium text-[#2863A8] hover:underline cursor-pointer"
                  >
                    + New Category
                  </button>
                </div>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="">Select category...</option>
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {newCatOpen && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Category name"
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#3478C8] focus:outline-none"
                    />
                    <Button size="sm" onClick={handleCreateCategory}>
                      Add
                    </Button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Price *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="25000000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  >
                    <option value="INR">INR</option>
                    <option value="USD">USD</option>
                    <option value="AED">AED</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Architectural highlights, neighborhood, and key investment details..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>

              {/* Location */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ZIP / PIN</label>
                  <input
                    type="text"
                    value={form.zipCode}
                    onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  />
                </div>
              </div>

              {/* Specs */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Bedrooms</label>
                  <input
                    type="number"
                    min={0}
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Bathrooms</label>
                  <input
                    type="number"
                    min={0}
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Area (sqft)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.areaSqFt}
                    onChange={(e) => setForm({ ...form, areaSqFt: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as PropertyStatus })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active (Published)</option>
                  <option value="sold">Sold</option>
                  <option value="inactive">Archived / Inactive</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.amenitiesText}
                  onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>

              {/* Media Upload */}
              <div className="sm:col-span-2 rounded-xl border border-dashed border-slate-300 bg-[#F5F7FA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Property Media &amp; Documents (Firebase Storage)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Upload photos, walkthrough videos, or floorplan PDFs
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5 text-[#3478C8]" />
                      Images
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleMediaUpload(e, 'image')}
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5 text-[#3478C8]" />
                      Videos
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => handleMediaUpload(e, 'video')}
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <FileText className="h-3.5 w-3.5 text-[#101722]" />
                      Documents
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="hidden"
                        onChange={(e) => handleMediaUpload(e, 'document')}
                      />
                    </label>
                  </div>
                </div>

                {uploadProgress !== null && (
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                      <span>Uploading to Firebase Storage...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-[#3478C8] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {form.media.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {form.media.map((m, idx) => (
                      <div
                        key={m.mediaId || idx}
                        className="relative rounded-lg border border-slate-200 bg-white p-2 text-[11px]"
                      >
                        {m.type === 'image' ? (
                          <img
                            src={m.url}
                            alt={m.name || 'Property media'}
                            className="h-20 w-full rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-20 items-center justify-center rounded bg-slate-100 text-slate-600">
                            {m.type.toUpperCase()}
                          </div>
                        )}
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                media: prev.media.map((item, i) => ({
                                  ...item,
                                  isPrimary: i === idx,
                                })),
                              }))
                            }
                            className={cn(
                              'inline-flex items-center gap-0.5 cursor-pointer',
                              m.isPrimary ? 'text-amber-600 font-semibold' : 'text-slate-400'
                            )}
                          >
                            <Star className="h-3 w-3" />
                            {m.isPrimary ? 'Primary' : 'Set'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                media: prev.media.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </form>
        </Modal>

        {/* Property Detail Drawer */}
        <Drawer
          open={Boolean(detailProperty)}
          onClose={() => setDetailProperty(null)}
          title={detailProperty?.title || 'Property Details'}
          subtitle={
            detailProperty
              ? `${detailProperty.location.city}, ${detailProperty.location.state}`
              : ''
          }
          width="lg"
          footer={
            detailProperty && (
              <>
                {canWrite && detailProperty.status !== 'active' && (
                  <Button
                    variant="green"
                    size="sm"
                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    onClick={() => handleStatusChange(detailProperty, 'active')}
                  >
                    Publish
                  </Button>
                )}
                {canWrite && detailProperty.status === 'active' && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Archive className="h-3.5 w-3.5" />}
                    onClick={() => handleStatusChange(detailProperty, 'inactive')}
                  >
                    Archive
                  </Button>
                )}
                {canWrite && (
                  <Button
                    size="sm"
                    onClick={() => {
                      const p = detailProperty;
                      setDetailProperty(null);
                      openEdit(p);
                    }}
                  >
                    Edit Listing
                  </Button>
                )}
              </>
            )
          }
        >
          {detailProperty && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={detailProperty.status} />
                  {detailProperty.demoLabel && (
                    <span className="text-[11px] font-medium text-slate-500">
                      &middot; {detailProperty.demoLabel}
                    </span>
                  )}
                </div>
                <p className="text-lg font-bold text-[#101722] tabular-nums">
                  {detailProperty.priceDisplay ||
                    formatCurrency(detailProperty.price, detailProperty.currency)}
                </p>
              </div>

              {detailProperty.media?.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {detailProperty.media.map((m, idx) => (
                    <div key={m.mediaId || idx} className="overflow-hidden rounded-xl border border-slate-200">
                      {m.type === 'image' ? (
                        <img src={m.url} alt="" className="h-36 w-full object-cover" />
                      ) : m.type === 'video' ? (
                        <video src={m.url} controls className="h-36 w-full object-cover" />
                      ) : (
                        <a
                          href={m.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-20 items-center justify-center gap-2 bg-slate-50 text-xs font-medium text-[#2863A8] hover:underline"
                        >
                          <FileText className="h-4 w-4" />
                          {m.name || 'Open Document'}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-center">
                <div>
                  <p className="text-xs text-slate-500">Bedrooms</p>
                  <p className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                    {detailProperty.specifications.bedrooms}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Bathrooms</p>
                  <p className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                    {detailProperty.specifications.bathrooms}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Area</p>
                  <p className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                    {detailProperty.specifications.areaSqFt} sqft
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {detailProperty.description}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Location
                </h4>
                <p className="mt-1 text-sm text-slate-700">
                  {detailProperty.location.address}, {detailProperty.location.city},{' '}
                  {detailProperty.location.state} {detailProperty.location.zipCode}
                </p>
              </div>

              {detailProperty.amenities.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Amenities
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detailProperty.amenities.map((a) => (
                      <span
                        key={a}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 flex justify-between">
                <span>Views: {detailProperty.viewsCount}</span>
                <span>Created: {formatDate(detailProperty.createdAt)}</span>
              </div>
            </div>
          )}
        </Drawer>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleting}
          title="Delete Property"
          description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
          confirmLabel="Delete Property"
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
