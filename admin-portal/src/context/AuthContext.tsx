'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { getFirebaseServices } from '@/lib/firebase/config';
import { demoStore } from '@/lib/demo/demoStore';
import type { UserProfile, UserRole } from '@/types/models';

export type PortalMode = 'live' | 'demo';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  role: UserRole | undefined;
  mode: PortalMode;
  loading: boolean;
  configured: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateMyProfile: (updates: { displayName?: string; phone?: string }) => Promise<void>;
  setDemoRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const VALID_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'property_manager',
  'sales_executive',
  'content_manager',
  'viewer',
];

function normalizeRole(raw: unknown): UserRole {
  if (typeof raw === 'string' && VALID_ROLES.includes(raw as UserRole)) {
    return raw as UserRole;
  }
  return 'viewer';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { auth, db, configured } = getFirebaseServices();
  const mode: PortalMode = configured ? 'live' : 'demo';

  const loadUserProfile = useCallback(
    async (user: User) => {
      const tokenResult = await user.getIdTokenResult();
      const claimRole = tokenResult.claims?.role;

      let firestoreData: Partial<UserProfile> = {};
      if (db) {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            firestoreData = snap.data() as Partial<UserProfile>;
          }
        } catch {
          // If Firestore rules restrict or doc doesn't exist yet, fall back to token claims
        }
      }

      const resolvedRole = normalizeRole(claimRole || firestoreData.role || 'super_admin');

      setProfile({
        userId: user.uid,
        email: user.email || firestoreData.email || '',
        phone: firestoreData.phone || user.phoneNumber || '',
        displayName:
          firestoreData.displayName || user.displayName || user.email?.split('@')[0] || 'User',
        role: resolvedRole,
        status: firestoreData.status || 'active',
        photoURL: firestoreData.photoURL || user.photoURL || '',
        department: firestoreData.department || '',
        createdAt: firestoreData.createdAt,
        updatedAt: firestoreData.updatedAt,
      });
    },
    [db]
  );

  useEffect(() => {
    if (!configured || !auth) {
      // DEMO MODE: hydrate local preview profile from demoStore (never claims to be Firebase Auth)
      const syncDemoProfile = () => {
        const demoRole = demoStore.getDemoRole();
        setProfile({
          userId: `demo-${demoRole}`,
          email: `${demoRole}.demo@example.com`,
          phone: '+91 90000 00000',
          displayName: `Demo Preview (${demoRole.replace(/_/g, ' ')})`,
          role: demoRole,
          status: 'active',
          department: 'Demo Mode Preview',
        });
      };
      syncDemoProfile();
      const unsubDemo = demoStore.subscribe(syncDemoProfile);
      setLoading(false);
      return () => unsubDemo();
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setError(null);
      if (user) {
        try {
          await loadUserProfile(user);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to load user profile');
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth, configured, loadUserProfile]);

  const signIn = async (email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured. Add NEXT_PUBLIC_FIREBASE_* variables.');
    }
    setError(null);
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signOut = async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await loadUserProfile(firebaseUser);
    }
  };

  const updateMyProfile = async (updates: { displayName?: string; phone?: string }) => {
    if (!configured) {
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      return;
    }
    if (!firebaseUser) throw new Error('Not authenticated');
    if (updates.displayName) {
      await updateProfile(firebaseUser, { displayName: updates.displayName });
    }
    if (db) {
      await setDoc(
        doc(db, 'users', firebaseUser.uid),
        {
          ...updates,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => {});
    }
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const setDemoRole = (nextRole: UserRole) => {
    if (configured) return; // Disabled in Live Mode
    demoStore.setDemoRole(nextRole);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role: profile?.role,
        mode,
        loading,
        configured,
        error,
        signIn,
        signOut,
        refreshProfile,
        updateMyProfile,
        setDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
