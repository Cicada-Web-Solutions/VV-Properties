import { Router, Response, NextFunction } from 'express';
import admin from 'firebase-admin';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { validateSchema } from '../middleware/schemaValidator';
import {
  CustomerSchema,
  FollowupSchema,
  MediaMetaSchema,
  WebsitePageSchema,
  TestimonialSchema,
  SiteVisitSchema,
  TaskSchema,
  NotificationSchema
} from '../models/schemas';

const router = Router();
const db = () => admin.firestore();

// 1. Customers Module
router.post('/customers', requireAuth, requireRole(['super_admin', 'admin', 'sales_executive', 'property_manager']), validateSchema(CustomerSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('customers').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

router.get('/customers', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const snap = await db().collection('customers').limit(10).get();
    const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json({ success: true, data });
  } catch (err) { next(err); }
});

// 2. Enquiries & Followups
router.post('/enquiries/:enquiryId/followups', requireAuth, requireRole(['super_admin', 'admin', 'sales_executive', 'property_manager']), validateSchema(FollowupSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { enquiryId } = req.params;
    const docRef = await db().collection('enquiries').doc(enquiryId).collection('followups').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

// 3. Media Metadata Library
router.post('/media', requireAuth, requireRole(['super_admin', 'admin', 'sales_executive', 'property_manager']), validateSchema(MediaMetaSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('media_library').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

// 4. Site Visits Scheduling
router.post('/site-visits', requireAuth, validateSchema(SiteVisitSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('site_visits').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

// 5. Tasks Management
router.post('/tasks', requireAuth, requireRole(['super_admin', 'admin', 'sales_executive', 'property_manager']), validateSchema(TaskSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('tasks').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

// 6. Testimonials Integration
router.post('/testimonials', validateSchema(TestimonialSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('testimonials').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

// 7. Pages & SEO Settings
router.post('/pages', requireAuth, requireRole(['admin']), validateSchema(WebsitePageSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('web_pages').add({
      ...req.body,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

// 8. Communications / Notifications
router.post('/notifications', requireAuth, requireRole(['admin']), validateSchema(NotificationSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const docRef = await db().collection('notifications').add({
      ...req.body,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ success: true, id: docRef.id });
  } catch (err) { next(err); }
});

export const operationsRouter = router;
