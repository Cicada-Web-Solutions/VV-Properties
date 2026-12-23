/**
 * VV Properties — Safe, Idempotent Firestore Project Status Migration Script
 *
 * Migrates legacy `properties` documents to the four canonical project statuses:
 *   - "Available" / "active" / "ongoing"  -> availability_status: "Ongoing",   status: "active" (or "draft" if unpublished)
 *   - "Sold Out" / "Sold" / "Booked"      -> availability_status: "Sold Out",  status: "sold_out" (or "draft" if unpublished)
 *   - "Prelaunch" / "prelaunch"           -> availability_status: "Prelaunch", status: "active" (or "draft" if unpublished)
 *   - "Upcoming" / "upcoming"             -> availability_status: "Upcoming",  status: "active" (or "draft" if unpublished)
 *
 * Strictly preserves:
 *   - Document IDs
 *   - Cover image & gallery image references
 *   - Amenities, descriptions, pricing, location, videos, and metadata
 *   - Draft/published state (`is_published`)
 *   - Original `createdAt`, `created_at`, `updatedAt`, and `updated_at` timestamps
 *
 * Usage:
 *   node scripts/migrate-property-statuses.mjs --dry-run
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/migrate-property-statuses.mjs
 *   NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/migrate-property-statuses.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { initializeApp, deleteApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDocs,
  getFirestore,
  updateDoc,
} from "firebase/firestore";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const env = { ...process.env };
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .forEach((line) => {
        const match = line.match(/^([^#=]+)=(.*)$/);
        if (match) {
          const key = match[1].trim();
          const val = match[2].trim().replace(/^["']|["']$/g, "");
          if (!env[key]) env[key] = val;
        }
      });
  }
  return env;
}

export function normalizeAvailabilityStatus(raw, fallbackStatus) {
  const canonical = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (canonical === "ongoing" || canonical === "available" || canonical === "active") {
    return "Ongoing";
  }
  if (
    canonical === "sold_out" ||
    canonical === "sold" ||
    canonical === "booked" ||
    canonical === "inactive"
  ) {
    return "Sold Out";
  }
  if (canonical === "prelaunch" || canonical === "pre_launch") {
    return "Prelaunch";
  }
  if (canonical === "upcoming") {
    return "Upcoming";
  }

  if (fallbackStatus !== undefined) {
    const fb = String(fallbackStatus ?? "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    if (fb === "sold_out" || fb === "sold" || fb === "booked" || fb === "inactive") {
      return "Sold Out";
    }
    if (fb === "prelaunch" || fb === "pre_launch") {
      return "Prelaunch";
    }
    if (fb === "upcoming") {
      return "Upcoming";
    }
  }

  return "Ongoing";
}

export function computeMigratedStatusFields(data) {
  const rawStatus = String(data.status ?? "").trim().toLowerCase();
  const isPublished =
    typeof data.is_published === "boolean"
      ? data.is_published
      : rawStatus !== "draft";

  let availability;
  if (
    data.availability_status !== undefined &&
    data.availability_status !== null &&
    String(data.availability_status).trim() !== ""
  ) {
    const rawAvail = String(data.availability_status).trim().toLowerCase();
    if (
      rawAvail === "available" &&
      (rawStatus === "sold_out" || rawStatus === "sold")
    ) {
      availability = "Sold Out";
    } else {
      availability = normalizeAvailabilityStatus(
        data.availability_status,
        data.status
      );
    }
  } else {
    availability = normalizeAvailabilityStatus(data.status);
  }

  const nextStatus = !isPublished
    ? "draft"
    : availability === "Sold Out"
    ? "sold_out"
    : "active";

  const needsUpdate =
    data.availability_status !== availability || data.status !== nextStatus;

  return {
    availability_status: availability,
    status: nextStatus,
    is_published: isPublished,
    needsUpdate,
  };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const env = loadEnvLocal();

  const useEmulator =
    String(env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR || "").toLowerCase() === "true";
  const emuHost = env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST || "127.0.0.1";

  const app = initializeApp(
    {
      apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo-vv-emulator-api-key",
      authDomain:
        env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "v-v-properties.firebaseapp.com",
      projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "v-v-properties",
      storageBucket:
        env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
        "v-v-properties.firebasestorage.app",
      appId: env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:000000000000:web:migrate",
    },
    `vv-status-migration-${Date.now()}`
  );

  try {
    const auth = getAuth(app);
    const db = getFirestore(app);

    if (useEmulator) {
      connectAuthEmulator(auth, `http://${emuHost}:9099`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(db, emuHost, 8080);
    }

    const adminEmail = env.ADMIN_EMAIL;
    const adminPassword = env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to authenticate as an admin before inspecting/migrating all Firestore property documents."
      );
    }

    await signInWithEmailAndPassword(auth, adminEmail, adminPassword);

    const snap = await getDocs(collection(db, "properties"));
    console.log(
      `Inspecting ${snap.size} property document(s) in project "${app.options.projectId}" (${
        dryRun ? "DRY RUN" : "LIVE WRITE"
      })...`
    );

    let migratedCount = 0;
    let skippedCount = 0;

    for (const d of snap.docs) {
      const data = d.data();
      const plan = computeMigratedStatusFields(data);

      if (!plan.needsUpdate) {
        skippedCount++;
        console.log(
          `  [SKIP] ${d.id} ("${data.title || ""}") already canonical: availability_status="${data.availability_status}", status="${data.status}", is_published=${plan.is_published}`
        );
        continue;
      }

      console.log(
        `  [${dryRun ? "PLAN" : "MIGRATE"}] ${d.id} ("${data.title || ""}"): availability_status "${data.availability_status ?? ""}" -> "${plan.availability_status}", status "${data.status ?? ""}" -> "${plan.status}" (is_published=${plan.is_published})`
      );

      if (!dryRun) {
        // Touch ONLY status fields so IDs, images, timestamps, and all other fields remain untouched
        await updateDoc(doc(db, "properties", d.id), {
          availability_status: plan.availability_status,
          status: plan.status,
        });
      }
      migratedCount++;
    }

    console.log(
      `\nDone. Inspected: ${snap.size}, ${
        dryRun ? "Planned updates" : "Migrated"
      }: ${migratedCount}, Already canonical: ${skippedCount}.`
    );
  } finally {
    await deleteApp(app).catch(() => null);
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isDirectRun) {
  main().catch((err) => {
    console.error("Migration failed:", err?.message || err);
    process.exit(1);
  });
}
