'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  Calendar as CalendarIcon,
  BellRing,
  Plus,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { hasPermission } from '@/lib/rbac';
import { cn, formatDate, formatDateTime, formatRelativeTime } from '@/lib/utils';
import { operationsRepo } from '@/lib/repositories/operationsRepo';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import { customersRepo } from '@/lib/repositories/customersRepo';
import { adminRepo } from '@/lib/repositories/adminRepo';
import type {
  Customer,
  NotificationItem,
  NotificationType,
  Property,
  SiteVisit,
  SiteVisitStatus,
  TaskItem,
  TaskPriority,
  UserProfile,
} from '@/types/models';

type OpsTab = 'visits' | 'tasks' | 'calendar' | 'notifications';
type CalendarView = 'month' | 'week' | 'day';

export default function OperationsPage() {
  const { profile, role } = useAuth();
  const { toast } = useToast();
  const canWrite = hasPermission(role, 'operations:write');

  const [tab, setTab] = useState<OpsTab>('visits');
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  // Filters
  const [dateFilter, setDateFilter] = useState('');
  const [memberFilter, setMemberFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Calendar state
  const [calView, setCalView] = useState<CalendarView>('month');
  const [calAnchor, setCalAnchor] = useState(() => new Date());

  // Site Visit Modal
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [visitForm, setVisitForm] = useState({
    propertyId: '',
    customerId: '',
    agentId: '',
    scheduledAt: '',
    feedback: '',
  });

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'medium' as TaskPriority,
    dueDate: '',
  });

  // Notification Modal
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [notifForm, setNotifForm] = useState({
    recipientId: 'all',
    title: '',
    body: '',
    type: 'info' as NotificationType,
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'visit' && canWrite) {
        setTab('visits');
        setVisitModalOpen(true);
      }
    }
  }, [canWrite]);

  useEffect(() => {
    const unsubs = [
      operationsRepo.subscribeSiteVisits((items) => setVisits(items), () => {}),
      operationsRepo.subscribeTasks((items) => setTasks(items), () => {}),
      operationsRepo.subscribeNotifications((items) => setNotifications(items), () => {}),
      propertiesRepo.subscribeAll((items) => setProperties(items), () => {}),
      customersRepo.subscribeAll((items) => setCustomers(items), () => {}),
      adminRepo.subscribeUsers((items) => setUsers(items), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const prop = properties.find((p) => p.propertyId === visitForm.propertyId);
      const cust = customers.find((c) => c.customerId === visitForm.customerId);
      const agent = users.find((u) => u.userId === visitForm.agentId);
      await operationsRepo.createSiteVisit({
        propertyId: visitForm.propertyId,
        propertyTitle: prop?.title || '',
        customerId: visitForm.customerId,
        customerName: cust?.displayName || '',
        agentId: visitForm.agentId || profile?.userId || '',
        agentName: agent?.displayName || profile?.displayName || '',
        scheduledAt: visitForm.scheduledAt,
        status: 'scheduled',
        feedback: visitForm.feedback.trim(),
      });
      toast({ title: 'Site visit scheduled', variant: 'success' });
      setVisitModalOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to schedule visit',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const assignee = users.find((u) => u.userId === taskForm.assignedTo);
      await operationsRepo.createTask({
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        assignedTo: taskForm.assignedTo || profile?.userId || '',
        assignedToName: assignee?.displayName || profile?.displayName || '',
        priority: taskForm.priority,
        status: 'todo',
        dueDate: taskForm.dueDate,
      });
      toast({ title: 'Task created', variant: 'success' });
      setTaskModalOpen(false);
      setTaskForm({ title: '', description: '', assignedTo: '', priority: 'medium', dueDate: '' });
    } catch (err) {
      toast({
        title: 'Failed to create task',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleCreateNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await operationsRepo.createNotification({
        recipientId: notifForm.recipientId,
        title: notifForm.title.trim(),
        body: notifForm.body.trim(),
        type: notifForm.type,
        read: false,
      });
      toast({ title: 'Notification sent', variant: 'success' });
      setNotifModalOpen(false);
      setNotifForm({ recipientId: 'all', title: '', body: '', type: 'info' });
    } catch (err) {
      toast({
        title: 'Failed to send notification',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (dateFilter && v.scheduledAt?.slice(0, 10) !== dateFilter) return false;
      if (memberFilter !== 'all' && v.agentId !== memberFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      return true;
    });
  }, [visits, dateFilter, memberFilter, statusFilter]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (dateFilter && t.dueDate?.slice(0, 10) !== dateFilter) return false;
      if (memberFilter !== 'all' && t.assignedTo !== memberFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tasks, dateFilter, memberFilter, statusFilter]);

  // Calendar Helpers
  const calendarDays = useMemo(() => {
    const year = calAnchor.getFullYear();
    const month = calAnchor.getMonth();

    if (calView === 'day') {
      return [new Date(year, month, calAnchor.getDate())];
    }

    if (calView === 'week') {
      const start = new Date(calAnchor);
      start.setDate(calAnchor.getDate() - calAnchor.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
    }

    // Month view (42 cells)
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const startDate = new Date(year, month, 1 - startOffset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      return d;
    });
  }, [calAnchor, calView]);

  const shiftCalendar = (dir: -1 | 1) => {
    const next = new Date(calAnchor);
    if (calView === 'month') next.setMonth(next.getMonth() + dir);
    else if (calView === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCalAnchor(next);
  };

  return (
    <ProtectedRoute division="operations">
      <PortalShell
        title="Operations"
        subtitle="Schedule site visits, manage team tasks, and view daily/weekly/monthly calendars"
      >
        {/* Top Tabs */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
            {[
              { id: 'visits' as OpsTab, label: 'Site Visits', icon: CalendarClock },
              { id: 'tasks' as OpsTab, label: 'Tasks', icon: CheckSquare },
              { id: 'calendar' as OpsTab, label: 'Calendar', icon: CalendarIcon },
              { id: 'notifications' as OpsTab, label: 'Reminders & Alerts', icon: BellRing },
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

          {canWrite && tab === 'visits' && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setVisitModalOpen(true)}>
              Schedule Visit
            </Button>
          )}
          {canWrite && tab === 'tasks' && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setTaskModalOpen(true)}>
              Create Task
            </Button>
          )}
          {hasPermission(role, 'admin:settings') && tab === 'notifications' && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setNotifModalOpen(true)}>
              Send Alert
            </Button>
          )}
        </div>

        {/* Filters Bar for Visits & Tasks */}
        {(tab === 'visits' || tab === 'tasks') && (
          <Card className="mb-5 p-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              />
              <select
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                aria-label="Filter by team member"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Team Members</option>
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.displayName}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#3478C8] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {tab === 'visits' ? (
                  <>
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="no-show">No-Show</option>
                  </>
                ) : (
                  <>
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </>
                )}
              </select>
              {(dateFilter || memberFilter !== 'all' || statusFilter !== 'all') && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDateFilter('');
                    setMemberFilter('all');
                    setStatusFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* Site Visits Tab */}
        {tab === 'visits' && (
          filteredVisits.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-6 w-6" />}
              title="No site visits scheduled"
              description="Schedule property tours for buyers and assign executives."
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Executive</th>
                      <th className="px-4 py-3">Scheduled Time</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredVisits.map((v) => (
                      <tr key={v.visitId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-[#101722]">
                          <div>{v.propertyTitle || v.propertyId}</div>
                          {v.relatedEnquiryId && (
                            <p className="text-[11px] font-normal text-slate-500">
                              Enquiry: {v.relatedEnquiryId}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {v.customerName || v.customerId}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{v.agentName || v.agentId}</td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums">
                          {formatDateTime(v.scheduledAt)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={v.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {canWrite && (
                            <select
                              value={v.status}
                              onChange={(e) =>
                                operationsRepo.updateSiteVisit(v.visitId, {
                                  status: e.target.value as SiteVisitStatus,
                                })
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:border-[#3478C8] focus:outline-none"
                            >
                              <option value="scheduled">Scheduled</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                              <option value="no-show">No-Show</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        )}

        {/* Tasks Tab — Clean Scannable List */}
        {tab === 'tasks' && (
          filteredTasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-6 w-6" />}
              title="No matching tasks"
              description="Create follow-up tasks or adjust your active filters."
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="divide-y divide-slate-100">
                {filteredTasks.map((t) => {
                  const isDone = t.status === 'completed';
                  return (
                    <div
                      key={t.taskId}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {canWrite && (
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() =>
                              operationsRepo.updateTask(t.taskId, {
                                status: isDone ? 'todo' : 'completed',
                              })
                            }
                            aria-label={`Mark ${t.title} completed`}
                            className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#3478C8] cursor-pointer"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'text-sm font-medium',
                              isDone ? 'line-through text-slate-400' : 'text-[#101722]'
                            )}
                          >
                            {t.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {t.assignedToName || t.assignedTo}
                            {t.dueDate ? ` · Due ${formatDate(t.dueDate)}` : ''}
                            {t.description ? ` · ${t.description}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={t.priority} />
                        <StatusBadge status={t.status} />
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() => operationsRepo.deleteTask(t.taskId)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            aria-label="Delete task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )
        )}

        {/* Calendar Tab */}
        {tab === 'calendar' && (
          <Card>
            <CardHeader
              title={calAnchor.toLocaleDateString('en-IN', {
                month: 'long',
                year: 'numeric',
              })}
              subtitle="Site visits & task deadlines"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-[#F5F7FA] p-0.5">
                    {(['day', 'week', 'month'] as CalendarView[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setCalView(v)}
                        className={cn(
                          'rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer',
                          calView === v ? 'bg-white text-[#2863A8] shadow-xs' : 'text-slate-600'
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Previous period"
                    onClick={() => shiftCalendar(-1)}
                    icon={<ChevronLeft className="h-3.5 w-3.5" />}
                  />
                  <Button size="sm" variant="outline" onClick={() => setCalAnchor(new Date())}>
                    Today
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Next period"
                    onClick={() => shiftCalendar(1)}
                    icon={<ChevronRight className="h-3.5 w-3.5" />}
                  />
                </div>
              }
            />

            <div className="p-4">
              <div
                className={cn(
                  'grid gap-2',
                  calView === 'day' ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
                )}
              >
                {calendarDays.map((day) => {
                  const iso = day.toISOString().slice(0, 10);
                  const dayVisits = visits.filter((v) => v.scheduledAt?.slice(0, 10) === iso);
                  const dayTasks = tasks.filter((t) => t.dueDate?.slice(0, 10) === iso);
                  const isToday = iso === new Date().toISOString().slice(0, 10);
                  return (
                    <div
                      key={iso}
                      className={cn(
                        'min-h-[110px] rounded-xl border p-2.5',
                        isToday ? 'border-[#3478C8] bg-[#EEF4FC]/30' : 'border-slate-200 bg-white'
                      )}
                    >
                      <p
                        className={cn(
                          'text-xs font-semibold tabular-nums',
                          isToday ? 'text-[#2863A8]' : 'text-slate-700'
                        )}
                      >
                        {day.toLocaleDateString('en-IN', {
                          weekday: calView === 'month' ? undefined : 'short',
                          day: '2-digit',
                          month: calView === 'month' ? undefined : 'short',
                        })}
                      </p>
                      <div className="mt-1.5 space-y-1">
                        {dayVisits.map((v) => (
                          <div
                            key={v.visitId}
                            className="truncate rounded bg-[#EEF4FC] px-1.5 py-0.5 text-[10px] font-medium text-[#2863A8]"
                          >
                            Visit: {v.propertyTitle || v.propertyId}
                          </div>
                        ))}
                        {dayTasks.map((t) => (
                          <div
                            key={t.taskId}
                            className="truncate rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-[#101722]"
                          >
                            Task: {t.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        )}

        {/* Notifications Tab */}
        {tab === 'notifications' && (
          <Card>
            <CardHeader
              title="Reminders & Team Notifications"
              subtitle="Live alerts synced with Firestore"
            />
            <div className="divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No notifications recorded.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.notificationId}
                    className="flex items-start justify-between gap-4 px-5 py-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                        <StatusBadge status={n.type === 'alert' ? 'high' : 'new'} label={n.type} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatRelativeTime(n.createdAt)}
                      </p>
                    </div>
                    {!n.read && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => operationsRepo.markNotificationRead(n.notificationId)}
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
        )}

        {/* Schedule Site Visit Modal */}
        <Modal
          open={visitModalOpen}
          onClose={() => setVisitModalOpen(false)}
          title="Schedule Site Visit"
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setVisitModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="visit-form">
                Schedule Visit
              </Button>
            </>
          }
        >
          <form id="visit-form" onSubmit={handleCreateVisit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Property *</label>
              <select
                required
                value={visitForm.propertyId}
                onChange={(e) => setVisitForm({ ...visitForm, propertyId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select property...</option>
                {properties.map((p) => (
                  <option key={p.propertyId} value={p.propertyId}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Customer *</label>
              <select
                required
                value={visitForm.customerId}
                onChange={(e) => setVisitForm({ ...visitForm, customerId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.displayName} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Executive
              </label>
              <select
                value={visitForm.agentId}
                onChange={(e) => setVisitForm({ ...visitForm, agentId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Current User</option>
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={visitForm.scheduledAt}
                onChange={(e) => setVisitForm({ ...visitForm, scheduledAt: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </form>
        </Modal>

        {/* Create Task Modal */}
        <Modal
          open={taskModalOpen}
          onClose={() => setTaskModalOpen(false)}
          title="Create Operational Task"
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setTaskModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="task-form">
                Create Task
              </Button>
            </>
          }
        >
          <form id="task-form" onSubmit={handleCreateTask} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Task Title *</label>
              <input
                type="text"
                required
                minLength={3}
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assign To</label>
              <select
                value={taskForm.assignedTo}
                onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Current User</option>
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </form>
        </Modal>

        {/* Send Notification Modal */}
        <Modal
          open={notifModalOpen}
          onClose={() => setNotifModalOpen(false)}
          title="Send Team Notification"
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setNotifModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="notif-form">
                Send Alert
              </Button>
            </>
          }
        >
          <form id="notif-form" onSubmit={handleCreateNotif} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={notifForm.type}
                onChange={(e) =>
                  setNotifForm({ ...notifForm, type: e.target.value as NotificationType })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="info">Info</option>
                <option value="alert">Alert</option>
                <option value="visit">Site Visit</option>
                <option value="enquiry">Enquiry</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
              <input
                type="text"
                required
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message *</label>
              <textarea
                required
                rows={3}
                value={notifForm.body}
                onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </form>
        </Modal>
      </PortalShell>
    </ProtectedRoute>
  );
}
