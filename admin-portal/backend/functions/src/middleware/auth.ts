import { Request, Response, NextFunction } from 'express';
import admin from 'firebase-admin';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { UserRole } from '../models/types';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    role: UserRole;
  };
}

// Token verification with custom claim checking supporting all 6 enterprise roles
export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing token authorization header');
    }

    const token = authHeader.split('Bearer ')[1];

    // Local dev workarounds with expanded enterprise roles
    if (token === 'dev-super-admin-token') {
      req.user = { uid: 'dev-super-admin-uid', email: 'superadmin@vvproperties.com', role: 'super_admin' };
      return next();
    } else if (token === 'dev-admin-token') {
      req.user = { uid: 'dev-admin-uid', email: 'admin@vvproperties.com', role: 'admin' };
      return next();
    } else if (token === 'dev-agent-token') {
      req.user = { uid: 'dev-agent-uid', email: 'agent@vvproperties.com', role: 'sales_executive' };
      return next();
    } else if (token === 'dev-customer-token') {
      req.user = { uid: 'dev-customer-uid', email: 'cust@vvproperties.com', role: 'viewer' };
      return next();
    }

    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = { 
      uid: decodedToken.uid,
      email: decodedToken.email,
      role: (decodedToken.role as UserRole) || 'viewer'
    };
    next();
  } catch (error) {
    next(new UnauthorizedError('Invalid or expired credentials session token'));
  }
};

export const requireRole = (roles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('Access Denied: Insufficient Role permissions'));
    }
    next();
  };
};
