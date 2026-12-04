import { createDemoSeedDataset, type DemoDataset } from './seedData';
import type { UserRole } from '@/types/models';

const STORAGE_KEY = 'vv_properties_admin_demo_store_v1';
const ROLE_STORAGE_KEY = 'vv_properties_demo_role_v1';

type Listener = () => void;

class DemoStore {
  private data: DemoDataset;
  private listeners = new Set<Listener>();
  private hydrated = false;
  private activeRole: UserRole = 'super_admin';

  constructor() {
    this.data = createDemoSeedDataset();
  }

  private ensureHydrated(): void {
    if (this.hydrated || typeof window === 'undefined') return;
    this.hydrated = true;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoDataset;
        if (parsed && Array.isArray(parsed.properties) && Array.isArray(parsed.enquiries)) {
          this.data = parsed;
        }
      } else {
        this.persist();
      }
      const savedRole = window.localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
      if (savedRole) this.activeRole = savedRole;
    } catch {
      this.data = createDemoSeedDataset();
    }
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
  }

  private emit(): void {
    this.persist();
    this.listeners.forEach((fn) => fn());
  }

  subscribe(listener: Listener): () => void {
    this.ensureHydrated();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): DemoDataset {
    this.ensureHydrated();
    return this.data;
  }

  getDemoRole(): UserRole {
    this.ensureHydrated();
    return this.activeRole;
  }

  setDemoRole(role: UserRole): void {
    this.ensureHydrated();
    this.activeRole = role;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    }
    this.logAction('DEMO_PREVIEW_ROLE_SWITCHED', { role });
    this.emit();
  }

  mutate(updater: (draft: DemoDataset) => void, auditAction?: string, metadata?: Record<string, unknown>): void {
    this.ensureHydrated();
    updater(this.data);
    if (auditAction) {
      this.logAction(auditAction, metadata);
    }
    this.emit();
  }

  private logAction(action: string, metadata?: Record<string, unknown>): void {
    this.data.activityLogs.unshift({
      logId: `log-demo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      actorId: `demo-${this.activeRole}`,
      actorEmail: `${this.activeRole}.demo@example.com`,
      metadata: { mode: 'DEMO_MODE', ...metadata },
      timestamp: new Date().toISOString(),
    });
    if (this.data.activityLogs.length > 100) {
      this.data.activityLogs = this.data.activityLogs.slice(0, 100);
    }
  }

  resetToSeed(): void {
    this.data = createDemoSeedDataset();
    this.logAction('DEMO_DATASET_RESET');
    this.emit();
  }
}

export const demoStore = new DemoStore();
