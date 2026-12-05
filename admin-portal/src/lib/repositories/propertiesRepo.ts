import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  writeBatch,
  increment,
  type QueryConstraint,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseServices, isFirebaseConfigured } from '../firebase/config';
import { uploadFileToStorage, deleteFileFromStorage } from '../firebase/storage';
import { demoStore } from '../demo/demoStore';
import type { Property, PropertyCategory, PropertyMedia, PropertyStatus } from '@/types/models';

const PROPERTIES_COL = 'properties';
const CATEGORIES_COL = 'categories';
const MEDIA_COL = 'media_library';

export interface PropertyQueryOptions {
  status?: PropertyStatus | 'all';
  categoryId?: string;
  sortBy?: 'createdAt' | 'price' | 'viewsCount';
  sortDir?: 'asc' | 'desc';
  pageSize?: number;
  lastDoc?: DocumentSnapshot | null;
}

export interface PaginatedProperties {
  items: Property[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}

function mapProperty(docSnap: DocumentSnapshot): Property {
  const data = docSnap.data() || {};
  return {
    propertyId: docSnap.id,
    title: data.title || '',
    description: data.description || '',
    propertyType: data.propertyType,
    categoryId: data.categoryId || '',
    categoryName: data.categoryName || '',
    price: Number(data.price || 0),
    priceDisplay: data.priceDisplay,
    currency: data.currency || 'INR',
    location: {
      address: data.location?.address || '',
      city: data.location?.city || '',
      state: data.location?.state || '',
      zipCode: data.location?.zipCode || '',
      nearbyFacilities: Array.isArray(data.location?.nearbyFacilities)
        ? data.location.nearbyFacilities
        : undefined,
      geo: data.location?.geo,
    },
    amenities: Array.isArray(data.amenities) ? data.amenities : [],
    specifications: {
      bedrooms: Number(data.specifications?.bedrooms || 0),
      bathrooms: Number(data.specifications?.bathrooms || 0),
      areaSqFt: Number(data.specifications?.areaSqFt || 0),
    },
    typeDetails: data.typeDetails,
    legalInfo: data.legalInfo,
    notes: data.notes,
    media: Array.isArray(data.media) ? data.media : [],
    agentId: data.agentId || '',
    status: (data.status as PropertyStatus) || 'draft',
    viewsCount: Number(data.viewsCount || 0),
    featured: Boolean(data.featured),
    isDemo: Boolean(data.isDemo),
    demoLabel: data.demoLabel,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export const propertiesRepo = {
  subscribeAll(
    onData: (items: Property[]) => void,
    onError?: (err: Error) => void,
    maxItems = 100
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().properties]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().properties]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, PROPERTIES_COL), orderBy('createdAt', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) => onData(snap.docs.map(mapProperty)),
      (err) => onError?.(err)
    );
  },

  async listPaginated(opts: PropertyQueryOptions = {}): Promise<PaginatedProperties> {
    if (!isFirebaseConfigured) {
      let items = [...demoStore.getSnapshot().properties];
      if (opts.status && opts.status !== 'all') items = items.filter((p) => p.status === opts.status);
      if (opts.categoryId && opts.categoryId !== 'all') items = items.filter((p) => p.categoryId === opts.categoryId);
      return { items, lastDoc: null, hasMore: false };
    }

    const { db } = getFirebaseServices();
    if (!db) return { items: [], lastDoc: null, hasMore: false };

    const constraints: QueryConstraint[] = [];
    if (opts.status && opts.status !== 'all') constraints.push(where('status', '==', opts.status));
    if (opts.categoryId && opts.categoryId !== 'all') constraints.push(where('categoryId', '==', opts.categoryId));

    const sortField = opts.sortBy || 'createdAt';
    const sortDir = opts.sortDir || 'desc';
    constraints.push(orderBy(sortField, sortDir));

    const pageSize = opts.pageSize || 12;
    if (opts.lastDoc) constraints.push(startAfter(opts.lastDoc));
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, PROPERTIES_COL), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;

    return {
      items: docs.map(mapProperty),
      lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  },

  async getById(propertyId: string): Promise<Property | null> {
    if (!isFirebaseConfigured) {
      return demoStore.getSnapshot().properties.find((p) => p.propertyId === propertyId) || null;
    }
    const { db } = getFirebaseServices();
    if (!db) return null;
    const snap = await getDoc(doc(db, PROPERTIES_COL, propertyId));
    return snap.exists() ? mapProperty(snap) : null;
  },

  async create(
    payload: Omit<Property, 'propertyId' | 'viewsCount' | 'createdAt' | 'updatedAt'>
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `prop-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.properties.unshift({
            ...payload,
            propertyId: id,
            viewsCount: 0,
            isDemo: true,
            demoLabel: 'Illustrative Demo Listing',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          const cat = draft.categories.find((c) => c.categoryId === payload.categoryId);
          if (cat) cat.propertyCount += 1;
        },
        'DEMO_PROPERTY_CREATED',
        { propertyId: id, title: payload.title }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    const docRef = await addDoc(collection(db, PROPERTIES_COL), {
      ...payload,
      viewsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (payload.categoryId) {
      const catRef = doc(db, CATEGORIES_COL, payload.categoryId);
      await updateDoc(catRef, { propertyCount: increment(1) }).catch(() => {});
    }

    return docRef.id;
  },

  async update(propertyId: string, payload: Partial<Omit<Property, 'propertyId'>>): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.properties.findIndex((p) => p.propertyId === propertyId);
          if (idx !== -1) {
            draft.properties[idx] = {
              ...draft.properties[idx],
              ...payload,
              updatedAt: new Date().toISOString(),
            };
          }
        },
        'DEMO_PROPERTY_UPDATED',
        { propertyId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    await updateDoc(doc(db, PROPERTIES_COL, propertyId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  },

  async remove(propertyId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.properties = draft.properties.filter((p) => p.propertyId !== propertyId);
        },
        'DEMO_PROPERTY_DELETED',
        { propertyId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, PROPERTIES_COL, propertyId));
  },

  async bulkUpdateStatus(propertyIds: string[], status: PropertyStatus): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.properties = draft.properties.map((p) =>
            propertyIds.includes(p.propertyId)
              ? { ...p, status, updatedAt: new Date().toISOString() }
              : p
          );
        },
        'DEMO_PROPERTIES_BULK_STATUS',
        { count: propertyIds.length, status }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    const batch = writeBatch(db);
    propertyIds.forEach((id) => {
      batch.update(doc(db, PROPERTIES_COL, id), {
        status,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  },

  async uploadPropertyMedia(
    propertyId: string,
    file: File,
    mediaType: 'image' | 'video' | 'document',
    isPrimary = false,
    onProgress?: (pct: number) => void
  ): Promise<PropertyMedia> {
    if (!isFirebaseConfigured) {
      onProgress?.(60);
      const localUrl = URL.createObjectURL(file);
      const mediaId = `media-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.media.unshift({
            mediaId,
            fileName: file.name,
            storagePath: `demo-local/${file.name}`,
            url: localUrl,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
            associatedId: propertyId,
            category: mediaType,
            title: file.name,
            caption: 'Demo Mode local preview asset',
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_MEDIA_ATTACHED',
        { fileName: file.name }
      );
      onProgress?.(100);
      return {
        mediaId,
        url: localUrl,
        storagePath: `demo-local/${file.name}`,
        type: mediaType,
        name: file.name,
        isPrimary,
      };
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firebase is not configured.');

    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storagePath = `properties/${propertyId}/${mediaType}s/${safeName}`;
    const uploaded = await uploadFileToStorage(file, storagePath, onProgress);

    const mediaDoc = await addDoc(collection(db, MEDIA_COL), {
      fileName: uploaded.fileName,
      storagePath: uploaded.storagePath,
      url: uploaded.url,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
      associatedId: propertyId,
      category: mediaType,
      createdAt: serverTimestamp(),
    });

    return {
      mediaId: mediaDoc.id,
      url: uploaded.url,
      storagePath: uploaded.storagePath,
      type: mediaType,
      name: uploaded.fileName,
      isPrimary,
    };
  },

  async deletePropertyMedia(storagePath?: string): Promise<void> {
    if (!isFirebaseConfigured) return;
    if (storagePath) {
      await deleteFileFromStorage(storagePath);
    }
  },

  subscribeCategories(
    onData: (cats: PropertyCategory[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().categories]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().categories]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, CATEGORIES_COL), orderBy('name', 'asc'));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            categoryId: d.id,
            name: d.data().name || '',
            slug: d.data().slug || d.id,
            description: d.data().description || '',
            propertyCount: Number(d.data().propertyCount || 0),
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async createCategory(name: string, description = ''): Promise<string> {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (!isFirebaseConfigured) {
      const id = `cat-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.categories.push({
            categoryId: id,
            name: name.trim(),
            slug,
            description,
            propertyCount: 0,
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_CATEGORY_CREATED',
        { name: name.trim() }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    const ref = await addDoc(collection(db, CATEGORIES_COL), {
      name: name.trim(),
      slug,
      description,
      propertyCount: 0,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },
};
