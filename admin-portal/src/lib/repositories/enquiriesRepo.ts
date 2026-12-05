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
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseServices, isFirebaseConfigured } from '../firebase/config';
import { demoStore } from '../demo/demoStore';
import type {
  Enquiry,
  EnquiryPriority,
  EnquirySource,
  EnquiryStatus,
  Followup,
  FollowupMethod,
} from '@/types/models';

const ENQUIRIES_COL = 'enquiries';

function mapEnquiry(docSnap: DocumentSnapshot): Enquiry {
  const data = docSnap.data() || {};
  return {
    enquiryId: docSnap.id,
    propertyId: data.propertyId || '',
    propertyTitle: data.propertyTitle || '',
    categoryName: data.categoryName || '',
    preferredLocation: data.preferredLocation || '',
    budgetDisplay: data.budgetDisplay || '',
    customerId: data.customerId || '',
    customerDetails: {
      name: data.customerDetails?.name || '',
      email: data.customerDetails?.email || '',
      phone: data.customerDetails?.phone || '',
    },
    message: data.message || '',
    status: (data.status as EnquiryStatus) || 'new',
    priority: (data.priority as EnquiryPriority) || 'medium',
    source: (data.source as EnquirySource) || 'website',
    assignedAgentId: data.assignedAgentId || '',
    assignedAgentName: data.assignedAgentName || '',
    nextFollowUpDate: data.nextFollowUpDate || '',
    isDemo: Boolean(data.isDemo),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export const enquiriesRepo = {
  subscribeAll(
    onData: (items: Enquiry[]) => void,
    onError?: (err: Error) => void,
    maxItems = 150
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().enquiries]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().enquiries]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, ENQUIRIES_COL), orderBy('createdAt', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map(mapEnquiry)),
      (err) => onError?.(err)
    );
  },

  async create(
    payload: Omit<Enquiry, 'enquiryId' | 'createdAt' | 'updatedAt'>
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `enq-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.enquiries.unshift({
            ...payload,
            enquiryId: id,
            status: payload.status || 'new',
            priority: payload.priority || 'medium',
            source: payload.source || 'website',
            isDemo: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        },
        'DEMO_ENQUIRY_CREATED',
        { enquiryId: id, lead: payload.customerDetails.name }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    const docRef = await addDoc(collection(db, ENQUIRIES_COL), {
      ...payload,
      status: payload.status || 'new',
      priority: payload.priority || 'medium',
      source: payload.source || 'website',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },

  async update(enquiryId: string, payload: Partial<Omit<Enquiry, 'enquiryId'>>): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.enquiries.findIndex((e) => e.enquiryId === enquiryId);
          if (idx !== -1) {
            draft.enquiries[idx] = {
              ...draft.enquiries[idx],
              ...payload,
              updatedAt: new Date().toISOString(),
            };
          }
        },
        'DEMO_ENQUIRY_UPDATED',
        { enquiryId, status: payload.status }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    await updateDoc(doc(db, ENQUIRIES_COL, enquiryId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  },

  async remove(enquiryId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.enquiries = draft.enquiries.filter((e) => e.enquiryId !== enquiryId);
        },
        'DEMO_ENQUIRY_DELETED',
        { enquiryId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, ENQUIRIES_COL, enquiryId));
  },

  subscribeFollowups(
    enquiryId: string,
    onData: (items: Followup[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...(demoStore.getSnapshot().followupsByEnquiry[enquiryId] || [])]);
      return demoStore.subscribe(() => {
        onData([...(demoStore.getSnapshot().followupsByEnquiry[enquiryId] || [])]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(
      collection(db, ENQUIRIES_COL, enquiryId, 'followups'),
      orderBy('createdAt', 'desc')
    );
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            followupId: d.id,
            enquiryId,
            agentId: d.data().agentId || '',
            agentName: d.data().agentName || '',
            notes: d.data().notes || '',
            method: (d.data().method as FollowupMethod) || 'call',
            nextFollowUpDate: d.data().nextFollowUpDate || '',
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async addFollowup(
    enquiryId: string,
    payload: {
      agentId: string;
      agentName?: string;
      notes: string;
      method: FollowupMethod;
      nextFollowUpDate?: string;
    }
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `fu-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          const list = draft.followupsByEnquiry[enquiryId] || [];
          list.unshift({
            followupId: id,
            enquiryId,
            ...payload,
            createdAt: new Date().toISOString(),
          });
          draft.followupsByEnquiry[enquiryId] = list;
          if (payload.nextFollowUpDate) {
            const enq = draft.enquiries.find((e) => e.enquiryId === enquiryId);
            if (enq) {
              enq.nextFollowUpDate = payload.nextFollowUpDate;
              enq.updatedAt = new Date().toISOString();
            }
          }
        },
        'DEMO_FOLLOWUP_LOGGED',
        { enquiryId, method: payload.method }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    const docRef = await addDoc(collection(db, ENQUIRIES_COL, enquiryId, 'followups'), {
      ...payload,
      createdAt: serverTimestamp(),
    });

    if (payload.nextFollowUpDate) {
      await updateDoc(doc(db, ENQUIRIES_COL, enquiryId), {
        nextFollowUpDate: payload.nextFollowUpDate,
        updatedAt: serverTimestamp(),
      });
    }

    return docRef.id;
  },
};
