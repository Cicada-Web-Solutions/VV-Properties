import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseServices, isFirebaseConfigured, API_BASE_URL } from '../firebase/config';
import { apiRequest } from '../firebase/apiClient';
import { demoStore } from '../demo/demoStore';
import type {
  ActivityLog,
  SystemSettings,
  UserProfile,
  UserRole,
  UserStatus,
} from '@/types/models';

const USERS_COL = 'users';
const LOGS_COL = 'activity_logs';
const SETTINGS_COL = 'system_settings';

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  siteName: 'V.V Properties',
  tagline: 'Coimbatore Real Estate Brokerage & Advisory',
  contactEmail: 'concierge@vvpropertiesrealty.com',
  contactPhone: '9:00 AM – 9:00 PM daily',
  officeAddress: 'Gandhinagar, Saibaba Colony, Coimbatore, Tamil Nadu 641043',
  defaultCurrency: 'INR',
  seoDefaultTitle: 'V.V Properties | Coimbatore Real Estate & Property Advisory',
  seoDefaultDescription:
    'V.V Properties — Residential Plots, Houses, Villas, Commercial Properties, and Farmlands in Coimbatore.',
  maintenanceMode: false,
  enforceTwoFactor: false,
  sessionTimeoutMinutes: 60,
  backupBucket: '',
  backupSchedule: 'Daily 02:00 UTC',
};

export const adminRepo = {
  subscribeUsers(
    onData: (items: UserProfile[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().users]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().users]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, USERS_COL), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            userId: d.id,
            email: d.data().email || '',
            phone: d.data().phone || '',
            displayName: d.data().displayName || d.data().email || 'Team Member',
            role: (d.data().role as UserRole) || 'viewer',
            status: (d.data().status as UserStatus) || 'active',
            photoURL: d.data().photoURL || '',
            department: d.data().department || '',
            lastSignInAt: d.data().lastSignInAt,
            createdAt: d.data().createdAt,
            updatedAt: d.data().updatedAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async upsertUserProfile(userId: string, payload: Partial<UserProfile>): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.users.findIndex((u) => u.userId === userId);
          if (idx !== -1) draft.users[idx] = { ...draft.users[idx], ...payload };
        },
        'DEMO_USER_UPDATED',
        { userId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await setDoc(
      doc(db, USERS_COL, userId),
      {
        ...payload,
        userId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  },

  async createTeamMember(payload: {
    displayName: string;
    email: string;
    phone: string;
    role: UserRole;
    status: UserStatus;
    department?: string;
  }): Promise<{ userId: string; invitationLink?: string }> {
    if (!isFirebaseConfigured) {
      const normalized = payload.email.trim().toLowerCase();
      const exists = demoStore
        .getSnapshot()
        .users.some((u) => u.email.toLowerCase() === normalized);
      if (exists) {
        throw new Error(`An account with email ${normalized} already exists in Demo Mode.`);
      }
      const userId = `demo-user-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.users.unshift({
            userId,
            displayName: payload.displayName.trim(),
            email: normalized,
            phone: payload.phone.trim(),
            role: payload.role,
            status: payload.status,
            department: payload.department?.trim() || '',
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_USER_ACCOUNT_CREATED',
        { userId, email: normalized, role: payload.role }
      );
      return { userId };
    }

    if (!API_BASE_URL) {
      throw new Error(
        'Cloud Functions API (NEXT_PUBLIC_API_BASE_URL) is required to securely create Firebase Authentication accounts on the server.'
      );
    }

    const res = await apiRequest<{
      success: boolean;
      data: { userId: string; invitationLink?: string };
    }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return res.data;
  },

  async sendPasswordReset(targetUid: string): Promise<{ resetLink?: string }> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        () => {},
        'DEMO_PASSWORD_RESET_REQUESTED',
        { targetUid }
      );
      return {};
    }

    if (!API_BASE_URL) {
      throw new Error('Cloud Functions API (NEXT_PUBLIC_API_BASE_URL) is required for server-side password reset.');
    }

    const res = await apiRequest<{ success: boolean; resetLink?: string }>(
      `/admin/users/${targetUid}/reset-password`,
      { method: 'POST' }
    );
    return { resetLink: res.resetLink };
  },

  async updateUserRole(targetUid: string, newRole: UserRole): Promise<{ viaApi: boolean }> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.users.findIndex((u) => u.userId === targetUid);
          if (idx !== -1) draft.users[idx].role = newRole;
        },
        'DEMO_USER_ROLE_MUTATION',
        { targetUid, newRole }
      );
      return { viaApi: false };
    }

    if (API_BASE_URL) {
      await apiRequest(`/admin/users/${targetUid}/role`, {
        method: 'PUT',
        body: JSON.stringify({ newRole }),
      });
      return { viaApi: true };
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await updateDoc(doc(db, USERS_COL, targetUid), {
      role: newRole,
      updatedAt: serverTimestamp(),
    });
    return { viaApi: false };
  },

  async updateUserStatus(targetUid: string, status: UserStatus): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.users.findIndex((u) => u.userId === targetUid);
          if (idx !== -1) draft.users[idx].status = status;
        },
        'DEMO_USER_STATUS_UPDATED',
        { targetUid, status }
      );
      return;
    }

    if (API_BASE_URL) {
      await apiRequest(`/admin/users/${targetUid}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await updateDoc(doc(db, USERS_COL, targetUid), {
      status,
      updatedAt: serverTimestamp(),
    });
  },

  subscribeActivityLogs(
    onData: (items: ActivityLog[]) => void,
    onError?: (err: Error) => void,
    maxItems = 100
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().activityLogs.slice(0, maxItems)]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().activityLogs.slice(0, maxItems)]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, LOGS_COL), orderBy('timestamp', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            logId: d.id,
            action: d.data().action || 'SYSTEM_EVENT',
            actorId: d.data().metadata?.updatedBy || d.data().actorId || '',
            actorEmail: d.data().actorEmail || '',
            metadata: d.data().metadata || {},
            timestamp: d.data().timestamp,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async getSystemSettings(): Promise<SystemSettings> {
    if (!isFirebaseConfigured) {
      return { ...demoStore.getSnapshot().settings };
    }

    const { db } = getFirebaseServices();
    if (!db) return DEFAULT_SYSTEM_SETTINGS;
    const snap = await getDoc(doc(db, SETTINGS_COL, 'global'));
    if (!snap.exists()) return DEFAULT_SYSTEM_SETTINGS;
    return { ...DEFAULT_SYSTEM_SETTINGS, ...snap.data() } as SystemSettings;
  },

  async saveSystemSettings(settings: Partial<SystemSettings>, updatedBy?: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.settings = { ...draft.settings, ...settings, updatedBy: updatedBy || 'demo-admin' };
        },
        'DEMO_SETTINGS_SAVED'
      );
      return;
    }

    if (API_BASE_URL) {
      await apiRequest('/admin/settings/global', {
        method: 'POST',
        body: JSON.stringify(settings),
      });
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await setDoc(
      doc(db, SETTINGS_COL, 'global'),
      {
        ...settings,
        updatedBy: updatedBy || '',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  },

  async checkSystemHealth(): Promise<{
    firestoreConnected: boolean;
    apiReachable: boolean;
    apiStatus?: string;
    latencyMs: number;
    checkedAt: string;
  }> {
    const started = performance.now();
    let firestoreConnected = false;
    let apiReachable = false;
    let apiStatus: string | undefined;

    const { db } = getFirebaseServices();
    if (db) {
      try {
        await getDoc(doc(db, SETTINGS_COL, 'global'));
        firestoreConnected = true;
      } catch {
        firestoreConnected = false;
      }
    }

    if (API_BASE_URL) {
      try {
        const res = await apiRequest<{ status: string }>('/health');
        apiReachable = true;
        apiStatus = res.status;
      } catch {
        apiReachable = false;
      }
    }

    return {
      firestoreConnected,
      apiReachable,
      apiStatus,
      latencyMs: Math.round(performance.now() - started),
      checkedAt: new Date().toISOString(),
    };
  },
};
