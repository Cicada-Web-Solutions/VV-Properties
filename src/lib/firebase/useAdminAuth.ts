"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import {
  hasPreviewAdminSession,
  isPreviewModeAllowed,
  verifyAdminRole,
} from "./auth";
import type { AdminRole } from "@/types/database";

export function useAdminAuthGuard() {
  const router = useRouter();
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    if (!isFirebaseConfigured) {
      if (!isPreviewModeAllowed() || !hasPreviewAdminSession()) {
        router.replace("/admin/login");
        return;
      }
      const id = window.requestAnimationFrame(() => {
        if (!active) return;
        setAdminEmail("Preview Admin (Local Sync)");
        setAdminRole("super_admin");
        setChecking(false);
      });
      return () => {
        active = false;
        window.cancelAnimationFrame(id);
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
      if (!active) return;
      setAdminEmail(user.email || "admin@vvproperties.in");
      setAdminRole(role);
      setChecking(false);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [router]);

  return { adminEmail, adminRole, checking, isConfigured: isFirebaseConfigured };
}
