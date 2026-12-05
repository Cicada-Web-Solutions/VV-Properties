import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseServices, isFirebaseConfigured } from '../firebase/config';
import { demoStore } from '../demo/demoStore';
import type {
  NotificationItem,
  NotificationType,
  SiteVisit,
  SiteVisitStatus,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '@/types/models';

const VISITS_COL = 'site_visits';
const TASKS_COL = 'tasks';
const NOTIFICATIONS_COL = 'notifications';

export const operationsRepo = {
  subscribeSiteVisits(
    onData: (items: SiteVisit[]) => void,
    onError?: (err: Error) => void,
    maxItems = 150
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().siteVisits]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().siteVisits]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, VISITS_COL), orderBy('scheduledAt', 'asc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            visitId: d.id,
            propertyId: d.data().propertyId || '',
            propertyTitle: d.data().propertyTitle || '',
            customerId: d.data().customerId || '',
            customerName: d.data().customerName || '',
            agentId: d.data().agentId || '',
            agentName: d.data().agentName || '',
            relatedEnquiryId: d.data().relatedEnquiryId || '',
            scheduledAt: d.data().scheduledAt || '',
            status: (d.data().status as SiteVisitStatus) || 'scheduled',
            feedback: d.data().feedback || '',
            isDemo: Boolean(d.data().isDemo),
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async createSiteVisit(
    payload: Omit<SiteVisit, 'visitId' | 'createdAt'>
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `visit-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.siteVisits.unshift({
            ...payload,
            visitId: id,
            isDemo: true,
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_VISIT_SCHEDULED',
        { visitId: id, propertyId: payload.propertyId }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    const ref = await addDoc(collection(db, VISITS_COL), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  async updateSiteVisit(
    visitId: string,
    payload: Partial<Omit<SiteVisit, 'visitId'>>
  ): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.siteVisits.findIndex((v) => v.visitId === visitId);
          if (idx !== -1) {
            draft.siteVisits[idx] = { ...draft.siteVisits[idx], ...payload };
          }
        },
        'DEMO_VISIT_UPDATED',
        { visitId, status: payload.status }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await updateDoc(doc(db, VISITS_COL, visitId), payload);
  },

  async deleteSiteVisit(visitId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.siteVisits = draft.siteVisits.filter((v) => v.visitId !== visitId);
        },
        'DEMO_VISIT_DELETED',
        { visitId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, VISITS_COL, visitId));
  },

  subscribeTasks(
    onData: (items: TaskItem[]) => void,
    onError?: (err: Error) => void,
    maxItems = 150
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().tasks]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().tasks]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, TASKS_COL), orderBy('createdAt', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            taskId: d.id,
            title: d.data().title || '',
            description: d.data().description || '',
            assignedTo: d.data().assignedTo || '',
            assignedToName: d.data().assignedToName || '',
            priority: (d.data().priority as TaskPriority) || 'medium',
            status: (d.data().status as TaskStatus) || 'todo',
            dueDate: d.data().dueDate || '',
            relatedEnquiryId: d.data().relatedEnquiryId || '',
            relatedPropertyId: d.data().relatedPropertyId || '',
            isDemo: Boolean(d.data().isDemo),
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async createTask(payload: Omit<TaskItem, 'taskId' | 'createdAt'>): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `task-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.tasks.unshift({
            ...payload,
            taskId: id,
            isDemo: true,
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_TASK_CREATED',
        { taskId: id, title: payload.title }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    const ref = await addDoc(collection(db, TASKS_COL), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  async updateTask(taskId: string, payload: Partial<Omit<TaskItem, 'taskId'>>): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.tasks.findIndex((t) => t.taskId === taskId);
          if (idx !== -1) {
            draft.tasks[idx] = { ...draft.tasks[idx], ...payload };
          }
        },
        'DEMO_TASK_UPDATED',
        { taskId, status: payload.status }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await updateDoc(doc(db, TASKS_COL, taskId), payload);
  },

  async deleteTask(taskId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.tasks = draft.tasks.filter((t) => t.taskId !== taskId);
        },
        'DEMO_TASK_DELETED',
        { taskId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, TASKS_COL, taskId));
  },

  subscribeNotifications(
    onData: (items: NotificationItem[]) => void,
    onError?: (err: Error) => void,
    maxItems = 50
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().notifications]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().notifications]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, NOTIFICATIONS_COL), orderBy('createdAt', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            notificationId: d.id,
            recipientId: d.data().recipientId || '',
            title: d.data().title || '',
            body: d.data().body || '',
            type: (d.data().type as NotificationType) || 'info',
            read: Boolean(d.data().read),
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async markNotificationRead(notificationId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate((draft) => {
        const idx = draft.notifications.findIndex((n) => n.notificationId === notificationId);
        if (idx !== -1) draft.notifications[idx].read = true;
      });
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) return;
    await updateDoc(doc(db, NOTIFICATIONS_COL, notificationId), { read: true });
  },

  async createNotification(
    payload: Omit<NotificationItem, 'notificationId' | 'createdAt'>
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `notif-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.notifications.unshift({
            ...payload,
            notificationId: id,
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_NOTIFICATION_SENT',
        { title: payload.title }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    const ref = await addDoc(collection(db, NOTIFICATIONS_COL), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },
};
