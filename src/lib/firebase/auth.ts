import {
  getIdTokenResult,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";
import { adminLogs } from "./logs";

export const ADMIN_PREVIEW_SESSION_KEY = "vv_admin_preview_session";

export function hasPreviewAdminSession(): boolean {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(ADMIN_PREVIEW_SESSION_KEY) === "1";
}

export function setPreviewAdminSession(active: boolean): void {
  if (typeof window === "undefined") return;
  if (active) {
    window.sessionStorage.setItem(ADMIN_PREVIEW_SESSION_KEY, "1");
  } else {
    window.sessionStorage.removeItem(ADMIN_PREVIEW_SESSION_KEY);
  }
}

/**
 * Because public sign-up is disabled and accounts are provisioned exclusively
 * in Firebase Console Authentication, every valid Firebase user is an active
 * Super Admin unless explicitly deactivated via users/{uid}.isActive === false.
 */
export async function verifyAdminRole(user: User): Promise<string | null> {
  if (!user || !user.uid) return null;

  try {
    const { db } = getFirebaseServices();
    if (db) {
      const userDoc = await getDoc(doc(db, "users", user.uid)).catch(
        () => null
      );
      if (userDoc?.exists()) {
        const data = userDoc.data();
        if (data.isActive === false) return null;
        if (typeof data.role === "string" && data.role) {
          return data.role;
        }
      }
    }

    const tokenResult = await getIdTokenResult(user).catch(() => null);
    const claimRole = tokenResult?.claims?.role;
    if (typeof claimRole === "string" && claimRole) {
      return claimRole;
    }
  } catch {
    // Fallback cleanly to super_admin when Firestore rules are not readable yet
  }

  return "super_admin";
}

export async function signInAdminWithFirebase(
  email: string,
  password: string
): Promise<{ user: User; role: string }> {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Firebase environment keys are not configured yet. Add NEXT_PUBLIC_FIREBASE_* to .env.local or use Admin Preview Mode."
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
    throw err;
  }

  const role = await verifyAdminRole(cred.user);
  if (!role) {
    await signOut(auth);
    throw new Error("This administrator account has been deactivated.");
  }

  void adminLogs.append(
    "ADMIN_LOGIN",
    `Signed into Admin Portal (${role})`,
    cred.user.email || cred.user.uid
  );

  return { user: cred.user, role };
}

export async function signOutAdmin(): Promise<void> {
  const { auth } = getFirebaseServices();
  const currentEmail = auth?.currentUser?.email;
  if (currentEmail) {
    void adminLogs.append("ADMIN_LOGOUT", "Signed out of Admin Portal", currentEmail);
  }
  setPreviewAdminSession(false);
  if (!isFirebaseConfigured) return;
  if (auth) {
    await signOut(auth);
  }
}
