'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

export default function LoginPage() {
  const { signIn, firebaseUser, configured, loading } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && firebaseUser) {
      router.replace('/dashboard');
    }
  }, [loading, firebaseUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      router.replace('/dashboard');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message.replace('Firebase: ', '')
          : 'Invalid credentials. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F5F7FA] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          {/* Header */}
          <div className="flex items-center gap-3.5">
            <div className="relative h-11 w-11 overflow-hidden rounded-xl border border-slate-200 bg-[#101722]">
              <Image src="/logo.jpg" alt="V.V Properties" fill className="object-cover" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-[#101722]">
                V.V Properties
              </h1>
              <p className="text-xs font-medium text-[#3478C8]">Admin &amp; Operations Portal</p>
            </div>
          </div>

          <p className="mt-5 text-sm text-slate-600">
            Sign in with your Firebase enterprise account to manage properties, enquiries, operations, and analytics.
          </p>

          {!configured && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-semibold">Firebase not configured</p>
                <p className="mt-0.5 text-amber-800">
                  Set <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code> in{' '}
                  <code className="font-mono">.env.local</code>, or preview the portal layout directly.
                </p>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-[#2863A8] hover:underline cursor-pointer"
                >
                  Open Portal Preview <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@vvproperties.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3478C8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3478C8] focus:outline-none"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={!configured}
              className="w-full"
            >
              Sign In to Portal
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">
          Protected by Firebase Authentication &amp; Role-Based Access Control
        </p>
      </div>
    </div>
  );
}
