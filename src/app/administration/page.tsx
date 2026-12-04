'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  ShieldCheck,
  Activity,
  Settings,
  HeartPulse,
  DatabaseBackup,
  Download,
  RefreshCw,
  Copy,
  UserPlus,
  KeyRound,
  Eye,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { demoStore } from '@/lib/demo/demoStore';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { hasPermission, ROLE_BADGE_STYLES, ROLE_LABELS } from '@/lib/rbac';
import { cn, downloadCsv, formatDate, formatDateTime } from '@/lib/utils';
import { adminRepo, DEFAULT_SYSTEM_SETTINGS } from '@/lib/repositories/adminRepo';
import type { ActivityLog, SystemSettings, UserProfile, UserRole, UserStatus } from '@/types/models';

type AdminTab = 'users' | 'roles' | 'logs' | 'settings' | 'health';

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'property_manager',
  'sales_executive',
  'content_manager',
  'viewer',
];

export default function AdministrationPage() {
  const { profile, role, mode, configured, setDemoRole } = useAuth();
  const { toast } = useToast();

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Add Team Member workflow
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [addUserStep, setAddUserStep] = useState<'form' | 'review'>('form');
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    displayName: '',
    email: '',
    phone: '',
    role: 'sales_executive' as UserRole,
    status: 'active' as UserStatus,
    department: '',
  });
  const [viewUser, setViewUser] = useState<UserProfile | null>(null);
  const [statusTarget, setStatusTarget] = useState<UserProfile | null>(null);
  const [resetPwdTarget, setResetPwdTarget] = useState<UserProfile | null>(null);

  const canManageRoles = hasPermission(role, 'admin:roles');
  const canEditSettings = hasPermission(role, 'admin:settings');

  const [tab, setTab] = useState<AdminTab>('users');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [logSearch, setLogSearch] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  const [health, setHealth] = useState<{
    firestoreConnected: boolean;
    apiReachable: boolean;
    apiStatus?: string;
    latencyMs: number;
    checkedAt: string;
  } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  useEffect(() => {
    const unsubs = [
      adminRepo.subscribeUsers((items) => setUsers(items), () => {}),
      adminRepo.subscribeActivityLogs((items) => setLogs(items), () => {}, 100),
    ];
    adminRepo.getSystemSettings().then(setSettings).catch(() => {});
    return () => unsubs.forEach((u) => u());
  }, []);

  const runHealthCheck = async () => {
    setCheckingHealth(true);
    try {
      const res = await adminRepo.checkSystemHealth();
      setHealth(res);
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    if (tab === 'health' && !health) {
      runHealthCheck();
    }
  }, [tab, health]);

  const handleRoleChange = async (targetUid: string, newRole: UserRole) => {
    try {
      const res = await adminRepo.updateUserRole(targetUid, newRole);
      toast({
        title: `Role updated to ${ROLE_LABELS[newRole]}`,
        description: res.viaApi
          ? 'Firebase Auth custom claims & Firestore synced.'
          : 'Firestore profile updated (deploy Cloud Functions to sync Auth claims).',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Role update failed',
        description: err instanceof Error ? err.message : 'Super Admin permission required',
        variant: 'error',
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminRepo.saveSystemSettings(settings, profile?.userId);
      toast({ title: 'System & website settings saved', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Failed to save settings',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const copyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    toast({ title: 'Copied command to clipboard', variant: 'info' });
  };

  return (
    <ProtectedRoute division="administration">
      <PortalShell
        title="Administration"
        subtitle="Manage users, RBAC roles, audit logs, security settings, system health, and Demo/Live mode"
      >
        {/* Mode & Demo Controls Banner */}
        <Card className="mb-6 p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <StatusBadge
                status={mode === 'live' ? 'healthy' : 'pending'}
                label={mode === 'live' ? 'LIVE MODE (Firebase Connected)' : 'DEMO MODE (Isolated Local Store)'}
              />
              <span className="text-xs text-slate-600">
                {mode === 'live'
                  ? 'Connected to live Firebase Auth, Firestore, and Storage.'
                  : 'Running deterministic synthetic demo data. No writes are sent to production Firestore.'}
              </span>
            </div>

            {mode === 'demo' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-600">Preview Role:</span>
                  <select
                    value={role || 'super_admin'}
                    onChange={(e) => {
                      const next = e.target.value as UserRole;
                      setDemoRole(next);
                      toast({ title: `Demo preview role switched to ${ROLE_LABELS[next]}`, variant: 'info' });
                    }}
                    aria-label="Demo preview role"
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setResetConfirmOpen(true)}
                >
                  Reset Demo Data
                </Button>
              </div>
            )}
          </div>
        </Card>

        {/* Tabs */}
        <div className="mb-6 inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: 'users' as AdminTab, label: 'User Management', icon: Users },
            { id: 'roles' as AdminTab, label: 'Roles & Permissions', icon: ShieldCheck },
            { id: 'logs' as AdminTab, label: 'Activity Logs', icon: Activity },
            { id: 'settings' as AdminTab, label: 'Security & Website Config', icon: Settings },
            { id: 'health' as AdminTab, label: 'System Health & Backup', icon: HeartPulse },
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

        {/* User Management */}
        {tab === 'users' && (
          <Card className="overflow-hidden">
            <CardHeader
              title={mode === 'demo' ? 'Demo Team Profiles (Not Firebase Auth Accounts)' : 'Enterprise Users'}
              subtitle={
                mode === 'demo'
                  ? 'Synthetic team profiles used for assignment & RBAC demonstration in Demo Mode'
                  : 'Firebase Authentication & Firestore user profiles'
              }
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users..."
                    className="h-8 rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 text-xs focus:border-[#3478C8] focus:bg-white focus:outline-none"
                  />
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="all">All Roles</option>
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                  {canEditSettings && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<UserPlus className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setAddUserStep('form');
                        setNewUserForm({
                          displayName: '',
                          email: '',
                          phone: '',
                          role: 'sales_executive',
                          status: 'active',
                          department: '',
                        });
                        setAddUserOpen(true);
                      }}
                    >
                      Add Team Member
                    </Button>
                  )}
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name &amp; Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3">Last Sign-In</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => {
                      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
                      const q = userSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        u.displayName.toLowerCase().includes(q) ||
                        u.email.toLowerCase().includes(q)
                      );
                    })
                    .map((u) => (
                      <tr key={u.userId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#101722]">{u.displayName}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {canManageRoles ? (
                            <select
                              value={u.role}
                              onChange={(e) =>
                                handleRoleChange(u.userId, e.target.value as UserRole)
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                            >
                              {ALL_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_LABELS[r]}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={cn(
                                'inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                                ROLE_BADGE_STYLES[u.role]
                              )}
                            >
                              {ROLE_LABELS[u.role]}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={u.status} />
                        </td>
                        <td className="px-4 py-3 text-slate-500 tabular-nums">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-slate-500 tabular-nums">
                          {u.lastSignInAt ? formatDate(u.lastSignInAt) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setViewUser(u)}
                              aria-label={`View ${u.displayName}`}
                              icon={<Eye className="h-3.5 w-3.5" />}
                            />
                            {canEditSettings && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setResetPwdTarget(u)}
                                  aria-label={`Send password reset to ${u.displayName}`}
                                  icon={<KeyRound className="h-3.5 w-3.5" />}
                                />
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setStatusTarget(u)}
                                >
                                  {u.status === 'active' ? 'Disable' : 'Enable'}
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
        )}

        {/* Roles & Permissions Matrix */}
        {tab === 'roles' && (
          <Card className="overflow-hidden">
            <CardHeader
              title="Enterprise RBAC Permissions Matrix"
              subtitle="Aligned with Firestore Security Rules (firestore.rules) & Storage Rules (storage.rules)"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Properties</th>
                    <th className="px-4 py-3">Enquiries &amp; Visits</th>
                    <th className="px-4 py-3">Content &amp; Media</th>
                    <th className="px-4 py-3">Administration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-3 font-semibold">Super Admin</td>
                    <td className="px-4 py-3">Full CRUD &amp; Delete</td>
                    <td className="px-4 py-3">Full CRUD &amp; Delete</td>
                    <td className="px-4 py-3">Full CRUD &amp; Approve</td>
                    <td className="px-4 py-3 text-[#101722] font-semibold">
                      Full + Role Mutations
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold">Admin</td>
                    <td className="px-4 py-3">Full CRUD &amp; Delete</td>
                    <td className="px-4 py-3">Read &amp; Update</td>
                    <td className="px-4 py-3">Full CRUD &amp; Approve</td>
                    <td className="px-4 py-3">Settings &amp; Audit Logs</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold">Property Manager</td>
                    <td className="px-4 py-3">Create, Read, Update</td>
                    <td className="px-4 py-3">Read</td>
                    <td className="px-4 py-3">Upload Property Media</td>
                    <td className="px-4 py-3 text-slate-400">Restricted</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold">Sales Executive</td>
                    <td className="px-4 py-3">Read &amp; Assigned Update</td>
                    <td className="px-4 py-3">Assigned Leads &amp; Follow-ups</td>
                    <td className="px-4 py-3 text-slate-400">Read Only</td>
                    <td className="px-4 py-3 text-slate-400">Restricted</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold">Content Manager</td>
                    <td className="px-4 py-3">Create &amp; Update Listings</td>
                    <td className="px-4 py-3 text-slate-400">Restricted</td>
                    <td className="px-4 py-3">Full Media, Pages, Reels</td>
                    <td className="px-4 py-3 text-slate-400">Restricted</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold">Viewer</td>
                    <td className="px-4 py-3">Read Active Listings</td>
                    <td className="px-4 py-3 text-slate-400">Restricted</td>
                    <td className="px-4 py-3 text-slate-400">Read Only</td>
                    <td className="px-4 py-3 text-slate-400">Restricted</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Activity Logs */}
        {tab === 'logs' && (
          <Card className="overflow-hidden">
            <CardHeader
              title="Immutable Activity Logs"
              subtitle="Chronological system & administrative records"
              action={
                <div className="flex items-center gap-2">
                  <input
                    type="search"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter logs..."
                    className="h-8 rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 text-xs focus:border-[#3478C8] focus:bg-white focus:outline-none"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<Download className="h-3.5 w-3.5" />}
                    disabled={logs.length === 0}
                    onClick={() =>
                      downloadCsv(
                        'vv-properties-activity-logs.csv',
                        logs.map((l) => ({
                          logId: l.logId,
                          action: l.action,
                          actorId: l.actorId || '',
                          timestamp: formatDateTime(l.timestamp),
                          metadata: JSON.stringify(l.metadata || {}),
                        }))
                      )
                    }
                  >
                    Export CSV
                  </Button>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                        No audit log entries found.
                      </td>
                    </tr>
                  ) : (
                    logs
                      .filter((l) => {
                        const q = logSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          l.action.toLowerCase().includes(q) ||
                          (l.actorId || '').toLowerCase().includes(q) ||
                          JSON.stringify(l.metadata || {}).toLowerCase().includes(q)
                        );
                      })
                      .map((l) => (
                      <tr key={l.logId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                          {l.action}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{l.actorId || 'System'}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                          {JSON.stringify(l.metadata || {})}
                        </td>
                        <td className="px-4 py-3 text-slate-500 tabular-nums">
                          {formatDateTime(l.timestamp)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Security & Website Config */}
        {tab === 'settings' && (
          <Card>
            <CardHeader
              title="Security & Website Configuration"
              subtitle="Persisted to Firestore system_settings/global"
            />
            <form onSubmit={handleSaveSettings} className="p-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Website Name
                  </label>
                  <input
                    type="text"
                    value={settings.siteName}
                    onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={settings.contactEmail}
                    onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={settings.contactPhone}
                    onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Default SEO Title
                  </label>
                  <input
                    type="text"
                    value={settings.seoDefaultTitle}
                    onChange={(e) => setSettings({ ...settings, seoDefaultTitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Default SEO Description
                  </label>
                  <textarea
                    rows={2}
                    value={settings.seoDefaultDescription}
                    onChange={(e) =>
                      setSettings({ ...settings, seoDefaultDescription: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Session Timeout (minutes)
                  </label>
                  <input
                    type="number"
                    min={15}
                    value={settings.sessionTimeoutMinutes}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sessionTimeoutMinutes: Number(e.target.value) || 60,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col justify-center gap-2 pt-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.enforceTwoFactor}
                      onChange={(e) =>
                        setSettings({ ...settings, enforceTwoFactor: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#3478C8]"
                    />
                    Enforce 2FA for Admin Roles
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.maintenanceMode}
                      onChange={(e) =>
                        setSettings({ ...settings, maintenanceMode: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#3478C8]"
                    />
                    Public Website Maintenance Mode
                  </label>
                </div>
              </div>

              {canEditSettings && (
                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <Button type="submit" loading={savingSettings}>
                    Save Configuration
                  </Button>
                </div>
              )}
            </form>
          </Card>
        )}

        {/* System Health & Backup */}
        {tab === 'health' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="System Health"
                subtitle="Live Firebase & Cloud Functions connectivity"
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    loading={checkingHealth}
                    icon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={runHealthCheck}
                  >
                    Re-check
                  </Button>
                }
              />
              <div className="p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                  <span className="font-medium text-slate-700">Firebase Auth &amp; Storage SDK</span>
                  <StatusBadge
                    status={configured ? 'healthy' : 'pending'}
                    label={configured ? 'Configured' : 'Missing .env.local'}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                  <span className="font-medium text-slate-700">Firestore Database</span>
                  <StatusBadge
                    status={health?.firestoreConnected ? 'healthy' : 'inactive'}
                    label={health?.firestoreConnected ? 'Connected' : 'Not Connected'}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                  <span className="font-medium text-slate-700">Cloud Functions API (/health)</span>
                  <StatusBadge
                    status={health?.apiReachable ? 'healthy' : 'draft'}
                    label={health?.apiReachable ? health.apiStatus || 'Healthy' : 'Not Configured'}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                  <span className="font-medium text-slate-700">Round-Trip Latency</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {health ? `${health.latencyMs} ms` : '—'}
                  </span>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Backup & Disaster Recovery"
                subtitle="Runbook from backend/BACKUP_AND_RECOVERY.md"
                action={<DatabaseBackup className="h-4 w-4 text-[#101722]" />}
              />
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-800 mb-1.5">
                    Manual Firestore Export Command
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F5F7FA] p-2.5 font-mono text-[11px] text-slate-700">
                    <span className="truncate">
                      gcloud firestore export gs://[BUCKET]/firestore-backups-scheduled
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyCommand(
                          'gcloud firestore export gs://[YOUR_BACKUP_BUCKET_NAME]/firestore-backups-scheduled'
                        )
                      }
                      className="shrink-0 text-[#2863A8] hover:text-slate-900 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 mb-1.5">
                    Restore Properties Collection
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F5F7FA] p-2.5 font-mono text-[11px] text-slate-700">
                    <span className="truncate">
                      gcloud firestore import --collection-ids=properties gs://[BUCKET]/[TS]/
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyCommand(
                          'gcloud firestore import --collection-ids=properties gs://[YOUR_BACKUP_BUCKET_NAME]/firestore-backups-scheduled/[EXPORT_TIMESTAMP]/'
                        )
                      }
                      className="shrink-0 text-[#2863A8] hover:text-slate-900 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
        {/* Add Team Member Modal (2-Step Review & Confirm) */}
        <Modal
          open={addUserOpen}
          onClose={() => setAddUserOpen(false)}
          title="Add Team Member"
          subtitle={
            addUserStep === 'form'
              ? 'Step 1 of 2 — Enter authorized staff details'
              : 'Step 2 of 2 — Review & confirm account creation'
          }
          size="md"
          footer={
            addUserStep === 'form' ? (
              <>
                <Button variant="outline" onClick={() => setAddUserOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" form="add-team-member-form">
                  Review Details
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setAddUserStep('form')}>
                  Back
                </Button>
                <Button
                  loading={creatingUser}
                  onClick={async () => {
                    setCreatingUser(true);
                    try {
                      await adminRepo.createTeamMember(newUserForm);
                      toast({
                        title: `Account created for ${newUserForm.displayName}`,
                        description:
                          mode === 'live'
                            ? 'Firebase Auth account & Firestore profile created.'
                            : 'Added to isolated Demo Mode team directory.',
                        variant: 'success',
                      });
                      setAddUserOpen(false);
                    } catch (err) {
                      toast({
                        title: 'Account creation failed',
                        description: err instanceof Error ? err.message : 'Error',
                        variant: 'error',
                      });
                    } finally {
                      setCreatingUser(false);
                    }
                  }}
                >
                  Confirm &amp; Create Account
                </Button>
              </>
            )
          }
        >
          {addUserStep === 'form' ? (
            <form
              id="add-team-member-form"
              onSubmit={(e) => {
                e.preventDefault();
                setAddUserStep('review');
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newUserForm.displayName}
                  onChange={(e) =>
                    setNewUserForm({ ...newUserForm, displayName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={newUserForm.phone}
                    onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={newUserForm.department}
                    onChange={(e) =>
                      setNewUserForm({ ...newUserForm, department: e.target.value })
                    }
                    placeholder="e.g., Client Advisory"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) =>
                      setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {ALL_ROLES.filter(
                      (r) => role === 'super_admin' || (r !== 'super_admin' && r !== 'admin')
                    ).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Account Status
                  </label>
                  <select
                    value={newUserForm.status}
                    onChange={(e) =>
                      setNewUserForm({ ...newUserForm, status: e.target.value as UserStatus })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Full Name</span>
                <span className="font-semibold text-[#101722]">{newUserForm.displayName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-semibold text-[#101722]">{newUserForm.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone</span>
                <span className="text-slate-700">{newUserForm.phone || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-[#2863A8]">
                  {ROLE_LABELS[newUserForm.role]}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={newUserForm.status} />
              </div>
              <p className="border-t border-slate-200 pt-2.5 text-[11px] text-slate-500">
                {mode === 'live'
                  ? 'Creates Firebase Authentication account via trusted server endpoint, assigns custom claims, and writes Firestore profile.'
                  : 'Creates synthetic team profile in isolated local Demo Mode.'}
              </p>
            </div>
          )}
        </Modal>

        {/* View User Profile Modal */}
        <Modal
          open={Boolean(viewUser)}
          onClose={() => setViewUser(null)}
          title={viewUser?.displayName || 'User Profile'}
          subtitle={viewUser?.email}
          size="md"
          footer={
            <Button variant="outline" onClick={() => setViewUser(null)}>
              Close
            </Button>
          }
        >
          {viewUser && (
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">UID</span>
                <span className="font-mono text-slate-700">{viewUser.userId}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-[#101722]">{ROLE_LABELS[viewUser.role]}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Department</span>
                <span className="text-slate-700">{viewUser.department || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Phone</span>
                <span className="text-slate-700">{viewUser.phone || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Created</span>
                <span className="text-slate-700">{formatDate(viewUser.createdAt)}</span>
              </div>
            </div>
          )}
        </Modal>

        {/* Enable / Disable User Confirmation */}
        <ConfirmDialog
          open={Boolean(statusTarget)}
          onClose={() => setStatusTarget(null)}
          onConfirm={async () => {
            if (!statusTarget) return;
            const nextStatus = statusTarget.status === 'active' ? 'suspended' : 'active';
            try {
              await adminRepo.updateUserStatus(statusTarget.userId, nextStatus);
              toast({ title: `Account ${nextStatus}`, variant: 'success' });
            } catch (err) {
              toast({
                title: 'Status update failed',
                description: err instanceof Error ? err.message : 'Error',
                variant: 'error',
              });
            }
            setStatusTarget(null);
          }}
          title={statusTarget?.status === 'active' ? 'Disable Account' : 'Enable Account'}
          description={`Are you sure you want to ${
            statusTarget?.status === 'active' ? 'disable' : 'enable'
          } "${statusTarget?.displayName}" (${statusTarget?.email})?`}
          confirmLabel={statusTarget?.status === 'active' ? 'Disable Account' : 'Enable Account'}
        />

        {/* Send Password Reset Confirmation */}
        <ConfirmDialog
          open={Boolean(resetPwdTarget)}
          onClose={() => setResetPwdTarget(null)}
          onConfirm={async () => {
            if (!resetPwdTarget) return;
            try {
              await adminRepo.sendPasswordReset(resetPwdTarget.userId);
              toast({
                title: 'Password reset action processed',
                description: `Issued for ${resetPwdTarget.email}`,
                variant: 'success',
              });
            } catch (err) {
              toast({
                title: 'Password reset failed',
                description: err instanceof Error ? err.message : 'Error',
                variant: 'error',
              });
            }
            setResetPwdTarget(null);
          }}
          destructive={false}
          title="Send Password Reset"
          description={`Generate a secure password reset link for ${resetPwdTarget?.displayName} (${resetPwdTarget?.email})?`}
          confirmLabel="Send Reset"
        />

        <ConfirmDialog
          open={resetConfirmOpen}
          onClose={() => setResetConfirmOpen(false)}
          onConfirm={() => {
            demoStore.resetToSeed();
            setResetConfirmOpen(false);
            toast({ title: 'Demo dataset reset to original seed', variant: 'success' });
          }}
          destructive={false}
          title="Reset Demo Dataset"
          description="Restore all properties, enquiries, customers, visits, tasks, and content back to the original VV Properties demo seed dataset?"
          confirmLabel="Reset Demo Data"
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
