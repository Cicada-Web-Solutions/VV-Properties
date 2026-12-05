'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { canAccessDivision, type DivisionKey } from '@/lib/rbac';
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export function ProtectedRoute({
  division,
  children,
}: {
  division?: DivisionKey;
  children: React.ReactNode;
}) {
  const { firebaseUser, role, loading, configured } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && configured && !firebaseUser) {
      router.replace('/login');
    }
  }, [loading, configured, firebaseUser, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#3478C8] border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (configured && !firebaseUser) {
    return null;
  }

  if (configured && division && !canAccessDivision(role, division)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Access Restricted</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Your current role does not have permission to view this division.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#3478C8] px-4 py-2 text-sm font-medium text-white hover:bg-[#2863A8]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
