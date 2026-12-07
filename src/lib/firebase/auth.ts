import {
  getIdTokenResult,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  getFirebaseServices,
  isFirebaseConfigured,
  isProductionBuild,
} from "./config";
import { adminLogs } from "./logs";
import type { AdminRole } from "@/types/database";

export const ADMIN_PREVIEW_SESSION_KEY = "vv_admin_preview_session";

/**
 * Verified primary admin UIDs (all 3 equal-privilege super admins).
 * Used strictly as a one-time bootstrap safeguard if `users/{uid}` has not
 * yet been created so none of the 3 core admins can be locked out.
 */
export const PRIMARY_BOOTSTRAP_ADMIN_UIDS = [
  "gP6ikMC5DiejRrAsnPlm1F8ZhUn2", // cicadawebsolutions@gmail.com
  "KaXYB7MSmbZz8Ap8dXHg4Xf7he12", // paulvictor5233@gmail.com
  "NTdKVmHs3ihlNmpO2deLFo7QDGZ2", // sarnknth16@gmail.com
] as const;

export const PRIMARY_BOOTSTRAP_ADMIN_UID = PRIMARY_BOOTSTRAP_ADMIN_UIDS[0];

export function isPreviewModeAllowed(): boolean {
  return !isFirebaseConfigured && !isProductionBuild;
}

export function hasPreviewAdminSession(): boolean {
  if (!isPreviewModeAllowed()) return false;
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(ADMIN_PREVIEW_SESSION_KEY) === "1";
}

export function setPreviewAdminSession(active: boolean): void {
  if (typeof window === "undefined") return;
  if (active && isPreviewModeAllowed()) {
    window.sessionStorage.setItem(ADMIN_PREVIEW_SESSION_KEY, "1");
  } else {
    window.sessionStorage.removeItem(ADMIN_PREVIEW_SESSION_KEY);
  }
}

export interface AdminRoleVerification {
  role: AdminRole;
  hasUserDoc: boolean;
  isActive: boolean;
  source: "firestore_user_doc" | "custom_claim" | "primary_bootstrap";
}

function normalizeAdminRole(raw: unknown): AdminRole | null {
  if (raw === "super_admin") return "super_admin";
  if (raw === "admin") return "admin";
  return null;
}

/**
 * Strictly verifies that a Firebase Authentication user is an authorized,
 * active administrator (`super_admin` or `admin`).
 *
 * - Rejects deactivated accounts (`users/{uid}.isActive === false`).
 * - Rejects self-registered / unauthorized accounts with no `users/{uid}` admin
 *   record and no admin custom claim.
 * - Automatically bootstraps `users/{PRIMARY_BOOTSTRAP_ADMIN_UID}` once if the
 *   verified primary admin logs in before manually creating their user doc.
 */
export async function verifyAdminRoleDetailed(
  user: User
): Promise<AdminRoleVerification | null> {
  if (!user || !user.uid) return null;

  const { db } = getFirebaseServices();
  let userDocExists = false;
  let userDocData: Record<string, unknown> | null = null;

  if (db) {
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        userDocExists = true;
        userDocData = snap.data() as Record<string, unknown>;
      }
    } catch {
      // Fall through to custom claim check if rules block user doc read
    }
  }

  // Explicitly deactivated account is ALWAYS denied — even if cached token claims exist
  if (userDocExists && userDocData?.isActive === false) {
    return null;
  }

  // 1. Authoritative Firestore `users/{uid}` role
  if (userDocExists && userDocData) {
    const docRole = normalizeAdminRole(userDocData.role);
    if (docRole) {
      return {
        role: docRole,
        hasUserDoc: true,
        isActive: true,
        source: "firestore_user_doc",
      };
    }
    // User doc exists with a non-admin role -> deny
    return null;
  }

  // 2. Firebase Auth custom claims role
  try {
    const tokenResult = await getIdTokenResult(user);
    const claimRole = normalizeAdminRole(tokenResult?.claims?.role);
    if (claimRole) {
      return {
        role: claimRole,
        hasUserDoc: false,
        isActive: true,
        source: "custom_claim",
      };
    }
  } catch {
    // Ignore token claim lookup errors
  }

  // 3. One-time zero-lockout bootstrap ONLY for the 3 verified core admin UIDs
  if (
    (PRIMARY_BOOTSTRAP_ADMIN_UIDS as readonly string[]).includes(user.uid)
  ) {
    let bootstrappedDoc = false;
    if (db) {
      try {
        await setDoc(
          doc(db, "users", user.uid),
          {
            email: user.email || "",
            displayName:
              user.displayName ||
              user.email?.split("@")[0] ||
              "V.V Properties Super Admin",
            phone: user.phoneNumber || "",
            role: "super_admin",
            photoURL: user.photoURL || "",
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        bootstrappedDoc = true;
      } catch {
        // Admin still retains bootstrap access to view guidance in Settings
      }
    }
    return {
      role: "super_admin",
      hasUserDoc: bootstrappedDoc,
      isActive: true,
      source: bootstrappedDoc ? "firestore_user_doc" : "primary_bootstrap",
    };
  }

  return null;
}

export async function verifyAdminRole(user: User): Promise<AdminRole | null> {
  const details = await verifyAdminRoleDetailed(user);
  return details ? details.role : null;
}

export async function signInAdminWithFirebase(
  email: string,
  password: string
): Promise<{ user: User; role: AdminRole }> {
  if (!isFirebaseConfigured) {
    throw new Error(
      isProductionBuild
        ? "Firebase environment variables are missing in this deployment. Configure NEXT_PUBLIC_FIREBASE_* in Vercel Project Settings."
        : "Firebase environment keys are not configured yet. Add NEXT_PUBLIC_FIREBASE_* to .env.local or use local Admin Preview Mode."
    );
  }

  const { auth } = getFirebaseServices();
  if (!auth) {
    throw new Error("Firebase Authentication service unavailable.");
  }

  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/configuration-not-found") {
      throw new Error(
        "Firebase Authentication is not enabled yet in Firebase Console for this project. Open Firebase Console -> Build -> Authentication -> Get Started and enable Email/Password."
      );
    }
    if (
      code === "auth/invalid-credential" ||
      code === "auth/wrong-password" ||
      code === "auth/user-not-found"
    ) {
      throw new Error("Invalid admin email or password.");
    }
    if (code === "auth/user-disabled") {
      throw new Error("This administrator account has been disabled.");
    }
    if (code === "auth/too-many-requests") {
      throw new Error(
        "Too many failed sign-in attempts. Please wait a moment and try again."
      );
    }
    throw err;
  }

  const verified = await verifyAdminRoleDetailed(cred.user);
  if (!verified) {
    await signOut(auth).catch(() => null);
    throw new Error(
      "Access denied. This account is either deactivated or does not have an active administrator role in Firestore users/{uid}."
    );
  }

  void adminLogs.append(
    "ADMIN_LOGIN",
    `Signed into Admin Portal (${verified.role})`,
    cred.user.email || cred.user.uid
  );

  return { user: cred.user, role: verified.role };
}

export async function signOutAdmin(): Promise<void> {
  const { auth } = getFirebaseServices();
  const currentEmail = auth?.currentUser?.email;
  if (currentEmail) {
    await adminLogs
      .append("ADMIN_LOGOUT", "Signed out of Admin Portal", currentEmail)
      .catch(() => null);
  }
  setPreviewAdminSession(false);
  if (!isFirebaseConfigured) return;
  if (auth) {
    await signOut(auth);
  }
}
