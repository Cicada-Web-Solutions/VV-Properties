'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Building2,
  MessageSquareMore,
  CalendarCheck2,
  UserCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card, CardHeader, KpiCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn, downloadCsv, toDate } from '@/lib/utils';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import { enquiriesRepo } from '@/lib/repositories/enquiriesRepo';
import { operationsRepo } from '@/lib/repositories/operationsRepo';
import { adminRepo } from '@/lib/repositories/adminRepo';
import type { Enquiry, Property, SiteVisit, UserProfile } from '@/types/models';

const CHART_COLORS = ['#3478C8', '#101722', '#438FF5', '#64748B', '#94A3B8', '#CBD5E1'];

export default function ReportsPage() {
  const [range, setRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [properties, setProperties] = useState<Property[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    const unsubs = [
      propertiesRepo.subscribeAll((items) => setProperties(items), () => {}),
      enquiriesRepo.subscribeAll((items) => setEnquiries(items), () => {}),
      operationsRepo.subscribeSiteVisits((items) => setVisits(items), () => {}),
      adminRepo.subscribeUsers((items) => setUsers(items), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const cutoffMs = useMemo(() => {
    if (range === 'all') return 0;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    return Date.now() - days * 86400000;
  }, [range]);

  const filteredEnquiries = useMemo(
    () =>
      enquiries.filter((e) => {
        if (!cutoffMs) return true;
        const dt = toDate(e.createdAt);
        return !dt || dt.getTime() >= cutoffMs;
      }),
    [enquiries, cutoffMs]
  );

  // 1. Enquiries by stage
  const stageData = useMemo(() => {
    const stages = ['new', 'contacted', 'qualified', 'site_visit', 'negotiation', 'converted', 'lost'];
    return stages.map((s) => ({
      name: s.replace('_', ' '),
      count: filteredEnquiries.filter((e) => e.status === s).length,
    }));
  }, [filteredEnquiries]);

  // 2. Enquiries by source
  const sourceData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredEnquiries.forEach((e) => {
      counts[e.source] = (counts[e.source] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({
      name: name.replace('_', ' '),
      count,
    }));
  }, [filteredEnquiries]);

  // 3. Property category distribution
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    properties.forEach((p) => {
      const cat = p.categoryName || p.categoryId || 'Other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [properties]);

  // 4. Enquiries by location
  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredEnquiries.forEach((e) => {
      const loc = e.preferredLocation || 'Unspecified';
      counts[loc] = (counts[loc] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [filteredEnquiries]);

  // 5. Monthly enquiry trends (derived from timestamps)
  const monthlyTrendData = useMemo(() => {
    const map = new Map<string, number>();
    enquiries.forEach((e) => {
      const dt = toDate(e.createdAt);
      if (!dt) return;
      const key = dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries()).map(([month, enquiriesCount]) => ({
      month,
      enquiries: enquiriesCount,
    }));
  }, [enquiries]);

  // 6. Site visit completion
  const visitCompletionRate = useMemo(() => {
    if (visits.length === 0) return '0%';
    const completed = visits.filter((v) => v.status === 'completed').length;
    return `${((completed / visits.length) * 100).toFixed(1)}%`;
  }, [visits]);

  // 7. Team assignment distribution
  const teamRows = useMemo(() => {
    return users.map((u) => {
      const assigned = filteredEnquiries.filter((e) => e.assignedAgentId === u.userId);
      const activeAssigned = assigned.filter((e) =>
        ['new', 'contacted', 'qualified', 'site_visit', 'negotiation'].includes(e.status)
      ).length;
      const agentVisits = visits.filter((v) => v.agentId === u.userId).length;
      return {
        name: u.displayName || u.email,
        role: u.role.replace(/_/g, ' '),
        enquiries: assigned.length,
        activeAssigned,
        visits: agentVisits,
      };
    });
  }, [users, filteredEnquiries, visits]);

  const handleExportEnquiries = () => {
    downloadCsv(
      `vv-properties-enquiries-${range}.csv`,
      filteredEnquiries.map((e) => ({
        enquiryId: e.enquiryId,
        customer: e.customerDetails.name,
        email: e.customerDetails.email,
        location: e.preferredLocation || '',
        property: e.propertyTitle || e.propertyId,
        stage: e.status,
        priority: e.priority,
        source: e.source,
        assignedTo: e.assignedAgentName || 'Unassigned',
      }))
    );
  };

  const handleExportProperties = () => {
    downloadCsv(
      'vv-properties-listings.csv',
      properties.map((p) => ({
        propertyId: p.propertyId,
        title: p.title,
        category: p.categoryName || p.categoryId,
        area: p.location.address,
        city: p.location.city,
        priceDisplay: p.priceDisplay || p.price,
        status: p.status,
        views: p.viewsCount,
      }))
    );
  };

  return (
    <ProtectedRoute division="reports">
      <PortalShell
        title="Reports & Analytics"
        subtitle="Reconciled metrics derived directly from current portfolio, enquiry, and visit records"
      >
        <Card className="mb-6 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex rounded-xl border border-slate-200 bg-[#F5F7FA] p-1">
                {[
                  { id: '7d', label: 'Last 7 Days' },
                  { id: '30d', label: 'Last 30 Days' },
                  { id: '90d', label: 'Last 90 Days' },
                  { id: 'all', label: 'All Time' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRange(opt.id as typeof range)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer',
                      range === opt.id
                        ? 'bg-white text-[#2863A8] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={handleExportProperties}
                disabled={properties.length === 0}
              >
                Export Properties CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={handleExportEnquiries}
                disabled={filteredEnquiries.length === 0}
              >
                Export Enquiries CSV
              </Button>
            </div>
          </div>
        </Card>

        {/* Summary KPIs (No fabricated revenue/sales claims) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Tracked Listings"
            value={properties.length}
            subtext={`${properties.filter((p) => p.status === 'active').length} published`}
            icon={<Building2 className="h-5 w-5" />}
            accent="blue"
          />
          <KpiCard
            label="Enquiries in Range"
            value={filteredEnquiries.length}
            subtext={`${filteredEnquiries.filter((e) => e.status === 'new').length} new · ${
              filteredEnquiries.filter((e) => e.status === 'site_visit').length
            } in visit stage`}
            icon={<MessageSquareMore className="h-5 w-5" />}
            accent="charcoal"
          />
          <KpiCard
            label="Site Visit Completion"
            value={visitCompletionRate}
            subtext={`${visits.filter((v) => v.status === 'completed').length} completed of ${
              visits.length
            } visits`}
            icon={<CalendarCheck2 className="h-5 w-5" />}
            accent="amber"
          />
          <KpiCard
            label="Active Team Members"
            value={users.filter((u) => u.status === 'active').length}
            subtext="Assigned across enquiries & visits"
            icon={<UserCheck className="h-5 w-5" />}
            accent="slate"
          />
        </div>

        {/* Charts Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Enquiries by Stage" subtitle="Reconciled with Enquiries pipeline" />
            <div className="h-64 p-4">
              {filteredEnquiries.length === 0 ? (
                <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No data" description="No enquiries in selected range." className="h-full border-0 py-6" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Enquiries" fill="#3478C8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Enquiries by Location" subtitle="Coimbatore micro-market demand" />
            <div className="h-64 p-4">
              {locationData.length === 0 ? (
                <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No data" description="No location data in selected range." className="h-full border-0 py-6" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={locationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Enquiries" fill="#101722" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Enquiries by Source" subtitle="Channel attribution" />
            <div className="h-64 p-4">
              {sourceData.length === 0 ? (
                <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No data" description="No source data in selected range." className="h-full border-0 py-6" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sourceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Enquiries" fill="#2863A8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Monthly Enquiry Trends &amp; Categories" subtitle="Volume by month" />
            <div className="grid h-64 grid-cols-1 gap-2 p-4 sm:grid-cols-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="enquiries" name="Enquiries" stroke="#3478C8" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={62} paddingAngle={3}>
                    {categoryData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Team Assignment Distribution */}
        <Card className="mt-6 overflow-hidden">
          <CardHeader
            title="Team Assignment Distribution"
            subtitle="Assigned enquiries and site visits per team member"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Team Member</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Total Assigned Enquiries</th>
                  <th className="px-4 py-3">Active Pipeline</th>
                  <th className="px-4 py-3">Site Visits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teamRows.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.name}</td>
                    <td className="px-4 py-3 capitalize text-slate-600">{row.role}</td>
                    <td className="px-4 py-3 tabular-nums">{row.enquiries}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-[#2863A8]">
                      {row.activeAssigned}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.visits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </PortalShell>
    </ProtectedRoute>
  );
}
