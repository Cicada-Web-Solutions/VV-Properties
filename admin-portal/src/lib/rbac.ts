import type { UserRole } from '@/types/models';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  property_manager: 'Property Manager',
  sales_executive: 'Sales Executive',
  content_manager: 'Content Manager',
  viewer: 'Viewer',
};

export const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  super_admin: 'bg-[#101722] text-white border-[#101722]',
  admin: 'bg-[#EEF4FC] text-[#2863A8] border-[#C5D9F1]',
  property_manager: 'bg-slate-100 text-[#101722] border-slate-200',
  sales_executive: 'bg-[#EEF4FC] text-[#3478C8] border-[#C5D9F1]',
  content_manager: 'bg-amber-50 text-amber-800 border-amber-200',
  viewer: 'bg-slate-100 text-slate-600 border-slate-200',
};

export type DivisionKey =
  | 'dashboard'
  | 'properties'
  | 'enquiries'
  | 'customers'
  | 'content'
  | 'operations'
  | 'reports'
  | 'administration';

export type ActionPermission =
  | 'properties:read'
  | 'properties:write'
  | 'properties:delete'
  | 'categories:write'
  | 'enquiries:read'
  | 'enquiries:create'
  | 'enquiries:write'
  | 'enquiries:delete'
  | 'customers:read'
  | 'customers:write'
  | 'content:read'
  | 'content:write'
  | 'content:approve'
  | 'operations:read'
  | 'operations:write'
  | 'operations:delete'
  | 'reports:read'
  | 'admin:read'
  | 'admin:settings'
  | 'admin:roles';

const ROLE_PERMISSIONS: Record<UserRole, ActionPermission[]> = {
  super_admin: [
    'properties:read',
    'properties:write',
    'properties:delete',
    'categories:write',
    'enquiries:read',
    'enquiries:create',
    'enquiries:write',
    'enquiries:delete',
    'customers:read',
    'customers:write',
    'content:read',
    'content:write',
    'content:approve',
    'operations:read',
    'operations:write',
    'operations:delete',
    'reports:read',
    'admin:read',
    'admin:settings',
    'admin:roles',
  ],
  admin: [
    'properties:read',
    'properties:write',
    'properties:delete',
    'categories:write',
    'enquiries:read',
    'enquiries:create',
    'enquiries:write',
    'customers:read',
    'customers:write',
    'content:read',
    'content:write',
    'content:approve',
    'operations:read',
    'operations:write',
    'reports:read',
    'admin:read',
    'admin:settings',
  ],
  property_manager: [
    'properties:read',
    'properties:write',
    'categories:write',
    'enquiries:read',
    'customers:read',
    'content:read',
    'operations:read',
    'operations:write',
    'reports:read',
  ],
  sales_executive: [
    'properties:read',
    'enquiries:read',
    'enquiries:create',
    'enquiries:write',
    'customers:read',
    'customers:write',
    'operations:read',
    'operations:write',
    'reports:read',
  ],
  content_manager: [
    'properties:read',
    'properties:write',
    'categories:write',
    'content:read',
    'content:write',
    'content:approve',
    'reports:read',
  ],
  viewer: [
    'properties:read',
    'content:read',
    'reports:read',
  ],
};

export function hasPermission(role: UserRole | undefined, permission: ActionPermission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAccessDivision(role: UserRole | undefined, division: DivisionKey): boolean {
  if (!role) return false;
  switch (division) {
    case 'dashboard':
      return true;
    case 'properties':
      return hasPermission(role, 'properties:read');
    case 'enquiries':
      return hasPermission(role, 'enquiries:read');
    case 'customers':
      return hasPermission(role, 'customers:read');
    case 'content':
      return hasPermission(role, 'content:read');
    case 'operations':
      return hasPermission(role, 'operations:read');
    case 'reports':
      return hasPermission(role, 'reports:read');
    case 'administration':
      return hasPermission(role, 'admin:read');
    default:
      return false;
  }
}
