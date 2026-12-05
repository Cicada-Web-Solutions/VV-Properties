import * as functions from 'firebase-functions';
import admin from 'firebase-admin';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler';
import { propertiesRouter } from './controllers/properties';
import { enquiriesRouter } from './controllers/enquiries';
import { operationsRouter } from './controllers/operations';
import { adminRouter } from './controllers/admin';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

// Route Mounting
app.use('/properties', propertiesRouter);
app.use('/enquiries', enquiriesRouter);
app.use('/operations', operationsRouter);
app.use('/admin', adminRouter);

// Basic health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: 'development'
  });
});

app.use(errorHandler);

export const api = functions.https.onRequest(app);
