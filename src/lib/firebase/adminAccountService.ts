import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  FIREBASE_EMULATOR_HOST,
  firebaseConfig,
  getFirebaseServices,
  isFirebaseConfigured,
  isFirebaseEmulatorEnabled,
} from "./config";
import { verifyAdminRoleDetailed } from "./auth";
import { adminLogs } from "./logs";
import { assertNoBlobUrl, cleanupUnusedMediaUrls } from "./storage";
import type { AdminRole, AdminTeamMember } from "@/types/database";

export interface AdminAccountProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: AdminRole;
  photoUrl: string;
  isActive: boolean;
  hasFirestoreDoc: boolean;
}

function toIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === "string") return val;
  if (typeof val === "object" && val !== null && "toDate" in val) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

export async function loadCurrentAdminProfile(): Promise<AdminAccountProfile | null> {
  if (!isFirebaseConfigured) {
    return {
      uid: "preview-admin",
      email: "admin1@vvproperties.in",
      displayName: "V.V Properties Admin",
      phone: "",
      role: "super_admin",
      photoUrl: "/assets/logo.png",
      isActive: true,
      hasFirestoreDoc: true,
    };
  }

  const { auth, db } = getFirebaseServices();
  const user = auth?.currentUser;
  if (!user) return null;

  let docData: Record<string, unknown> = {};
  let hasFirestoreDoc = false;
  if (db) {
    const snap = await getDoc(doc(db, "users", user.uid)).catch(() => null);
    if (snap?.exists()) {
      hasFirestoreDoc = true;
      docData = snap.data() as Record<string, unknown>;
    }
  }

  const verified = await verifyAdminRoleDetailed(user);
  const resolvedRole: AdminRole =
    verified?.role || (docData.role === "admin" ? "admin" : "super_admin");

  return {
    uid: user.uid,
    email: user.email || String(docData.email || ""),
    displayName:
      String(docData.displayName || user.displayName || "").trim() ||
      user.email?.split("@")[0] ||
      "Admin",
    phone: String(docData.phone || user.phoneNumber || ""),
    role: resolvedRole,
    photoUrl: String(docData.photoURL || user.photoURL || ""),
    isActive: docData.isActive !== false,
    hasFirestoreDoc,
  };
}

export async function ensureCurrentAdminUserDoc(): Promise<AdminAccountProfile> {
  if (!isFirebaseConfigured) {
    const preview = await loadCurrentAdminProfile();
    if (!preview) throw new Error("Not signed in.");
    return preview;
  }

  const { auth, db } = getFirebaseServices();
  const user = auth?.currentUser;
  if (!user || !db) throw new Error("Not signed in to Firebase.");

  const verified = await verifyAdminRoleDetailed(user);
  if (!verified) {
    throw new Error(
      "Current account does not have verified administrator privileges."
    );
  }

  const existing = await getDoc(doc(db, "users", user.uid)).catch(() => null);
  const existingData = existing?.exists() ? existing.data() : null;

  await setDoc(
    doc(db, "users", user.uid),
    {
      email: user.email || existingData?.email || "",
      displayName:
        existingData?.displayName ||
        user.displayName ||
        user.email?.split("@")[0] ||
        "V.V Properties Admin",
      phone: existingData?.phone || user.phoneNumber || "",
      role: existingData?.role || verified.role,
      photoURL: existingData?.photoURL || user.photoURL || "",
      isActive: true,
      createdAt: existingData?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await adminLogs.append(
    "ADMIN_DOC_VERIFIED",
    `Verified Firestore users/${user.uid} (${verified.role}, isActive: true)`
  );

  const reloaded = await loadCurrentAdminProfile();
  if (!reloaded) throw new Error("Unable to reload admin profile.");
  return reloaded;
}

export async function updateCurrentAdminProfile(input: {
  displayName: string;
  phone: string;
  role: AdminRole;
  photoUrl: string;
}): Promise<void> {
  assertNoBlobUrl(input.photoUrl, "Profile photo URL");

  if (!isFirebaseConfigured) {
    await adminLogs.append(
      "PROFILE_UPDATED",
      `Updated profile (${input.displayName})`
    );
    return;
  }

  const { auth, db } = getFirebaseServices();
  const user = auth?.currentUser;
  if (!user || !db) throw new Error("Not signed in to Firebase.");

  const verified = await verifyAdminRoleDetailed(user);
  if (!verified) {
    throw new Error("Unauthorized: administrator privileges required.");
  }

  const existingSnap = await getDoc(doc(db, "users", user.uid)).catch(
    () => null
  );
  const existingData = existingSnap?.exists() ? existingSnap.data() : null;
  const previousPhotoUrl =
    typeof existingData?.photoURL === "string" ? existingData.photoURL : "";

  // Regular admins cannot self-escalate their role; preserve existing role unless super_admin.
  const effectiveRole: AdminRole =
    verified.role === "super_admin" ? input.role : verified.role;

  const trimmedPhoto = input.photoUrl.trim();

  await updateProfile(user, {
    displayName: input.displayName.trim(),
    photoURL: trimmedPhoto || null,
  });

  if (existingSnap?.exists()) {
    await updateDoc(doc(db, "users", user.uid), {
      email: user.email || "",
      displayName: input.displayName.trim(),
      phone: input.phone.trim(),
      role: effectiveRole,
      photoURL: trimmedPhoto,
      isActive: existingData?.isActive !== false,
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(
      doc(db, "users", user.uid),
      {
        email: user.email || "",
        displayName: input.displayName.trim(),
        phone: input.phone.trim(),
        role: effectiveRole,
        photoURL: trimmedPhoto,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  if (previousPhotoUrl && previousPhotoUrl !== trimmedPhoto) {
    void cleanupUnusedMediaUrls([previousPhotoUrl]);
  }

  await adminLogs.append(
    "PROFILE_UPDATED",
    `Updated profile for ${user.email || user.uid} (role: ${effectiveRole})`
  );
}

export async function changeCurrentAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error("Password updates require live Firebase Authentication.");
  }

  const { auth } = getFirebaseServices();
  const user = auth?.currentUser;
  if (!user || !user.email) {
    throw new Error("Active Firebase email/password session required.");
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
  await adminLogs.append(
    "PASSWORD_UPDATED",
    `Updated password for ${user.email}`
  );
}

export async function sendAdminPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Password reset emails require live Firebase Authentication."
    );
  }
  const { auth } = getFirebaseServices();
  if (!auth) throw new Error("Firebase Authentication unavailable.");
  await sendPasswordResetEmail(auth, email.trim());
  await adminLogs.append(
    "PASSWORD_RESET_SENT",
    `Sent Firebase password reset email to ${email.trim()}`
  );
}

export async function listTeamAdminAccounts(): Promise<AdminTeamMember[]> {
  if (!isFirebaseConfigured) {
    return [
      {
        uid: "preview-admin",
        email: "admin1@vvproperties.in",
        displayName: "V.V Properties Admin",
        phone: "",
        role: "super_admin",
        photoUrl: "/assets/logo.png",
        isActive: true,
      },
    ];
  }

  const { db } = getFirebaseServices();
  if (!db) return [];

  const snap = await getDocs(collection(db, "users"));
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: String(data.email || ""),
        displayName: String(data.displayName || data.email || d.id),
        phone: String(data.phone || ""),
        role: (data.role === "super_admin" ? "super_admin" : "admin") as AdminRole,
        photoUrl: String(data.photoURL || ""),
        isActive: data.isActive !== false,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));
}

export async function updateTeamAdminAccount(
  targetUid: string,
  updates: { role?: AdminRole; isActive?: boolean }
): Promise<void> {
  if (!isFirebaseConfigured) return;

  const { auth, db } = getFirebaseServices();
  const currentUser = auth?.currentUser;
  if (!currentUser || !db) throw new Error("Not signed in to Firebase.");

  const verified = await verifyAdminRoleDetailed(currentUser);
  if (!verified || verified.role !== "super_admin") {
    throw new Error(
      "Only Super Admins can modify team account roles or active status."
    );
  }

  if (targetUid === currentUser.uid && updates.isActive === false) {
    throw new Error("You cannot suspend your own currently signed-in account.");
  }

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.role) payload.role = updates.role;
  if (typeof updates.isActive === "boolean") payload.isActive = updates.isActive;

  await updateDoc(doc(db, "users", targetUid), payload);
  await adminLogs.append(
    "TEAM_ACCOUNT_UPDATED",
    `Updated users/${targetUid} (${JSON.stringify(updates)})`
  );
}

export async function createNewAdminAccount(input: {
  email: string;
  password: string;
  displayName: string;
  phone: string;
  role: AdminRole;
}): Promise<string> {
  if (!isFirebaseConfigured) {
    throw new Error("Creating Firebase accounts requires live Firebase config.");
  }

  const { auth, db } = getFirebaseServices();
  if (!auth?.currentUser || !db) {
    throw new Error("Active administrator session required.");
  }

  const verified = await verifyAdminRoleDetailed(auth.currentUser);
  if (!verified || verified.role !== "super_admin") {
    throw new Error("Only Super Admins can create new administrator accounts.");
  }

  // Use a secondary Firebase App instance so creating an account never signs out
  // the currently authenticated administrator.
  const secondaryAppName = `admin-creator-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
  const secondaryAuth = getAuth(secondaryApp);
  if (isFirebaseEmulatorEnabled) {
    try {
      connectAuthEmulator(
        secondaryAuth,
        `http://${FIREBASE_EMULATOR_HOST}:9099`,
        { disableWarnings: true }
      );
    } catch {
      // Ignore if already connected
    }
  }

  let createdUser: Awaited<
    ReturnType<typeof createUserWithEmailAndPassword>
  >["user"] | null = null;

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      input.email.trim(),
      input.password
    );
    createdUser = cred.user;

    await updateProfile(cred.user, {
      displayName: input.displayName.trim(),
    });

    await setDoc(
      doc(db, "users", cred.user.uid),
      {
        email: input.email.trim(),
        displayName: input.displayName.trim(),
        phone: input.phone.trim(),
        role: input.role,
        photoURL: "",
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await signOut(secondaryAuth);
    await adminLogs.append(
      "ACCOUNT_CREATED",
      `Created Firebase admin account ${input.email.trim()} (role: ${input.role})`
    );
    return cred.user.uid;
  } catch (err) {
    // Roll back Auth user if Firestore role write failed to prevent orphaned accounts
    if (createdUser) {
      await deleteUser(createdUser).catch(() => null);
    }
    throw err;
  } finally {
    await deleteApp(secondaryApp).catch(() => null);
  }
}
