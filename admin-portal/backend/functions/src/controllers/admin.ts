import { Router, Response, NextFunction } from 'express';
import admin from 'firebase-admin';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { validateSchema } from '../middleware/schemaValidator';
import { UserRole } from '../models/types';

const router = Router();
const db = () => admin.firestore();

const VALID_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'property_manager',
  'sales_executive',
  'content_manager',
  'viewer',
];

const CreateUserSchema = z.object({
  displayName: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(7).max(20).optional().default(''),
  role: z.enum(['super_admin', 'admin', 'property_manager', 'sales_executive', 'content_manager', 'viewer']),
  status: z.enum(['active', 'suspended']).default('active'),
  department: z.string().max(80).optional().default(''),
});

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

// 3. Secure Staff Account Creation (Firebase Auth + Custom Claims + Firestore Profile + Rollback)
router.post(
  '/users',
  requireAuth,
  requireRole(['super_admin', 'admin']),
  validateSchema(CreateUserSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const { displayName, email, phone, role, status, department } = req.body as z.infer<typeof CreateUserSchema>;
    const normalizedEmail = email.trim().toLowerCase();

    // Prevent non-super_admin from creating privileged admin or super_admin accounts
    if ((role === 'super_admin' || role === 'admin') && req.user?.role !== 'super_admin') {
      res.status(403).json({
        success: false,
        error: 'Only Super Admin can create Admin or Super Admin accounts.',
      });
      return;
    }

    let createdUid: string | null = null;

    try {
      // Check duplicate email first
      try {
        await admin.auth().getUserByEmail(normalizedEmail);
        res.status(409).json({
          success: false,
          error: `An account with email ${normalizedEmail} already exists.`,
        });
        return;
      } catch (lookupErr: unknown) {
        const code = (lookupErr as { code?: string })?.code;
        if (code && code !== 'auth/user-not-found') {
          throw lookupErr;
        }
      }

      // Create Auth user without storing plaintext passwords
      const authUser = await admin.auth().createUser({
        email: normalizedEmail,
        displayName: displayName.trim(),
        disabled: status === 'suspended',
        emailVerified: false,
      });
      createdUid = authUser.uid;

      // Assign custom claims
      await admin.auth().setCustomUserClaims(createdUid, { role });

      // Write Firestore profile with matching UID
      await db().collection('users').doc(createdUid).set({
        userId: createdUid,
        email: normalizedEmail,
        phone: phone.trim(),
        displayName: displayName.trim(),
        role,
        status,
        department: department.trim(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Generate secure password-reset / invitation link (not logged or stored in Firestore)
      let invitationLink: string | undefined;
      try {
        invitationLink = await admin.auth().generatePasswordResetLink(normalizedEmail);
      } catch {
        // Non-fatal if action URL not configured in project
      }

      // Immutable audit log
      await db().collection('activity_logs').add({
        action: 'USER_ACCOUNT_CREATED',
        actorId: req.user?.uid,
        metadata: { targetUid: createdUid, email: normalizedEmail, role, status },
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });

      res.status(201).json({
        success: true,
        data: {
          userId: createdUid,
          email: normalizedEmail,
          displayName: displayName.trim(),
          role,
          status,
          invitationLink,
        },
      });
    } catch (err) {
      // Compensation strategy: prevent orphaned Auth account if claims or Firestore write fails
      if (createdUid) {
        await admin.auth().deleteUser(createdUid).catch(() => {});
      }
      next(err);
    }
  }
);

// 4. User Identity and Custom Role Mutation Management
router.put('/users/:targetUid/role', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { targetUid } = req.params;
    const { newRole } = req.body;

    if (!VALID_ROLES.includes(newRole)) {
      res.status(400).json({ success: false, error: 'Invalid role specified' });
      return;
    }

    await admin.auth().setCustomUserClaims(targetUid, { role: newRole });

    await db().collection('users').doc(targetUid).set({
      role: newRole,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    await db().collection('activity_logs').add({
      action: 'USER_ROLE_MUTATION',
      actorId: req.user?.uid,
      metadata: { targetUid, newRole, updatedBy: req.user?.uid },
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(200).json({ success: true, message: `Successfully updated target user role to ${newRole}` });
  } catch (err) { next(err); }
});

// 5. Enable / Disable User Account
router.patch('/users/:targetUid/status', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { targetUid } = req.params;
    const { status } = req.body as { status: 'active' | 'suspended' };
    if (status !== 'active' && status !== 'suspended') {
      res.status(400).json({ success: false, error: 'Invalid status' });
      return;
    }

    await admin.auth().updateUser(targetUid, { disabled: status === 'suspended' });
    await db().collection('users').doc(targetUid).set({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    await db().collection('activity_logs').add({
      action: 'USER_STATUS_UPDATED',
      actorId: req.user?.uid,
      metadata: { targetUid, status },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(200).json({ success: true, status });
  } catch (err) { next(err); }
});

// 6. Generate Password Reset Link
router.post('/users/:targetUid/reset-password', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { targetUid } = req.params;
    const authUser = await admin.auth().getUser(targetUid);
    if (!authUser.email) {
      res.status(400).json({ success: false, error: 'User does not have an email address' });
      return;
    }
    const resetLink = await admin.auth().generatePasswordResetLink(authUser.email);

    await db().collection('activity_logs').add({
      action: 'USER_PASSWORD_RESET_ISSUED',
      actorId: req.user?.uid,
      metadata: { targetUid, email: authUser.email },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(200).json({ success: true, resetLink });
  } catch (err) { next(err); }
});

export const adminRouter = router;
