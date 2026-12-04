import { Router, Response, NextFunction } from 'express';
import admin from 'firebase-admin';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';

const router = Router();
const db = () => admin.firestore();

// 1. KPI and Real-Time Dashboard Analytics
router.get('/dashboard/kpis', requireAuth, requireRole(['admin', 'super_admin']), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const propertiesSnap = await db().collection('properties').get();
    const enquiriesSnap = await db().collection('enquiries').get();
    const visitsSnap = await db().collection('site_visits').get();

    const activeProperties = propertiesSnap.docs.filter(doc => doc.data().status === 'active').length;
    const totalEnquiries = enquiriesSnap.size;
    const scheduledVisits = visitsSnap.docs.filter(doc => doc.data().status === 'scheduled').length;

    res.status(200).json({
      success: true,
      kpis: {
        activeProperties,
        totalEnquiries,
        scheduledVisits,
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) { next(err); }
});

// 2. Mutable Website & Global System SEO Settings
router.post('/settings/global', requireAuth, requireRole(['admin', 'super_admin']), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const settingsRef = db().collection('system_settings').doc('global');
    await settingsRef.set({
      ...req.body,
      updatedBy: req.user?.uid,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    res.status(200).json({ success: true, message: 'Global system settings configured successfully' });
  } catch (err) { next(err); }
});

// 3. User Identity and Custom Role Mutation Management
router.put('/users/:targetUid/role', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { targetUid } = req.params;
    const { newRole } = req.body;

    if (!['super_admin', 'admin', 'property_manager', 'sales_executive', 'content_manager', 'viewer'].includes(newRole)) {
      res.status(400).json({ success: false, error: 'Invalid role specified' });
      return;
    }

    // Apply Firebase Authentication custom user claims
    await admin.auth().setCustomUserClaims(targetUid, { role: newRole });

    // Update corresponding firestore profile document mirroring the role modification
    await db().collection('users').doc(targetUid).set({
      role: newRole,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    // Log action to immutable activity trail
    await db().collection('activity_logs').add({
      action: 'USER_ROLE_MUTATION',
      metadata: { targetUid, newRole, updatedBy: req.user?.uid },
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(200).json({ success: true, message: `Successfully updated target user role to ${newRole}` });
  } catch (err) { next(err); }
});

export const adminRouter = router;
