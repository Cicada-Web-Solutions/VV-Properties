"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase/config";
import { hasPreviewAdminSession, verifyAdminRole } from "@/lib/firebase/auth";
import { firebaseRepo } from "@/lib/firebase/repository";
import type { Enquiry, Property, Reel, SiteSettings } from "@/types/database";

interface LoadedAdminState {
  adminEmail: string;
  properties: Property[];
  reels: Reel[];
  enquiries: Enquiry[];
  settings: SiteSettings;
  mode: "live" | "preview";
  permissionDenied?: boolean;
}

export default function AdminPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadedAdminState | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDashboard = async (email: string) => {
      try {
        const data = await firebaseRepo.fetchAllAdminData();
        if (!active) return;
        setState({
          adminEmail: email,
          properties: data.properties,
          reels: data.reels,
          enquiries: data.enquiries,
          settings: data.settings,
          mode: data.mode,
          permissionDenied: data.permissionDenied,
        });
      } finally {
        if (active) setChecking(false);
      }
    };

    if (!isFirebaseConfigured) {
      if (!hasPreviewAdminSession()) {
        router.replace("/admin/login");
        return;
      }
      loadDashboard("Preview Admin (Local Sync)");
      return () => {
        active = false;
      };
    }

    const { auth } = getFirebaseServices();
    if (!auth) {
      router.replace("/admin/login");
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        router.replace("/admin/login");
        return;
      }
      const role = await verifyAdminRole(user);
      if (!role) {
        router.replace("/admin/login?reason=unauthorized");
        return;
      }
      await loadDashboard(user.email || "admin@vvproperties.in");
    });

    return () => {
      active = false;
      unsub();
    };
  }, [router]);

  if (checking || !state) {
    return (
      <div className="min-h-screen bg-[#090D12] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-[#38BDF8]" />
        <p className="text-sm text-white/75">Loading Firebase Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      adminEmail={state.adminEmail}
      mode={state.mode}
      initialPermissionDenied={Boolean(state.permissionDenied)}
      initialProperties={state.properties}
      initialReels={state.reels}
      initialEnquiries={state.enquiries}
      initialSettings={state.settings}
    />
  );
}
