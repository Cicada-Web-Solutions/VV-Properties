'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquareMore,
  Plus,
  Search,
  Phone,
  Mail,
  MessageCircle,
  CalendarClock,
  Trash2,
  UserCheck,
  Columns3,
  List,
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
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';
import { enquiriesRepo } from '@/lib/repositories/enquiriesRepo';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import { adminRepo } from '@/lib/repositories/adminRepo';
import type {
  Enquiry,
  EnquiryPriority,
  EnquirySource,
  EnquiryStatus,
  Followup,
  FollowupMethod,
  Property,
  UserProfile,
} from '@/types/models';

const STAGES: EnquiryStatus[] = [
  'new',
  'contacted',
  'qualified',
  'site_visit',
  'negotiation',
  'converted',
  'lost',
];

const PAGE_SIZE = 10;

function hasValidPhone(phone?: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10;
}

export default function EnquiriesPage() {
  const { profile, role } = useAuth();
  const { toast } = useToast();

  const canCreate = hasPermission(role, 'enquiries:create');
  const canWrite = hasPermission(role, 'enquiries:write');
  const canDelete = hasPermission(role, 'enquiries:delete');

  const [loading, setLoading] = useState(true);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<EnquiryPriority | 'all'>('all');
  const [page, setPage] = useState(1);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    propertyId: '',
    message: '',
    priority: 'medium' as EnquiryPriority,
    source: 'website' as EnquirySource,
    status: 'new' as EnquiryStatus,
    assignedAgentId: '',
    nextFollowUpDate: '',
  });

  // Detail & Followups Drawer
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [fuMethod, setFuMethod] = useState<FollowupMethod>('call');
  const [fuNotes, setFuNotes] = useState('');
  const [fuNextDate, setFuNextDate] = useState('');
  const [addingFollowup, setAddingFollowup] = useState(false);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'new' && canCreate) {
        setFormOpen(true);
      }
    }
  }, [canCreate]);

  useEffect(() => {
    const unsubs = [
      enquiriesRepo.subscribeAll(
        (items) => {
          setEnquiries(items);
          setLoading(false);
        },
        () => setLoading(false)
      ),
      propertiesRepo.subscribeAll((items) => setProperties(items), () => {}),
      adminRepo.subscribeUsers((items) => setUsers(items), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    if (!selected) {
      setFollowups([]);
      return;
    }
    const unsub = enquiriesRepo.subscribeFollowups(
      selected.enquiryId,
      (items) => setFollowups(items),
      () => {}
    );
    return () => unsub();
  }, [selected]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && e.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        e.customerDetails.name.toLowerCase().includes(q) ||
        e.customerDetails.email.toLowerCase().includes(q) ||
        e.customerDetails.phone.toLowerCase().includes(q) ||
        (e.propertyTitle || e.propertyId).toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, statusFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setEditing(null);
    setForm({
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      propertyId: properties[0]?.propertyId || '',
      message: '',
      priority: 'medium',
      source: 'website',
      status: 'new',
      assignedAgentId: profile?.userId || '',
      nextFollowUpDate: '',
    });
    setFormOpen(true);
  };

  const openEdit = (enq: Enquiry) => {
    setEditing(enq);
    setForm({
      customerName: enq.customerDetails.name,
      customerEmail: enq.customerDetails.email,
      customerPhone: enq.customerDetails.phone,
      propertyId: enq.propertyId,
      message: enq.message,
      priority: enq.priority,
      source: enq.source,
      status: enq.status,
      assignedAgentId: enq.assignedAgentId || '',
      nextFollowUpDate: enq.nextFollowUpDate || '',
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const prop = properties.find((p) => p.propertyId === form.propertyId);
      const agent = users.find((u) => u.userId === form.assignedAgentId);
      const payload = {
        propertyId: form.propertyId || 'general',
        propertyTitle: prop?.title || '',
        customerDetails: {
          name: form.customerName.trim(),
          email: form.customerEmail.trim(),
          phone: form.customerPhone.trim(),
        },
        message: form.message.trim(),
        priority: form.priority,
        source: form.source,
        status: form.status,
        assignedAgentId: form.assignedAgentId,
        assignedAgentName: agent?.displayName || agent?.email || '',
        nextFollowUpDate: form.nextFollowUpDate,
      };

      if (editing) {
        await enquiriesRepo.update(editing.enquiryId, payload);
        toast({ title: 'Enquiry updated', variant: 'success' });
      } else {
        await enquiriesRepo.create(payload);
        toast({ title: 'Enquiry created', variant: 'success' });
      }
      setFormOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save enquiry',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (enq: Enquiry, status: EnquiryStatus) => {
    try {
      await enquiriesRepo.update(enq.enquiryId, { status });
      toast({ title: `Enquiry moved to ${status.replace('_', ' ')}`, variant: 'success' });
      if (selected?.enquiryId === enq.enquiryId) {
        setSelected({ ...enq, status });
      }
    } catch (err) {
      toast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Permission denied',
        variant: 'error',
      });
    }
  };

  const handleAddFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || fuNotes.trim().length < 3) return;
    setAddingFollowup(true);
    try {
      await enquiriesRepo.addFollowup(selected.enquiryId, {
        agentId: profile?.userId || '',
        agentName: profile?.displayName || 'Team Member',
        method: fuMethod,
        notes: fuNotes.trim(),
        nextFollowUpDate: fuNextDate || undefined,
      });
      setFuNotes('');
      setFuNextDate('');
      toast({ title: 'Follow-up logged', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Failed to log follow-up',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setAddingFollowup(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await enquiriesRepo.remove(deleteTarget.enquiryId);
      toast({ title: 'Enquiry deleted', variant: 'success' });
      setDeleteTarget(null);
      if (selected?.enquiryId === deleteTarget.enquiryId) setSelected(null);
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Super Admin role required',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ProtectedRoute division="enquiries">
      <PortalShell
        title="Enquiries"
        subtitle="Track leads, assign sales executives, schedule follow-ups, and manage conversions"
      >
        {/* Toolbar */}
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
                  placeholder="Search lead, phone, property..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs focus:border-[#3478C8] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as EnquiryStatus | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Stages</option>
                {STAGES.map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value as EnquiryPriority | 'all');
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-[#F5F7FA] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 cursor-pointer',
                    viewMode === 'table' ? 'bg-white text-[#3478C8] shadow-xs' : 'text-slate-500'
                  )}
                >
                  <List className="h-3.5 w-3.5" /> List
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('pipeline')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 cursor-pointer',
                    viewMode === 'pipeline' ? 'bg-white text-[#3478C8] shadow-xs' : 'text-slate-500'
                  )}
                >
                  <Columns3 className="h-3.5 w-3.5" /> Pipeline
                </button>
              </div>

              {canCreate && (
                <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                  Create Enquiry
                </Button>
              )}
            </div>
          </div>
        </Card>

        {loading ? (
          <Card>
            <table className="w-full">
              <tbody>
                <SkeletonRow cols={6} />
                <SkeletonRow cols={6} />
                <SkeletonRow cols={6} />
              </tbody>
            </table>
          </Card>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<MessageSquareMore className="h-6 w-6" />}
            title="No enquiries found"
            description="Create a new enquiry or wait for website leads to arrive in Firestore."
            action={
              canCreate ? (
                <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                  Create Enquiry
                </Button>
              ) : undefined
            }
          />
        ) : viewMode === 'pipeline' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {STAGES.map((stage) => {
              const items = filtered.filter((e) => e.status === stage);
              return (
                <div
                  key={stage}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-semibold capitalize text-slate-800">
                      {stage.replace('_', ' ')}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {items.map((enq) => (
                      <button
                        key={enq.enquiryId}
                        type="button"
                        onClick={() => setSelected(enq)}
                        className="w-full rounded-lg border border-slate-200/80 bg-[#F5F7FA] p-2.5 text-left hover:border-[#3478C8] transition-colors cursor-pointer"
                      >
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {enq.customerDetails.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {enq.propertyTitle || enq.propertyId}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <StatusBadge status={enq.priority} />
                          <span className="text-[10px] text-slate-400">
                            {formatRelativeTime(enq.createdAt)}
                          </span>
                        </div>
                      </button>
                    ))}
                    {items.length === 0 && (
                      <p className="py-4 text-center text-[11px] text-slate-400">Empty</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Lead</th>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Priority &amp; Source</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Next Follow-up</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((enq) => (
                    <tr key={enq.enquiryId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#101722]">{enq.customerDetails.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {enq.customerDetails.phone}
                          {enq.preferredLocation ? ` · ${enq.preferredLocation}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p>{enq.propertyTitle || enq.propertyId}</p>
                        {enq.budgetDisplay && (
                          <p className="text-[11px] text-slate-500">{enq.budgetDisplay}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={enq.priority} />
                          <span className="text-[11px] capitalize text-slate-500">
                            {enq.source.replace('_', ' ')}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {enq.assignedAgentName || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={enq.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {enq.nextFollowUpDate ? formatDate(enq.nextFollowUpDate) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelected(enq)}
                          >
                            Manage
                          </Button>
                          {canWrite && (
                            <Button size="sm" variant="ghost" onClick={() => openEdit(enq)}>
                              Edit
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDeleteTarget(enq)}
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

        {/* Create / Edit Enquiry Modal */}
        <Modal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? 'Edit Enquiry' : 'Create New Enquiry'}
          size="lg"
          footer={
            <>
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="enquiry-form" loading={saving}>
                {editing ? 'Save Changes' : 'Create Enquiry'}
              </Button>
            </>
          }
        >
          <form id="enquiry-form" onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  minLength={10}
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interested Property
                </label>
                <select
                  value={form.propertyId}
                  onChange={(e) => setForm({ ...form, propertyId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="">General Enquiry</option>
                  {properties.map((p) => (
                    <option key={p.propertyId} value={p.propertyId}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as EnquiryPriority })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value as EnquirySource })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="website">Website</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="phone">Phone</option>
                  <option value="referral">Referral</option>
                  <option value="walk_in">Walk-in</option>
                  <option value="social_media">Social Media</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Executive
                </label>
                <select
                  value={form.assignedAgentId}
                  onChange={(e) => setForm({ ...form, assignedAgentId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.displayName} ({u.role.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Next Follow-up Date
                </label>
                <input
                  type="date"
                  value={form.nextFollowUpDate}
                  onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Message *</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
                />
              </div>
            </div>
          </form>
        </Modal>

        {/* Enquiry Detail & Follow-up Drawer */}
        <Drawer
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={selected?.customerDetails.name || 'Enquiry Details'}
          subtitle={selected?.propertyTitle || selected?.propertyId}
          width="lg"
        >
          {selected && (
            <div className="space-y-6">
              {/* Contact Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-slate-900">{selected.customerDetails.email}</p>
                  <p className="text-slate-600">{selected.customerDetails.phone}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {hasValidPhone(selected.customerDetails.phone) ? (
                    <>
                      <a
                        href={`tel:${selected.customerDetails.phone}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#3478C8]" /> Call
                      </a>
                      <a
                        href={`https://wa.me/${selected.customerDetails.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#101722]" /> WhatsApp
                      </a>
                    </>
                  ) : (
                    <span className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-500">
                      No Valid Phone
                    </span>
                  )}
                  {selected.customerDetails.email && (
                    <a
                      href={`mailto:${selected.customerDetails.email}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="h-3.5 w-3.5 text-slate-600" /> Email
                    </a>
                  )}
                </div>
              </div>

              {/* Pipeline Stage Selector */}
              {canWrite && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Conversion Stage
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => handleStatusChange(selected, stage)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                          selected.status === stage
                            ? stage === 'converted'
                              ? 'border-[#101722] bg-[#101722] text-white'
                              : 'border-[#3478C8] bg-[#3478C8] text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        )}
                      >
                        {stage.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Message */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Enquiry Notes
                </h4>
                <p className="mt-1.5 rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-700">
                  {selected.message}
                </p>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" />
                    {selected.assignedAgentName || 'Unassigned'}
                  </span>
                  {selected.nextFollowUpDate && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-[#3478C8]" />
                      Next: {formatDate(selected.nextFollowUpDate)}
                    </span>
                  )}
                </div>
              </div>

              {/* Log Follow-up */}
              {canWrite && (
                <form
                  onSubmit={handleAddFollowup}
                  className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 space-y-3"
                >
                  <h4 className="text-xs font-semibold text-slate-900">Log Follow-up</h4>
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={fuMethod}
                      onChange={(e) => setFuMethod(e.target.value as FollowupMethod)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-[#3478C8] focus:outline-none"
                    >
                      <option value="call">Phone Call</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="email">Email</option>
                      <option value="meet">In-Person Meet</option>
                    </select>
                    <input
                      type="date"
                      value={fuNextDate}
                      onChange={(e) => setFuNextDate(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-[#3478C8] focus:outline-none"
                    />
                  </div>
                  <textarea
                    required
                    minLength={3}
                    rows={2}
                    value={fuNotes}
                    onChange={(e) => setFuNotes(e.target.value)}
                    placeholder="Summary of conversation and next steps..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#3478C8] focus:outline-none"
                  />
                  <Button type="submit" size="sm" loading={addingFollowup}>
                    Save Follow-up
                  </Button>
                </form>
              )}

              {/* Follow-up History */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Follow-up History ({followups.length})
                </h4>
                {followups.length === 0 ? (
                  <p className="text-xs text-slate-500">No follow-ups logged yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {followups.map((f) => (
                      <div
                        key={f.followupId}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold capitalize text-slate-900">
                            {f.method} &middot; {f.agentName || f.agentId}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatRelativeTime(f.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{f.notes}</p>
                        {f.nextFollowUpDate && (
                          <p className="mt-1 text-[11px] text-[#2863A8]">
                            Scheduled next: {formatDate(f.nextFollowUpDate)}
                          </p>
                        )}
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
          title="Delete Enquiry"
          description={`Delete enquiry from "${deleteTarget?.customerDetails.name}"?`}
          confirmLabel="Delete"
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
