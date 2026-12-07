"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Flame,
  Loader2,
  Lock,
} from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  getFirebaseServices,
  getMissingFirebaseEnvVars,
  isFirebaseConfigured,
  isProductionBuild,
} from "@/lib/firebase/config";
import {
  isPreviewModeAllowed,
  setPreviewAdminSession,
  signInAdminWithFirebase,
  verifyAdminRole,
} from "@/lib/firebase/auth";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");
  const configured = isFirebaseConfigured;
  const previewAllowed = isPreviewModeAllowed();
  const missingEnvVars = getMissingFirebaseEnvVars();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    reason === "unauthorized"
      ? "Access denied. Your account is deactivated or does not have an active admin role in Firestore users/{uid}."
      : null
  );

  useEffect(() => {
    if (!configured) return;
    const { auth } = getFirebaseServices();
    if (!auth) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const role = await verifyAdminRole(user);
      if (role) {
        const nextPath = searchParams.get("redirect") || "/admin";
        router.replace(nextPath);
      } else {
        await signOut(auth).catch(() => null);
      }
    });
    return () => unsub();
  }, [configured, router, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError(
        isProductionBuild
          ? `Firebase is not configured for production. Missing environment variables in Vercel: ${missingEnvVars.join(
              ", "
            )}`
          : "Firebase environment keys are not configured yet. Add NEXT_PUBLIC_FIREBASE_* to .env.local or open Admin Preview Mode below."
      );
      return;
    }

    setLoading(true);
    try {
      await signInAdminWithFirebase(email, password);
      const nextPath = searchParams.get("redirect") || "/admin";
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message.replace(/^Firebase:\s*/i, "")
          : "Authentication failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEnterPreviewMode = () => {
    if (!previewAllowed) return;
    setPreviewAdminSession(true);
    const nextPath = searchParams.get("redirect") || "/admin";
    router.push(nextPath);
  };

  return (
    <div className="min-h-screen bg-[#090D12] text-white flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-[#38BDF8] mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to V.V Properties</span>
        </Link>

        <div className="rounded-[28px] bg-[#121821] border border-white/15 p-7 sm:p-9 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-xl bg-white p-1.5 flex items-center justify-center">
              <Image
                src="/assets/logo.png"
                alt="V.V Properties"
                width={42}
                height={42}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#38BDF8] flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5" />
                <span>Firebase Admin Portal</span>
              </p>
              <h1 className="text-2xl font-medium tracking-[-0.02em]">
                Admin Sign In
              </h1>
            </div>
          </div>

          {!configured && (
            <div className="mb-6 rounded-2xl bg-[#38BDF8]/10 border border-[#38BDF8]/30 p-4 text-sm text-[#E0F2FE] space-y-3">
              <div>
                <p className="font-semibold text-[#38BDF8] mb-1">
                  {isProductionBuild
                    ? "Firebase Configuration Missing in Vercel"
                    : "Firebase Keys Pending (.env.local)"}
                </p>
                <p className="text-xs leading-relaxed text-white/80">
                  {isProductionBuild ? (
                    <>
                      Configure these environment variables in Vercel Project
                      Settings and redeploy:{" "}
                      <code>{missingEnvVars.join(", ")}</code>.
                    </>
                  ) : (
                    <>
                      Add <code>NEXT_PUBLIC_FIREBASE_*</code> keys from your
                      Firebase project console into <code>.env.local</code> for
                      live authentication and cloud persistence.
                    </>
                  )}
                </p>
              </div>
              {previewAllowed && (
                <button
                  type="button"
                  onClick={handleEnterPreviewMode}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white py-2.5 px-4 text-xs font-semibold transition-colors"
                >
                  <span>Open Admin Portal (Local Dev Preview)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-2xl bg-red-500/10 border border-red-500/35 p-3.5 text-sm text-red-200 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-white/70 mb-1.5"
              >
                Firebase Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vvproperties.in"
                className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-[15px] text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-white/70 mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-[15px] text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#090D12] hover:bg-[#38BDF8] py-3.5 text-[15px] font-medium transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in with Firebase...</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Sign In with Firebase</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090D12] flex items-center justify-center text-white">
          Loading Firebase Admin Portal...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
