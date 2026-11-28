"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    reason === "unauthorized"
      ? "Your account does not have admin privileges. Set profiles.role = 'admin' in Supabase."
      : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError(
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        setError(signInError?.message || "Invalid login credentials.");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.role !== "admin") {
        await supabase.auth.signOut();
        setError("This account is not authorized for the Admin Dashboard.");
        return;
      }

      const nextPath = searchParams.get("redirect") || "/admin";
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Unexpected authentication error. Please try again.");
    } finally {
      setLoading(false);
    }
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
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#38BDF8]">
                Protected Portal
              </p>
              <h1 className="text-2xl font-medium tracking-[-0.02em]">
                Admin Sign In
              </h1>
            </div>
          </div>

          {!configured && (
            <div className="mb-6 rounded-2xl bg-[#38BDF8]/10 border border-[#38BDF8]/30 p-4 text-sm text-[#E0F2FE]">
              <p className="font-semibold text-[#38BDF8] mb-1">
                Supabase Setup Required
              </p>
              <p className="text-xs leading-relaxed text-white/80">
                Configure <code>.env.local</code> with your Supabase project URL
                and keys, run{" "}
                <code>supabase/migrations/001_initial_schema.sql</code>, and
                promote your admin user in <code>public.profiles</code>. See{" "}
                <code>supabase/README.md</code> for step-by-step instructions.
              </p>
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
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white py-3.5 text-[15px] font-medium transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Sign In to Dashboard</span>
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
          Loading Admin Portal...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
