'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { firebaseUser, loading, configured } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!configured || firebaseUser) {
      router.replace('/dashboard');
    } else {
      router.replace('/login');
    }
  }, [loading, configured, firebaseUser, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#3478C8] border-t-transparent" />
    </div>
  );
}
