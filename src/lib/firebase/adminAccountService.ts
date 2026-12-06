import { deleteApp, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  firebaseConfig,
  getFirebaseServices,
  isFirebaseConfigured,
} from "./config";
import { adminLogs } from "./logs";

export interface AdminAccountProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: "super_admin" | "admin";
  photoUrl: string;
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
    };
  }

  const { auth, db } = getFirebaseServices();
  const user = auth?.currentUser;
  if (!user) return null;

  let docData: Record<string, unknown> = {};
  if (db) {
    const snap = await getDoc(doc(db, "users", user.uid)).catch(() => null);
    if (snap?.exists()) {
      docData = snap.data() as Record<string, unknown>;
    }
  }

  return {
    uid: user.uid,
    email: user.email || String(docData.email || ""),
    displayName:
      String(docData.displayName || user.displayName || "").trim() ||
      user.email?.split("@")[0] ||
      "Admin",
    phone: String(docData.phone || user.phoneNumber || ""),
    role:
      docData.role === "admin" ? "admin" : "super_admin",
    photoUrl: String(docData.photoURL || user.photoURL || ""),
  };
}

export async function updateCurrentAdminProfile(input: {
  displayName: string;
  phone: string;
  role: "super_admin" | "admin";
  photoUrl: string;
}): Promise<void> {
  if (!isFirebaseConfigured) {
    await adminLogs.append("PROFILE_UPDATED", `Updated profile (${input.displayName})`);
    return;
  }

  const { auth, db } = getFirebaseServices();
  const user = auth?.currentUser;
  if (!user || !db) throw new Error("Not signed in to Firebase.");

  await updateProfile(user, {
    displayName: input.displayName.trim(),
    photoURL: input.photoUrl.trim() || null,
  });

  await setDoc(
    doc(db, "users", user.uid),
    {
      email: user.email || "",
      displayName: input.displayName.trim(),
      phone: input.phone.trim(),
      role: input.role,
      photoURL: input.photoUrl.trim(),
      isActive: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await adminLogs.append(
    "PROFILE_UPDATED",
    `Updated profile for ${user.email || user.uid} (role: ${input.role})`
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
  await adminLogs.append("PASSWORD_UPDATED", `Updated password for ${user.email}`);
}

export async function sendAdminPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error("Password reset emails require live Firebase Authentication.");
  }
  const { auth } = getFirebaseServices();
  if (!auth) throw new Error("Firebase Authentication unavailable.");
  await sendPasswordResetEmail(auth, email.trim());
  await adminLogs.append(
    "PASSWORD_RESET_SENT",
    `Sent Firebase password reset email to ${email.trim()}`
  );
}

export async function createNewAdminAccount(input: {
  email: string;
  password: string;
  displayName: string;
  phone: string;
  role: "super_admin" | "admin";
}): Promise<string> {
  if (!isFirebaseConfigured) {
    throw new Error("Creating Firebase accounts requires live Firebase config.");
  }

  const { db } = getFirebaseServices();
  if (!db) throw new Error("Cloud Firestore unavailable.");

  // Use a secondary Firebase App instance so creating an account never signs out
  // the currently authenticated administrator.
  const secondaryAppName = `admin-creator-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      input.email.trim(),
      input.password
    );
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
  } finally {
    await deleteApp(secondaryApp).catch(() => null);
  }
}
