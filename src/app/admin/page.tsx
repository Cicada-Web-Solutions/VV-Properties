import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/demo-data";
import type { Property } from "@/types/database";

async function AdminLoader() {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [propsRes, reelsRes, enqRes, settingsRes] = await Promise.all([
    admin.supabase
      .from("properties")
      .select("*, property_images(*)")
      .order("created_at", { ascending: false }),
    admin.supabase
      .from("reels")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false }),
    admin.supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false }),
    admin.supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const properties: Property[] = (propsRes.data ?? []).map((row) => ({
    ...row,
    images: Array.isArray(row.property_images)
      ? [...row.property_images].sort((a, b) => a.display_order - b.display_order)
      : [],
  }));

  return (
    <AdminDashboardClient
      adminEmail={admin.profile.email}
      initialProperties={properties}
      initialReels={reelsRes.data ?? []}
      initialEnquiries={enqRes.data ?? []}
      initialSettings={{ ...DEFAULT_SITE_SETTINGS, ...(settingsRes.data ?? {}) }}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090D12] text-white flex items-center justify-center">
          Loading Admin Dashboard...
        </div>
      }
    >
      <AdminLoader />
    </Suspense>
  );
}
