'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  MessageSquareMore,
  CalendarCheck2,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card, CardHeader, KpiCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, CardSkeletonGrid } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { hasPermission } from '@/lib/rbac';
import { cn, formatDate, toDate } from '@/lib/utils';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import { enquiriesRepo } from '@/lib/repositories/enquiriesRepo';
import { operationsRepo } from '@/lib/repositories/operationsRepo';
import type {
  Enquiry,
  EnquiryStatus,
  Property,
  SiteVisit,
  TaskItem,
} from '@/types/models';

const PIPELINE_STAGES: { key: EnquiryStatus; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'site_visit', label: 'Site Visit' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'converted', label: 'Converted' },
  { key: 'lost', label: 'Closed' },
];

function getContextualGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const router = useRouter();
  const { profile, role } = useAuth();

  const [loading, setLoading] = useState(true);
  const [trendDays, setTrendDays] = useState<7 | 14 | 30>(14);
  const [properties, setProperties] = useState<Property[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  useEffect(() => {
    let settled = false;
    const markSettled = () => {
      if (!settled) {
        settled = true;
        setLoading(false);
      }
    };

    const unsubs = [
      propertiesRepo.subscribeAll((items) => {
        setProperties(items);
        markSettled();
      }, markSettled),
      enquiriesRepo.subscribeAll((items) => {
        setEnquiries(items);
        markSettled();
      }, markSettled),
      operationsRepo.subscribeSiteVisits((items) => setVisits(items), () => {}),
      operationsRepo.subscribeTasks((items) => setTasks(items), () => {}),
    ];

    const fallbackTimer = setTimeout(markSettled, 600);
    return () => {
      clearTimeout(fallbackTimer);
      unsubs.forEach((u) => u());
    };
  }, []);

  const stats = useMemo(() => {
    const activeListings = properties.filter((p) => p.status === 'active').length;
    const openEnquiries = enquiries.filter((e) =>
      ['new', 'contacted', 'qualified', 'site_visit', 'negotiation'].includes(e.status)
    ).length;

    const todayStr = new Date().toISOString().slice(0, 10);
    const upcomingVisits = visits.filter(
      (v) => v.status === 'scheduled' && v.scheduledAt?.slice(0, 10) >= todayStr
    );
    const todaysFollowups = enquiries.filter(
      (e) =>
        e.nextFollowUpDate &&
        e.nextFollowUpDate.slice(0, 10) === todayStr &&
        ['new', 'contacted', 'qualified', 'site_visit', 'negotiation'].includes(e.status)
    );
    const pendingFollowups = enquiries.filter(
      (e) =>
        e.nextFollowUpDate &&
        ['new', 'contacted', 'qualified', 'site_visit', 'negotiation'].includes(e.status)
    );

    const pendingTasks = tasks.filter((t) => t.status !== 'completed');
    const overdueTasks = pendingTasks.filter(
      (t) => t.dueDate && t.dueDate.slice(0, 10) < todayStr
    );

    return {
      activeListings,
      openEnquiries,
      upcomingVisits,
      todaysFollowups,
      pendingFollowups,
      pendingTasks,
      overdueTasks,
    };
  }, [properties, enquiries, visits, tasks]);

  const enquiryTrendData = useMemo(() => {
    const days: { date: string; label: string; enquiries: number }[] = [];
    for (let i = trendDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      days.push({ date: iso, label, enquiries: 0 });
    }
    enquiries.forEach((enq) => {
      const dt = toDate(enq.createdAt);
      if (!dt) return;
      const iso = dt.toISOString().slice(0, 10);
      const bucket = days.find((d) => d.date === iso);
      if (bucket) bucket.enquiries += 1;
    });
    return days;
  }, [enquiries, trendDays]);

  return (
    <ProtectedRoute division="dashboard">
      <PortalShell
        title="Dashboard"
        subtitle="Daily business overview for V.V Properties"
      >
        {/* A. Compact Page Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/90 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-[#101722]">
              {getContextualGreeting()}, {profile?.displayName || 'Administrator'}
            </h2>
          </div>
          {hasPermission(role, 'properties:write') && (
            <Link href="/properties?action=new">
              <Button variant="primary" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                Add Property
              </Button>
            </Link>
          )}
        </div>

        {/* B. Four Clickable Business Indicators */}
        {loading ? (
          <CardSkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => router.push('/properties')}
              className="text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478C8] rounded-xl"
            >
              <KpiCard
                label="Total Active Properties"
                value={stats.activeListings}
                icon={<Building2 className="h-4 w-4" />}
                accent="blue"
              />
            </button>
            <button
              type="button"
              onClick={() => router.push('/enquiries')}
              className="text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478C8] rounded-xl"
            >
              <KpiCard
                label="Open Enquiries"
                value={stats.openEnquiries}
                icon={<MessageSquareMore className="h-4 w-4" />}
                accent="charcoal"
              />
            </button>
            <button
              type="button"
              onClick={() => router.push('/operations')}
              className="text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478C8] rounded-xl"
            >
              <KpiCard
                label="Upcoming Site Visits"
                value={stats.upcomingVisits.length}
                icon={<CalendarCheck2 className="h-4 w-4" />}
                accent="amber"
              />
            </button>
            <button
              type="button"
              onClick={() => router.push('/enquiries')}
              className="text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3478C8] rounded-xl"
            >
              <KpiCard
                label="Pending Follow-ups"
                value={stats.pendingFollowups.length}
                icon={<Clock className="h-4 w-4" />}
                accent="slate"
              />
            </button>
          </div>
        )}

        {/* C. Main Business Overview (2-Column) */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Enquiry Trend"
              subtitle={`Last ${trendDays} days`}
              action={
                <div className="inline-flex rounded-lg border border-slate-200 bg-[#F5F7FA] p-0.5">
                  {([7, 14, 30] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTrendDays(d)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors',
                        trendDays === d
                          ? 'bg-white text-[#2863A8] shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      )}
                    >
                      {d}D
                    </button>
                  ))}
                </div>
              }
            />
            <div className="h-64 p-4">
              {enquiries.length === 0 ? (
                <EmptyState
                  icon={<TrendingUp className="h-5 w-5" />}
                  title="No enquiry trend data"
                  description="Trend renders automatically from enquiry records."
                  className="h-full border-0 py-6"
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={enquiryTrendData}>
                    <defs>
                      <linearGradient id="vvBlueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3478C8" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#3478C8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="enquiries"
                      name="Enquiries"
                      stroke="#3478C8"
                      strokeWidth={2}
                      fill="url(#vvBlueFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Enquiry Pipeline"
              subtitle="Stage distribution"
              action={
                <Link
                  href="/enquiries"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3478C8] hover:underline"
                >
                  Open <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <div className="p-4 space-y-2.5">
              {PIPELINE_STAGES.map((stage) => {
                const count = enquiries.filter((e) => e.status === stage.key).length;
                const pct = enquiries.length > 0 ? Math.round((count / enquiries.length) * 100) : 0;
                return (
                  <div key={stage.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{stage.label}</span>
                      <span className="font-semibold text-[#101722] tabular-nums">{count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={
                          stage.key === 'converted'
                            ? 'h-full rounded-full bg-[#101722]'
                            : stage.key === 'lost'
                            ? 'h-full rounded-full bg-slate-400'
                            : 'h-full rounded-full bg-[#3478C8]'
                        }
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* D. Daily Operations + E. Recent Enquiries */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Daily Operations */}
          <Card>
            <CardHeader
              title="Daily Operations"
              subtitle={`${stats.upcomingVisits.length} visits · ${stats.todaysFollowups.length} today's follow-ups`}
              action={
                <Link
                  href="/operations"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3478C8] hover:underline"
                >
                  Operations <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <div className="divide-y divide-slate-100">
              {stats.upcomingVisits.slice(0, 2).map((v) => (
                <div key={v.visitId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#101722]">
                      Visit: {v.propertyTitle || v.propertyId}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {v.customerName} &middot; {formatDate(v.scheduledAt)}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
              {stats.todaysFollowups.slice(0, 2).map((f) => (
                <div key={f.enquiryId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#101722]">
                      Follow-up: {f.customerDetails.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {f.propertyTitle || f.propertyId}
                    </p>
                  </div>
                  <StatusBadge status={f.priority} />
                </div>
              ))}
              {stats.pendingTasks.slice(0, 3).map((task) => {
                const isOverdue =
                  task.dueDate && task.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10);
                return (
                  <div key={task.taskId} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#101722]">{task.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                            <AlertTriangle className="h-3 w-3" /> Overdue ({formatDate(task.dueDate)})
                          </span>
                        ) : (
                          <span>Due {formatDate(task.dueDate)}</span>
                        )}
                      </p>
                    </div>
                    <StatusBadge status={task.priority} />
                  </div>
                );
              })}
              {stats.upcomingVisits.length === 0 &&
                stats.todaysFollowups.length === 0 &&
                stats.pendingTasks.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500">
                    <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-[#3478C8]" />
                    All daily operations are up to date.
                  </div>
                )}
            </div>
          </Card>

          {/* Compact Recent Enquiries Table */}
          <Card className="lg:col-span-2 overflow-hidden">
            <CardHeader
              title="Recent Enquiries"
              subtitle="Latest buyer & investor leads"
              action={
                <Link
                  href="/enquiries"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3478C8] hover:underline"
                >
                  View All <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Interested Property</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Assigned Executive</th>
                    <th className="px-4 py-2.5">Next Follow-up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enquiries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No enquiries recorded yet.
                      </td>
                    </tr>
                  ) : (
                    enquiries.slice(0, 6).map((enq) => (
                      <tr
                        key={enq.enquiryId}
                        onClick={() => router.push('/enquiries')}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-2.5 font-medium text-[#101722]">
                          {enq.customerDetails.name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 max-w-[180px] truncate">
                          {enq.propertyTitle || enq.propertyId}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={enq.status} />
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {enq.assignedAgentName || 'Unassigned'}
                        </td>
                        <td className="px-4 py-2.5 text-slate-500 tabular-nums">
                          {enq.nextFollowUpDate ? formatDate(enq.nextFollowUpDate) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </PortalShell>
    </ProtectedRoute>
  );
}
