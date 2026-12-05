'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  AlertTriangle,
  Phone,
  Mail,
  Edit3,
  Trash2,
  Building2,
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
import { formatCurrency, formatDate, formatRelativeTime } from '@/lib/utils';
import { customersRepo } from '@/lib/repositories/customersRepo';
import { enquiriesRepo } from '@/lib/repositories/enquiriesRepo';
import { operationsRepo } from '@/lib/repositories/operationsRepo';
import type { Customer, CustomerStatus, Enquiry, SiteVisit } from '@/types/models';

const PAGE_SIZE = 10;

export default function CustomersPage() {
  const { role } = useAuth();
  const { toast } = useToast();
  const canWrite = hasPermission(role, 'customers:write');
  const canDelete = hasPermission(role, 'admin:settings');

  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [visits, setVisits] = useState<SiteVisit[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CustomerStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [duplicates, setDuplicates] = useState<Customer[]>([]);

  const [form, setForm] = useState({
    displayName: '',
    email: '',
    phone: '',
    status: 'lead' as CustomerStatus,
    budgetMin: '',
    budgetMax: '',
    preferredCities: '',
    notes: '',
  });

  const [selected, setSelected] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubs = [
      customersRepo.subscribeAll(
        (items) => {
          setCustomers(items);
          setLoading(false);
        },
        () => setLoading(false)
      ),
      enquiriesRepo.subscribeAll((items) => setEnquiries(items), () => {}),
      operationsRepo.subscribeSiteVisits((items) => setVisits(items), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Duplicate detection helper
  const checkDuplicates = async (email: string, phone: string) => {
    if (!email && !phone) {
      setDuplicates([]);
      return;
    }
    const found = await customersRepo.findDuplicates(email, phone);
    setDuplicates(found.filter((f) => f.customerId !== editing?.customerId));
  };

  const openCreate = () => {
    setEditing(null);
    setDuplicates([]);
    setForm({
      displayName: '',
      email: '',
      phone: '',
      status: 'lead',
      budgetMin: '',
      budgetMax: '',
      preferredCities: '',
      notes: '',
    });
    setFormOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setDuplicates([]);
    setForm({
      displayName: c.displayName,
      email: c.email,
      phone: c.phone,
      status: c.status,
      budgetMin: c.preferences?.budgetMin ? String(c.preferences.budgetMin) : '',
      budgetMax: c.preferences?.budgetMax ? String(c.preferences.budgetMax) : '',
      preferredCities: (c.preferences?.preferredCities || []).join(', '),
      notes: c.notes || '',
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        status: form.status,
        preferences: {
          budgetMin: form.budgetMin ? Number(form.budgetMin) : undefined,
          budgetMax: form.budgetMax ? Number(form.budgetMax) : undefined,
          preferredCities: form.preferredCities
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        notes: form.notes.trim(),
      };

      if (editing) {
        await customersRepo.update(editing.customerId, payload);
        toast({ title: 'Customer updated', variant: 'success' });
      } else {
        await customersRepo.create(payload);
        toast({ title: 'Customer added', variant: 'success' });
      }
      setFormOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save customer',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customersRepo.remove(deleteTarget.customerId);
      toast({ title: 'Customer removed', variant: 'success' });
      setDeleteTarget(null);
      if (selected?.customerId === deleteTarget.customerId) setSelected(null);
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Permission denied',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const selectedEnquiries = useMemo(() => {
    if (!selected) return [];
    return enquiries.filter(
      (e) =>
        e.customerId === selected.customerId ||
        e.customerDetails.email.toLowerCase() === selected.email.toLowerCase() ||
        e.customerDetails.phone === selected.phone
    );
  }, [selected, enquiries]);

  const selectedVisits = useMemo(() => {
    if (!selected) return [];
    return visits.filter((v) => v.customerId === selected.customerId);
  }, [selected, visits]);

  return (
    <ProtectedRoute division="customers">
      <PortalShell
        title="Customers"
        subtitle="Manage buyer & investor profiles, preferences, duplicate checks, and enquiry history"
      >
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
                  placeholder="Search name, email, phone..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs focus:border-[#3478C8] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as CustomerStatus | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="lead">Lead</option>
                <option value="active">Active</option>
                <option value="dormant">Dormant</option>
                <option value="blacklisted">Blacklisted</option>
              </select>
            </div>

            {canWrite && (
              <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Add Customer
              </Button>
            )}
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
            icon={<Users className="h-6 w-6" />}
            title="No customers found"
            description="Add a customer profile to track preferences, enquiries, and site visits."
            action={
              canWrite ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                  Add Customer
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Budget Range</th>
                    <th className="px-4 py-3">Preferred Locations</th>
                    <th className="px-4 py-3">Last Interaction</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((c) => (
                    <tr key={c.customerId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-[#101722]">
                        <div>{c.displayName}</div>
                        <p className="mt-0.5 text-[11px] font-normal text-slate-500">
                          {c.linkedEnquiryIds?.length || 0} linked enquiry(ies)
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{c.email}</p>
                        <p className="text-[11px] text-slate-400">{c.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 tabular-nums">
                        {c.preferences?.budgetMin || c.preferences?.budgetMax
                          ? `${c.preferences?.budgetMin ? formatCurrency(c.preferences.budgetMin) : '—'} – ${
                              c.preferences?.budgetMax ? formatCurrency(c.preferences.budgetMax) : '—'
                            }`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {c.preferences?.preferredCities?.length
                          ? c.preferences.preferredCities.join(', ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatRelativeTime(c.updatedAt || c.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="outline" onClick={() => setSelected(c)}>
                            Profile
                          </Button>
                          {canWrite && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEdit(c)}
                              icon={<Edit3 className="h-3.5 w-3.5" />}
                            />
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDeleteTarget(c)}
                              icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                            />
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

        {/* Add / Edit Modal */}
        <Modal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Customer' : 'Add Customer'}
          size="lg"
          footer={
            <>
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="customer-form" loading={saving}>
                {editing ? 'Save Changes' : 'Create Customer'}
              </Button>
            </>
          }
        >
          <form id="customer-form" onSubmit={handleSave} className="space-y-4">
            {duplicates.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-semibold">Potential duplicate customer detected</p>
                  <p className="mt-0.5">
                    Matches existing record:{' '}
                    {duplicates.map((d) => `${d.displayName} (${d.email})`).join(', ')}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as CustomerStatus })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="lead">Lead</option>
                  <option value="active">Active</option>
                  <option value="dormant">Dormant</option>
                  <option value="blacklisted">Blacklisted</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  onBlur={() => checkDuplicates(form.email, form.phone)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  onBlur={() => checkDuplicates(form.email, form.phone)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Min Budget (INR)
                </label>
                <input
                  type="number"
                  value={form.budgetMin}
                  onChange={(e) => setForm({ ...form, budgetMin: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Max Budget (INR)
                </label>
                <input
                  type="number"
                  value={form.budgetMax}
                  onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Preferred Cities (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.preferredCities}
                  onChange={(e) => setForm({ ...form, preferredCities: e.target.value })}
                  placeholder="Chennai, Bengaluru, Coimbatore"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
            </div>
          </form>
        </Modal>

        {/* Customer Profile Drawer */}
        <Drawer
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={selected?.displayName || 'Customer Profile'}
          subtitle={selected?.email}
          width="lg"
        >
          {selected && (
            <div className="space-y-6">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                <div className="space-y-1 text-xs">
                  <p className="inline-flex items-center gap-1.5 text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-[#3478C8]" /> {selected.email}
                  </p>
                  <p className="block inline-flex items-center gap-1.5 text-slate-700 ml-4">
                    <Phone className="h-3.5 w-3.5 text-[#101722]" /> {selected.phone}
                  </p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Enquiry History ({selectedEnquiries.length})
                </h4>
                {selectedEnquiries.length === 0 ? (
                  <p className="text-xs text-slate-500">No linked enquiries found.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedEnquiries.map((e) => (
                      <div
                        key={e.enquiryId}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-[#3478C8]" />
                            {e.propertyTitle || e.propertyId}
                          </p>
                          <p className="mt-0.5 text-slate-500">{formatDate(e.createdAt)}</p>
                        </div>
                        <StatusBadge status={e.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Site Visits ({selectedVisits.length})
                </h4>
                {selectedVisits.length === 0 ? (
                  <p className="text-xs text-slate-500">No site visits recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedVisits.map((v) => (
                      <div
                        key={v.visitId}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {v.propertyTitle || v.propertyId}
                          </p>
                          <p className="mt-0.5 text-slate-500">{formatDate(v.scheduledAt)}</p>
                        </div>
                        <StatusBadge status={v.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Drawer>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          loading={deleting}
          title="Delete Customer"
          description={`Delete customer "${deleteTarget?.displayName}"?`}
          confirmLabel="Delete"
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
