"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase/config";
import {
  hasPreviewAdminSession,
  isPreviewModeAllowed,
  verifyAdminRole,
} from "@/lib/firebase/auth";
import { firebaseRepo } from "@/lib/firebase/repository";
import type {
  AdminRole,
  BlogPost,
  Enquiry,
  Property,
  Reel,
  SiteCopy,
  SiteSettings,
  SupportTicket,
  Testimonial,
} from "@/types/database";

interface LoadedAdminState {
  adminEmail: string;
  adminRole: AdminRole;
  properties: Property[];
  reels: Reel[];
  enquiries: Enquiry[];
  testimonials: Testimonial[];
  blogs: BlogPost[];
  tickets: SupportTicket[];
  settings: SiteSettings;
  siteCopy: SiteCopy;
  mode: "live" | "preview";
  permissionDenied?: boolean;
}

export default function AdminPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadedAdminState | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDashboard = async (email: string, role: AdminRole) => {
      try {
        const data = await firebaseRepo.fetchAllAdminData();
        if (!active) return;
        setState({
          adminEmail: email,
          adminRole: role,
          properties: data.properties,
          reels: data.reels,
          enquiries: data.enquiries,
          testimonials: data.testimonials,
          blogs: data.blogs,
          tickets: data.tickets,
          settings: data.settings,
          siteCopy: data.siteCopy,
          mode: data.mode,
          permissionDenied: data.permissionDenied,
        });
      } finally {
        if (active) setChecking(false);
      }
    };

    if (!isFirebaseConfigured) {
      if (!isPreviewModeAllowed() || !hasPreviewAdminSession()) {
        router.replace("/admin/login");
        return;
      }
      void loadDashboard("Preview Admin (Local Sync)", "super_admin");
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
        await signOut(auth).catch(() => null);
        if (active) {
          router.replace("/admin/login?reason=unauthorized");
        }
        return;
      }
      await loadDashboard(user.email || "admin@vvproperties.in", role);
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
      adminRole={state.adminRole}
      mode={state.mode}
      initialPermissionDenied={Boolean(state.permissionDenied)}
      initialProperties={state.properties}
      initialReels={state.reels}
      initialEnquiries={state.enquiries}
      initialTestimonials={state.testimonials}
      initialBlogs={state.blogs}
      initialTickets={state.tickets}
      initialSettings={state.settings}
      initialSiteCopy={state.siteCopy}
    />
  );
}
