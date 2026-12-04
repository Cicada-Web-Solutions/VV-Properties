'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
import { formatDate, formatRelativeTime, toDate } from '@/lib/utils';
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

export default function DashboardPage() {
  const { profile, role } = useAuth();

  const [loading, setLoading] = useState(true);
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
      pendingFollowups,
      pendingTasks,
      overdueTasks,
    };
  }, [properties, enquiries, visits, tasks]);

  const enquiryTrendData = useMemo(() => {
    const days: { date: string; label: string; enquiries: number }[] = [];
    for (let i = 13; i >= 0; i--) {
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
  }, [enquiries]);

  return (
    <ProtectedRoute division="dashboard">
      <PortalShell
        title="Dashboard"
        subtitle="What needs attention today across V.V Properties"
      >
        {/* Compact Header Bar */}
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
              Welcome back, {profile?.displayName || 'Administrator'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {hasPermission(role, 'enquiries:create') && (
              <Link href="/enquiries?action=new">
                <Button variant="outline" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                  Create Enquiry
                </Button>
              </Link>
            )}
            {hasPermission(role, 'properties:write') && (
              <Link href="/properties?action=new">
                <Button variant="primary" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                  Add Property
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* 4 Summary Indicators */}
        {loading ? (
          <CardSkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total Properties"
              value={properties.length}
              subtext={`${stats.activeListings} published listings`}
              icon={<Building2 className="h-4 w-4" />}
              accent="blue"
            />
            <KpiCard
              label="Open Enquiries"
              value={stats.openEnquiries}
              subtext={`${enquiries.filter((e) => e.status === 'new').length} awaiting first contact`}
              icon={<MessageSquareMore className="h-4 w-4" />}
              accent="charcoal"
            />
            <KpiCard
              label="Upcoming Site Visits"
              value={stats.upcomingVisits.length}
              subtext={`${visits.filter((v) => v.status === 'completed').length} completed`}
              icon={<CalendarCheck2 className="h-4 w-4" />}
              accent="amber"
            />
            <KpiCard
              label="Pending Follow-ups"
              value={stats.pendingFollowups.length}
              subtext={`${stats.pendingTasks.length} open tasks · ${stats.overdueTasks.length} overdue`}
              icon={<Clock className="h-4 w-4" />}
              accent="slate"
            />
          </div>
        )}

        {/* Primary Trend Chart + Compact Enquiry Stage Overview */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Enquiry Trend"
              subtitle="14-day incoming enquiry activity"
              action={<TrendingUp className="h-4 w-4 text-[#3478C8]" />}
            />
            <div className="h-64 p-4">
              {enquiries.length === 0 ? (
                <EmptyState
                  icon={<MessageSquareMore className="h-5 w-5" />}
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

        {/* Recent Enquiries + Upcoming Site Visits & Tasks */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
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
            <div className="divide-y divide-slate-100">
              {enquiries.slice(0, 5).map((enq) => (
                <div
                  key={enq.enquiryId}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#101722]">
                      {enq.customerDetails.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {enq.propertyTitle || enq.propertyId} &middot;{' '}
                      {formatRelativeTime(enq.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={enq.status} />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Attention Today: Visits &amp; Tasks"
              subtitle={`${stats.upcomingVisits.length} upcoming visits · ${stats.pendingTasks.length} open tasks`}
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
              {stats.upcomingVisits.slice(0, 3).map((v) => (
                <div key={v.visitId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#101722]">
                      Visit: {v.propertyTitle || v.propertyId}
                    </p>
                    <p className="text-xs text-slate-500">
                      {v.customerName} &middot; {formatDate(v.scheduledAt)}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
              {stats.pendingTasks.slice(0, 3).map((task) => {
                const isOverdue =
                  task.dueDate && task.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10);
                return (
                  <div key={task.taskId} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#101722]">{task.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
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
              {stats.upcomingVisits.length === 0 && stats.pendingTasks.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-[#3478C8]" />
                  No pending visits or tasks right now.
                </div>
              )}
            </div>
          </Card>
        </div>
      </PortalShell>
    </ProtectedRoute>
  );
}
