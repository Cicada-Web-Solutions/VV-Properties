import { Router, Response, NextFunction } from 'express';
import admin from 'firebase-admin';
import { AuthenticatedRequest } from '../middleware/auth';
import { validateSchema } from '../middleware/schemaValidator';
import { EnquirySchema } from '../models/schemas';

const router = Router();

router.post(
  '/',
  validateSchema(EnquirySchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const db = admin.firestore();
      const enquiryData = {
        ...req.body,
        status: 'new',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('enquiries').add(enquiryData);
      res.status(201).json({
        success: true,
        data: { enquiryId: docRef.id, ...enquiryData }
      });
    } catch (error) {
      next(error);
    }
  }
);

export const enquiriesRouter = router;
