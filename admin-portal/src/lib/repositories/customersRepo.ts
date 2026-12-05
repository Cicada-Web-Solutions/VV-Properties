import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseServices, isFirebaseConfigured } from '../firebase/config';
import { demoStore } from '../demo/demoStore';
import type { Customer, CustomerStatus } from '@/types/models';

const CUSTOMERS_COL = 'customers';

function mapCustomer(docSnap: DocumentSnapshot): Customer {
  const data = docSnap.data() || {};
  return {
    customerId: docSnap.id,
    displayName: data.displayName || '',
    email: data.email || '',
    phone: data.phone || '',
    status: (data.status as CustomerStatus) || 'lead',
    preferences: {
      budgetMin: data.preferences?.budgetMin,
      budgetMax: data.preferences?.budgetMax,
      preferredCities: Array.isArray(data.preferences?.preferredCities)
        ? data.preferences.preferredCities
        : [],
    },
    interestedPropertyIds: Array.isArray(data.interestedPropertyIds)
      ? data.interestedPropertyIds
      : [],
    linkedEnquiryIds: Array.isArray(data.linkedEnquiryIds) ? data.linkedEnquiryIds : [],
    notes: data.notes || '',
    isDemo: Boolean(data.isDemo),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export const customersRepo = {
  subscribeAll(
    onData: (items: Customer[]) => void,
    onError?: (err: Error) => void,
    maxItems = 150
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().customers]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().customers]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, CUSTOMERS_COL), orderBy('createdAt', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map(mapCustomer)),
      (err) => onError?.(err)
    );
  },

  async findDuplicates(email: string, phone: string): Promise<Customer[]> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/\s+/g, '');

    if (!isFirebaseConfigured) {
      return demoStore.getSnapshot().customers.filter((c) => {
        const matchEmail = cleanEmail && c.email.trim().toLowerCase() === cleanEmail;
        const matchPhone =
          cleanPhone &&
          cleanPhone !== 'NotProvided' &&
          c.phone.replace(/\s+/g, '') === cleanPhone;
        return Boolean(matchEmail || matchPhone);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) return [];

    const matches = new Map<string, Customer>();
    if (cleanEmail) {
      const emailSnap = await getDocs(
        query(collection(db, CUSTOMERS_COL), where('email', '==', cleanEmail))
      );
      emailSnap.docs.forEach((d) => matches.set(d.id, mapCustomer(d)));
    }
    if (cleanPhone) {
      const phoneSnap = await getDocs(
        query(collection(db, CUSTOMERS_COL), where('phone', '==', cleanPhone))
      );
      phoneSnap.docs.forEach((d) => matches.set(d.id, mapCustomer(d)));
    }

    return Array.from(matches.values());
  },

  async create(
    payload: Omit<Customer, 'customerId' | 'createdAt' | 'updatedAt'>
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `cust-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.customers.unshift({
            ...payload,
            customerId: id,
            email: payload.email.trim().toLowerCase(),
            phone: payload.phone.trim(),
            isDemo: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        },
        'DEMO_CUSTOMER_CREATED',
        { customerId: id, name: payload.displayName }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    const docRef = await addDoc(collection(db, CUSTOMERS_COL), {
      ...payload,
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.replace(/\s+/g, ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },

  async update(customerId: string, payload: Partial<Omit<Customer, 'customerId'>>): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.customers.findIndex((c) => c.customerId === customerId);
          if (idx !== -1) {
            draft.customers[idx] = {
              ...draft.customers[idx],
              ...payload,
              updatedAt: new Date().toISOString(),
            };
          }
        },
        'DEMO_CUSTOMER_UPDATED',
        { customerId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    await updateDoc(doc(db, CUSTOMERS_COL, customerId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  },

  async remove(customerId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.customers = draft.customers.filter((c) => c.customerId !== customerId);
        },
        'DEMO_CUSTOMER_DELETED',
        { customerId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, CUSTOMERS_COL, customerId));
  },
};
