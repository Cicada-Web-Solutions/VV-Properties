import {
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  type Auth,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from "firebase/firestore";
import {
  connectStorageEmulator,
  getStorage,
  type FirebaseStorage,
} from "firebase/storage";
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  type Analytics,
} from "firebase/analytics";

function cleanEnv(value: string | undefined): string {
  return (value ?? "").trim();
}

export const firebaseConfig = {
  apiKey: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
  authDomain: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
  ),
  appId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  measurementId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID),
};

export function getMissingFirebaseEnvVars(): string[] {
  const missing: string[] = [];
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes("your-")) {
    missing.push("NEXT_PUBLIC_FIREBASE_API_KEY");
  }
  if (!firebaseConfig.authDomain) {
    missing.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
  }
  if (!firebaseConfig.projectId) {
    missing.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  }
  if (!firebaseConfig.storageBucket) {
    missing.push("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET");
  }
  if (!firebaseConfig.appId) {
    missing.push("NEXT_PUBLIC_FIREBASE_APP_ID");
  }
  return missing;
}

export const isFirebaseConfigured = getMissingFirebaseEnvVars().length === 0;

export const isProductionBuild = process.env.NODE_ENV === "production";

export const isFirebaseEmulatorEnabled =
  cleanEnv(process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR) === "true" &&
  process.env.VERCEL !== "1";

export const FIREBASE_EMULATOR_HOST =
  cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST) || "127.0.0.1";

export const API_BASE_URL = cleanEnv(process.env.NEXT_PUBLIC_API_BASE_URL);

export function getCanonicalSiteUrl(): string {
  const explicit = cleanEnv(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) {
    // Guard against localhost leaking into Vercel production/preview environments
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(
      explicit
    );
    if (!isLocalhost || !process.env.VERCEL) {
      return explicit.replace(/\/+$/, "");
    }
  }
  const vercelProd = cleanEnv(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  const vercelPreview = cleanEnv(process.env.VERCEL_URL);
  if (vercelPreview) {
    return `https://${vercelPreview.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "https://vvproperties.in";
}

// Track which exact SDK service instances have been connected to local emulators
// (WeakSet never leaks SDK instances across Next.js react-server vs node Route Handler graphs).
const globalForEmulatorTracking = globalThis as typeof globalThis & {
  __vvFirebaseEmulatorConnected?: WeakSet<object>;
};

function getConnectedSet(): WeakSet<object> {
  if (!globalForEmulatorTracking.__vvFirebaseEmulatorConnected) {
    globalForEmulatorTracking.__vvFirebaseEmulatorConnected = new WeakSet();
  }
  return globalForEmulatorTracking.__vvFirebaseEmulatorConnected;
}

// Module-scoped singletons ensure every Next.js bundle graph (RSC, Route Handler,
// and Client Browser) always uses a Firestore/Auth/Storage instance matching its
// own imported Firebase SDK classes.
let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let cachedStorage: FirebaseStorage | null = null;
let cachedAnalytics: Analytics | null = null;

export function getFirebaseServices(): {
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  storage: FirebaseStorage | null;
  configured: boolean;
} {
  if (!isFirebaseConfigured) {
    return {
      app: null,
      auth: null,
      db: null,
      storage: null,
      configured: false,
    };
  }

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    cachedAuth = getAuth(cachedApp);
    cachedDb = getFirestore(cachedApp);
    cachedStorage = getStorage(cachedApp);
  }

  if (isFirebaseEmulatorEnabled) {
    const connected = getConnectedSet();
    if (cachedAuth && !connected.has(cachedAuth)) {
      try {
        connectAuthEmulator(
          cachedAuth,
          `http://${FIREBASE_EMULATOR_HOST}:9099`,
          { disableWarnings: true }
        );
      } catch {
        // Ignore if already connected during HMR
      }
      connected.add(cachedAuth);
    }
    if (cachedDb && !connected.has(cachedDb)) {
      try {
        connectFirestoreEmulator(cachedDb, FIREBASE_EMULATOR_HOST, 8080);
      } catch {
        // Ignore if already connected during HMR
      }
      connected.add(cachedDb);
    }
    if (cachedStorage && !connected.has(cachedStorage)) {
      try {
        connectStorageEmulator(cachedStorage, FIREBASE_EMULATOR_HOST, 9199);
      } catch {
        // Ignore if already connected during HMR
      }
      connected.add(cachedStorage);
    }
  }

  return {
    app: cachedApp,
    auth: cachedAuth,
    db: cachedDb,
    storage: cachedStorage,
    configured: true,
  };
}

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (
    typeof window === "undefined" ||
    !isFirebaseConfigured ||
    isFirebaseEmulatorEnabled
  ) {
    return null;
  }
  if (!firebaseConfig.measurementId) return null;

  if (cachedAnalytics) return cachedAnalytics;

  try {
    const supported = await isAnalyticsSupported();
    if (!supported) return null;
    const { app: firebaseApp } = getFirebaseServices();
    if (!firebaseApp) return null;
    cachedAnalytics = getAnalytics(firebaseApp);
    return cachedAnalytics;
  } catch {
    return null;
  }
}
