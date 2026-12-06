import {
  getIdTokenResult,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "./config";

export const ADMIN_PREVIEW_SESSION_KEY = "vv_admin_preview_session";

const ALLOWED_STAFF_ROLES = new Set([
  "super_admin",
  "admin",
  "property_manager",
  "sales_executive",
  "content_manager",
]);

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

export async function verifyAdminRole(user: User): Promise<string | null> {
  try {
    const tokenResult = await getIdTokenResult(user);
    const claimRole = tokenResult.claims?.role;
    if (typeof claimRole === "string" && ALLOWED_STAFF_ROLES.has(claimRole)) {
      return claimRole;
    }

    const { db } = getFirebaseServices();
    if (!db) return null;
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      const docRole = String(data.role || "");
      if (ALLOWED_STAFF_ROLES.has(docRole) && data.isActive !== false) {
        return docRole;
      }
    }
    return null;
  } catch {
    return null;
  }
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

  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const role = await verifyAdminRole(cred.user);

  if (!role) {
    await signOut(auth);
    throw new Error(
      "This Firebase account does not have admin privileges. Assign an admin or staff role via Firebase custom claims or users/{uid}."
    );
  }

  return { user: cred.user, role };
}

export async function signOutAdmin(): Promise<void> {
  setPreviewAdminSession(false);
  if (!isFirebaseConfigured) return;
  const { auth } = getFirebaseServices();
  if (auth) {
    await signOut(auth);
  }
}
