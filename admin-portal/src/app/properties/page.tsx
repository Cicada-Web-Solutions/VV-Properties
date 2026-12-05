'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Plus,
  Search,
  LayoutGrid,
  List,
  MapPin,
  Maximize2,
  Trash2,
  Edit3,
  Eye,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, SkeletonRow } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PropertyFormModal } from '@/components/properties/PropertyFormModal';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { hasPermission } from '@/lib/rbac';
import { cn, formatCurrency } from '@/lib/utils';
import { inferPropertyType, PROPERTY_TYPE_LABELS } from '@/lib/propertySchema';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import type { Property, PropertyCategory, PropertyStatus } from '@/types/models';

const PAGE_SIZE = 9;

export default function PropertiesPage() {
  const router = useRouter();
  const { role } = useAuth();
  const { toast } = useToast();

  const canWrite = hasPermission(role, 'properties:write');
  const canDelete = hasPermission(role, 'properties:delete');

  const [loading, setLoading] = useState(true);
  const [properties, setProperties] = useState<Property[]>([]);
  const [categories, setCategories] = useState<PropertyCategory[]>([]);

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PropertyStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('q');
      const action = params.get('action');
      if (q) setSearch(q);
      if (action === 'new' && canWrite) {
        setEditingProperty(null);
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

  const locations = useMemo(() => {
    const set = new Set<string>();
    properties.forEach((p) => {
      if (p.location.address) set.add(p.location.address);
    });
    return Array.from(set).sort();
  }, [properties]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (locationFilter !== 'all' && p.location.address !== locationFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.location.city.toLowerCase().includes(q) ||
        p.location.address.toLowerCase().includes(q)
      );
    });
  }, [properties, search, statusFilter, categoryFilter, locationFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await propertiesRepo.remove(deleteTarget.propertyId);
      toast({ title: 'Property deleted', variant: 'success' });
      setDeleteTarget(null);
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

  return (
    <ProtectedRoute division="properties">
      <PortalShell
        title="Properties"
        subtitle="Manage Coimbatore listings, type-specific specifications, and galleries"
      >
        {/* Filter Toolbar */}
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
                  placeholder="Search title, area, city..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs focus:border-[#3478C8] focus:bg-white focus:outline-none"
                />
              </div>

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
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by location"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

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
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="sold">Sold</option>
                <option value="inactive">Archived</option>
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
                  onClick={() => {
                    setEditingProperty(null);
                    setFormOpen(true);
                  }}
                >
                  Add Property
                </Button>
              )}
            </div>
          </div>
        </Card>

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
            description="Adjust your search or filters, or add a new property listing."
            action={
              canWrite ? (
                <Button
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setEditingProperty(null);
                    setFormOpen(true);
                  }}
                >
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
                const propType =
                  prop.propertyType || inferPropertyType(prop.categoryName, prop.categoryId);

                return (
                  <Card
                    key={prop.propertyId}
                    className="group overflow-hidden flex flex-col hover:border-[#3478C8]/60 transition-all"
                  >
                    <div
                      onClick={() => router.push(`/properties/${prop.propertyId}`)}
                      className="relative aspect-[16/10] bg-slate-100 cursor-pointer overflow-hidden"
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={prop.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                          <Building2 className="h-8 w-8" />
                          <span className="mt-1 text-xs">No image</span>
                        </div>
                      )}
                      <div className="absolute left-3 top-3">
                        <StatusBadge status={prop.status} />
                      </div>
                      <div className="absolute right-3 top-3 rounded-lg bg-[#101722]/85 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
                        {prop.priceDisplay || formatCurrency(prop.price, prop.currency)}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3478C8]">
                        {prop.categoryName || PROPERTY_TYPE_LABELS[propType]}
                      </p>
                      <button
                        type="button"
                        onClick={() => router.push(`/properties/${prop.propertyId}`)}
                        className="mt-1 text-left truncate text-sm font-semibold text-[#101722] hover:text-[#3478C8] cursor-pointer"
                      >
                        {prop.title}
                      </button>
                      <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {prop.location.address}, {prop.location.city}
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                          {prop.specifications.areaSqFt.toLocaleString('en-IN')}{' '}
                          {prop.typeDetails?.areaUnit || 'sq.ft'}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            icon={<Eye className="h-3.5 w-3.5" />}
                            onClick={() => router.push(`/properties/${prop.propertyId}`)}
                          >
                            View
                          </Button>
                          {canWrite && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingProperty(prop);
                                setFormOpen(true);
                              }}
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
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((prop) => (
                    <tr
                      key={prop.propertyId}
                      onClick={() => router.push(`/properties/${prop.propertyId}`)}
                      className="hover:bg-slate-50/70 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-semibold text-[#101722]">{prop.title}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {prop.categoryName || PROPERTY_TYPE_LABELS[prop.propertyType || 'villa']}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {prop.location.address}, {prop.location.city}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#101722] tabular-nums">
                        {prop.priceDisplay || formatCurrency(prop.price, prop.currency)}
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {prop.specifications.areaSqFt.toLocaleString('en-IN')}{' '}
                        {prop.typeDetails?.areaUnit || 'sq.ft'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={prop.status} />
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => router.push(`/properties/${prop.propertyId}`)}
                          >
                            View
                          </Button>
                          {canWrite && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingProperty(prop);
                                setFormOpen(true);
                              }}
                            >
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

        <PropertyFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          editingProperty={editingProperty}
          categories={categories}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleting}
          title="Delete Property"
          description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
          confirmLabel="Delete Property"
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
