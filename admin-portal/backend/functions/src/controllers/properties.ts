import { Router, Response, NextFunction } from 'express';
import admin from 'firebase-admin';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { validateSchema } from '../middleware/schemaValidator';
import { PropertySchema } from '../models/schemas';

const router = Router();

// Create Property
router.post(
  '/',
  requireAuth,
  requireRole(['super_admin', 'admin', 'property_manager', 'content_manager']),
  validateSchema(PropertySchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const db = admin.firestore();
      const propertyData = {
        ...req.body,
        viewsCount: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('properties').add(propertyData);

      // Trigger category aggregate update manually for fast REST interaction
      const catRef = db.collection('categories').doc(propertyData.categoryId);
      await db.runTransaction(async (transaction) => {
        const catDoc = await transaction.get(catRef);
        if (catDoc.exists) {
          const currentCount = catDoc.data()?.propertyCount || 0;
          transaction.update(catRef, { propertyCount: currentCount + 1 });
        }
      });

      res.status(201).json({
        success: true,
        data: { propertyId: docRef.id, ...propertyData }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get All Active Properties with filtering & pagination
router.get(
  '/',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const db = admin.firestore();
      const { limit = '10', lastId, categoryId } = req.query;

      let query: admin.firestore.Query = db.collection('properties')
        .where('status', '==', 'active');

      if (categoryId) {
        query = query.where('categoryId', '==', categoryId);
      }

      query = query.orderBy('createdAt', 'desc').limit(parseInt(limit as string, 10));

      if (lastId) {
        const lastDoc = await db.collection('properties').doc(lastId as string).get();
        if (lastDoc.exists) {
          query = query.startAfter(lastDoc);
        }
      }

      const snapshot = await query.get();
      const list = snapshot.docs.map(doc => ({ propertyId: doc.id, ...doc.data() }));

      res.status(200).json({
        success: true,
        count: list.length,
        data: list
      });
    } catch (error) {
      next(error);
    }
  }
);

export const propertiesRouter = router;
