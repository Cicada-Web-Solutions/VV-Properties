'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  MessageSquareMore,
  Users,
  FolderKanban,
  CalendarClock,
  BarChart3,
  ShieldCheck,
  Bell,
  Plus,
  Search,
  Menu,
  X,
  LogOut,
  UserCircle,
  ChevronDown,
  CheckCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { canAccessDivision, hasPermission, ROLE_BADGE_STYLES, ROLE_LABELS, type DivisionKey } from '@/lib/rbac';
import { operationsRepo } from '@/lib/repositories/operationsRepo';
import type { NotificationItem } from '@/types/models';
import { Modal, Drawer } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface NavItem {
  key: DivisionKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'properties', label: 'Properties', href: '/properties', icon: Building2 },
  { key: 'enquiries', label: 'Enquiries', href: '/enquiries', icon: MessageSquareMore },
  { key: 'customers', label: 'Customers', href: '/customers', icon: Users },
  { key: 'content', label: 'Content', href: '/content', icon: FolderKanban },
  { key: 'operations', label: 'Operations', href: '/operations', icon: CalendarClock },
  { key: 'reports', label: 'Reports & Analytics', href: '/reports', icon: BarChart3 },
  { key: 'administration', label: 'Administration', href: '/administration', icon: ShieldCheck },
];

export function PortalShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, role, mode, configured, signOut, updateMyProfile } = useAuth();
  const { toast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const unsub = operationsRepo.subscribeNotifications(
      (items) => setNotifications(items),
      () => {}
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (profile) {
      setEditName(profile.displayName || '');
      setEditPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickAddOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const visibleNavItems = NAV_ITEMS.filter((item) => canAccessDivision(role, item.key));

  const canAddProperty = hasPermission(role, 'properties:write');
  const canCreateEnquiry = hasPermission(role, 'enquiries:create');
  const canScheduleVisit = hasPermission(role, 'operations:write');
  const hasQuickAdd = canAddProperty || canCreateEnquiry || canScheduleVisit;

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/properties?q=${encodeURIComponent(q)}`);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateMyProfile({ displayName: editName.trim(), phone: editPhone.trim() });
      toast({ title: 'Profile updated', variant: 'success' });
      setProfileModalOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to update profile',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/90">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-slate-100',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#101722]">
            <Image src="/logo.jpg" alt="V.V Properties" fill className="object-cover" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold tracking-tight text-[#101722]">
                V.V Properties
              </p>
              <p className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Coimbatore Realty
              </p>
            </div>
          )}
        </Link>

        {!isMobile && !collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {!isMobile && collapsed && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.key}
              href={item.href}
              title={collapsed && !isMobile ? item.label : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                collapsed && !isMobile && 'justify-center px-2',
                active
                  ? 'bg-[#EEF4FC] text-[#2863A8]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#101722]'
              )}
            >
              <Icon
                className={cn(
                  'h-[17px] w-[17px] shrink-0 transition-colors',
                  active ? 'text-[#3478C8]' : 'text-slate-400 group-hover:text-slate-600'
                )}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User Profile Area */}
      <div className="border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={() => setProfileModalOpen(true)}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-slate-50 transition-colors cursor-pointer',
            collapsed && !isMobile && 'justify-center'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#101722] text-xs font-semibold text-white">
            {profile?.displayName?.charAt(0).toUpperCase() || 'V'}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#101722]">
                {profile?.displayName || 'Account'}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {profile?.role ? ROLE_LABELS[profile.role] : 'Viewer'}
              </p>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#101722]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-[width] duration-200',
          collapsed ? 'lg:w-[72px]' : 'lg:w-60'
        )}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#101722]/40 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebar(true)}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-[padding] duration-200',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-60'
        )}
      >
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>V.V Properties</span>
                <span>/</span>
                <span className="text-slate-600 font-medium">{title}</span>
              </div>
              <h1 className="truncate text-base font-semibold text-[#101722] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-[11px] text-slate-500 xl:block">{subtitle}</p>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Single subtle application-level DEMO MODE indicator */}
            {mode === 'demo' && (
              <Link
                href="/administration"
                title="Running in isolated local Demo Mode (Firebase .env.local not configured)"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#3478C8] hover:text-[#2863A8] transition-colors"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#3478C8]" />
                Demo Mode
              </Link>
            )}

            {/* Search */}
            <form onSubmit={handleGlobalSearch} className="hidden md:block">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search properties..."
                  className="h-9 w-52 rounded-lg border border-slate-200 bg-[#F5F7FA] pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#3478C8] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </form>

            {/* Quick Add */}
            {hasQuickAdd && (
              <div className="relative">
                <Button
                  size="sm"
                  variant="primary"
                  aria-label="Quick Add"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => setQuickAddOpen((v) => !v)}
                >
                  <span className="hidden sm:inline">Quick Add</span>
                </Button>
                {quickAddOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setQuickAddOpen(false)}
                    />
                    <div className="animate-vv-fade absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                      {canAddProperty && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickAddOpen(false);
                            router.push('/properties?action=new');
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Building2 className="h-4 w-4 text-[#3478C8]" />
                          Add Property Listing
                        </button>
                      )}
                      {canCreateEnquiry && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickAddOpen(false);
                            router.push('/enquiries?action=new');
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <MessageSquareMore className="h-4 w-4 text-[#3478C8]" />
                          Create Enquiry
                        </button>
                      )}
                      {canScheduleVisit && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickAddOpen(false);
                            router.push('/operations?action=visit');
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <CalendarClock className="h-4 w-4 text-[#3478C8]" />
                          Schedule Site Visit
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Notifications */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Open notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#101722] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#3478C8] px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Account Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-label="Account menu"
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EEF4FC] text-xs font-semibold text-[#2863A8]">
                  {profile?.displayName?.charAt(0).toUpperCase() || 'V'}
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="animate-vv-fade absolute right-0 z-20 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-[#101722]">
                        {profile?.displayName}
                      </p>
                      <p className="truncate text-xs text-slate-500">{profile?.email}</p>
                      {profile?.role && (
                        <span
                          className={cn(
                            'mt-2 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium',
                            ROLE_BADGE_STYLES[profile.role]
                          )}
                        >
                          {ROLE_LABELS[profile.role]}
                        </span>
                      )}
                    </div>
                    <div className="pt-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setProfileModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <UserCircle className="h-4 w-4 text-slate-400" />
                        My Profile
                      </button>
                      {configured && (
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="animate-vv-fade flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {/* Notifications Drawer */}
      <Drawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifications"
        subtitle={`${unreadCount} unread`}
        width="md"
      >
        {notifications.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No notifications right now.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((item) => (
              <div
                key={item.notificationId}
                className={cn(
                  'rounded-xl border p-3.5 transition-colors',
                  item.read ? 'border-slate-200 bg-white' : 'border-[#C5D9F1] bg-[#EEF4FC]/60'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-[#101722]">{item.title}</p>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.body}</p>
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => operationsRepo.markNotificationRead(item.notificationId)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#3478C8] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark as read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Drawer>

      {/* My Profile Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="My Profile"
        subtitle={mode === 'demo' ? 'Local Demo Mode profile' : 'Manage your account details'}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setProfileModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="my-profile-form" loading={savingProfile}>
              Save Changes
            </Button>
          </>
        }
      >
        <form id="my-profile-form" onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              value={profile?.email || ''}
              disabled
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
            <input
              type="text"
              value={profile?.role ? ROLE_LABELS[profile.role] : '—'}
              disabled
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Display Name</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
