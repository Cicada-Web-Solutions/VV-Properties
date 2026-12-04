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
import { uploadFileToStorage, deleteFileFromStorage } from '../firebase/storage';
import { demoStore } from '../demo/demoStore';
import type {
  MediaCategory,
  MediaItem,
  Testimonial,
  TestimonialStatus,
  WebsitePage,
} from '@/types/models';

const MEDIA_COL = 'media_library';
const PAGES_COL = 'web_pages';
const TESTIMONIALS_COL = 'testimonials';

export const contentRepo = {
  subscribeMedia(
    onData: (items: MediaItem[]) => void,
    onError?: (err: Error) => void,
    maxItems = 150
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().media]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().media]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, MEDIA_COL), orderBy('createdAt', 'desc'), limit(maxItems));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            mediaId: d.id,
            fileName: d.data().fileName || '',
            storagePath: d.data().storagePath || '',
            url: d.data().url || '',
            mimeType: d.data().mimeType || '',
            sizeBytes: Number(d.data().sizeBytes || 0),
            associatedId: d.data().associatedId || 'global',
            category: (d.data().category as MediaCategory) || 'image',
            title: d.data().title || '',
            caption: d.data().caption || '',
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async uploadMedia(
    file: File,
    category: MediaCategory,
    associatedId = 'global',
    title = '',
    caption = '',
    onProgress?: (pct: number) => void
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      onProgress?.(60);
      const id = `media-demo-${Date.now()}`;
      const localUrl = URL.createObjectURL(file);
      demoStore.mutate(
        (draft) => {
          draft.media.unshift({
            mediaId: id,
            fileName: file.name,
            storagePath: `demo-local/${file.name}`,
            url: localUrl,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
            associatedId,
            category,
            title: title || file.name,
            caption: caption || 'Demo Mode local upload',
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_MEDIA_UPLOADED',
        { fileName: file.name, category }
      );
      onProgress?.(100);
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const folder = associatedId && associatedId !== 'global' ? `properties/${associatedId}` : 'properties/library';
    const storagePath = `${folder}/${category}s/${safeName}`;
    const uploaded = await uploadFileToStorage(file, storagePath, onProgress);

    const ref = await addDoc(collection(db, MEDIA_COL), {
      fileName: uploaded.fileName,
      storagePath: uploaded.storagePath,
      url: uploaded.url,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
      associatedId,
      category,
      title: title || uploaded.fileName,
      caption,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  async updateMedia(mediaId: string, payload: Partial<Pick<MediaItem, 'title' | 'caption' | 'category'>>): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.media.findIndex((m) => m.mediaId === mediaId);
          if (idx !== -1) draft.media[idx] = { ...draft.media[idx], ...payload };
        },
        'DEMO_MEDIA_UPDATED',
        { mediaId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await updateDoc(doc(db, MEDIA_COL, mediaId), payload);
  },

  async deleteMedia(mediaId: string, storagePath?: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.media = draft.media.filter((m) => m.mediaId !== mediaId);
        },
        'DEMO_MEDIA_DELETED',
        { mediaId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    if (storagePath) {
      await deleteFileFromStorage(storagePath).catch(() => {});
    }
    await deleteDoc(doc(db, MEDIA_COL, mediaId));
  },

  subscribePages(
    onData: (items: WebsitePage[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().pages]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().pages]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, PAGES_COL), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            pageId: d.id,
            slug: d.data().slug || '',
            title: d.data().title || '',
            content: d.data().content || '',
            published: d.data().published ?? true,
            seo: {
              metaTitle: d.data().seo?.metaTitle || '',
              metaDescription: d.data().seo?.metaDescription || '',
              keywords: Array.isArray(d.data().seo?.keywords) ? d.data().seo.keywords : [],
            },
            updatedAt: d.data().updatedAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async savePage(
    payload: Omit<WebsitePage, 'pageId' | 'updatedAt'>,
    pageId?: string
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = pageId || `page-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          const idx = draft.pages.findIndex((p) => p.pageId === id);
          const next: WebsitePage = {
            ...payload,
            pageId: id,
            updatedAt: new Date().toISOString(),
          };
          if (idx !== -1) draft.pages[idx] = next;
          else draft.pages.unshift(next);
        },
        'DEMO_PAGE_SAVED',
        { slug: payload.slug }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');

    if (pageId) {
      await updateDoc(doc(db, PAGES_COL, pageId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return pageId;
    }

    const ref = await addDoc(collection(db, PAGES_COL), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  },

  async deletePage(pageId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.pages = draft.pages.filter((p) => p.pageId !== pageId);
        },
        'DEMO_PAGE_DELETED',
        { pageId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, PAGES_COL, pageId));
  },

  subscribeTestimonials(
    onData: (items: Testimonial[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (!isFirebaseConfigured) {
      onData([...demoStore.getSnapshot().testimonials]);
      return demoStore.subscribe(() => {
        onData([...demoStore.getSnapshot().testimonials]);
      });
    }

    const { db } = getFirebaseServices();
    if (!db) {
      onData([]);
      return () => {};
    }
    const q = query(collection(db, TESTIMONIALS_COL), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) =>
        onData(
          snap.docs.map((d) => ({
            testimonialId: d.id,
            authorName: d.data().authorName || '',
            company: d.data().company || '',
            rating: Number(d.data().rating || 5),
            feedback: d.data().feedback || '',
            status: (d.data().status as TestimonialStatus) || 'pending',
            propertyId: d.data().propertyId || '',
            createdAt: d.data().createdAt,
          }))
        ),
      (err) => onError?.(err)
    );
  },

  async createTestimonial(
    payload: Omit<Testimonial, 'testimonialId' | 'createdAt'>
  ): Promise<string> {
    if (!isFirebaseConfigured) {
      const id = `test-demo-${Date.now()}`;
      demoStore.mutate(
        (draft) => {
          draft.testimonials.unshift({
            ...payload,
            testimonialId: id,
            createdAt: new Date().toISOString(),
          });
        },
        'DEMO_TESTIMONIAL_CREATED',
        { authorName: payload.authorName }
      );
      return id;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    const ref = await addDoc(collection(db, TESTIMONIALS_COL), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  async updateTestimonialStatus(testimonialId: string, status: TestimonialStatus): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          const idx = draft.testimonials.findIndex((t) => t.testimonialId === testimonialId);
          if (idx !== -1) draft.testimonials[idx].status = status;
        },
        'DEMO_TESTIMONIAL_STATUS_UPDATED',
        { testimonialId, status }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await updateDoc(doc(db, TESTIMONIALS_COL, testimonialId), { status });
  },

  async deleteTestimonial(testimonialId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      demoStore.mutate(
        (draft) => {
          draft.testimonials = draft.testimonials.filter((t) => t.testimonialId !== testimonialId);
        },
        'DEMO_TESTIMONIAL_DELETED',
        { testimonialId }
      );
      return;
    }

    const { db } = getFirebaseServices();
    if (!db) throw new Error('Firestore is not configured.');
    await deleteDoc(doc(db, TESTIMONIALS_COL, testimonialId));
  },
};
