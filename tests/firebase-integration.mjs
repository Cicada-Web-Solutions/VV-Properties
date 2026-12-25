/**
 * VV Properties — Automated Firebase Integration & Security Rules Test Suite
 *
 * Runs strictly against the local Firebase Emulator Suite (Auth:9099,
 * Firestore:8080, Storage:9199). NEVER touches the production Firebase project.
 *
 * Usage:
 *   npx firebase-tools emulators:exec --only auth,firestore,storage --project v-v-properties "node tests/firebase-integration.mjs"
 */

import assert from "node:assert/strict";
import { initializeApp, deleteApp, getApps } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  connectStorageEmulator,
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from "firebase/storage";

const PROJECT_ID = "v-v-properties";
const AUTH_EMU = "http://127.0.0.1:9099";
const FIRESTORE_EMU = "http://127.0.0.1:8080";
const PRIMARY_ADMIN_UID = "gP6ikMC5DiejRrAsnPlm1F8ZhUn2";

const EMU_CONFIG = {
  apiKey: "demo-vv-emulator-api-key",
  authDomain: `${PROJECT_ID}.firebaseapp.com`,
  projectId: PROJECT_ID,
  storageBucket: `${PROJECT_ID}.firebasestorage.app`,
  appId: "1:000000000000:web:emulator",
};

const results = [];

async function runTest(name, fn) {
  const start = Date.now();
  try {
    await fn();
    const ms = Date.now() - start;
    results.push({ name, status: "PASSED", ms });
    console.log(`  [PASS] ${name} (${ms}ms)`);
  } catch (err) {
    const ms = Date.now() - start;
    results.push({ name, status: "FAILED", ms, error: String(err?.message || err) });
    console.error(`  [FAIL] ${name} (${ms}ms):`, err?.message || err);
  }
}

async function expectPermissionDenied(promise, label) {
  try {
    await promise;
    assert.fail(`Expected permission-denied for: ${label}, but operation succeeded!`);
  } catch (err) {
    const code = String(err?.code || err?.message || "").toLowerCase();
    assert.ok(
      code.includes("permission-denied") ||
        code.includes("unauthorized") ||
        code.includes("missing or insufficient permissions"),
      `Expected permission-denied/unauthorized for ${label}, got: ${err?.code || err?.message}`
    );
  }
}

async function clearEmulators() {
  const fsRes = await fetch(
    `${FIRESTORE_EMU}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: "DELETE" }
  );
  assert.ok(fsRes.ok, `Failed to clear Firestore emulator: ${fsRes.status}`);

  const authRes = await fetch(
    `${AUTH_EMU}/emulator/v1/projects/${PROJECT_ID}/accounts`,
    { method: "DELETE" }
  );
  assert.ok(authRes.ok, `Failed to clear Auth emulator: ${authRes.status}`);
}

/**
 * Seeds a Firestore document using the Firestore Emulator's owner bypass header
 * (works ONLY in local emulator, never in production).
 */
async function seedEmulatorDoc(docPath, fields) {
  const url = `${FIRESTORE_EMU}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${docPath}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer owner",
    },
    body: JSON.stringify({ fields }),
  });
  const text = await res.text();
  assert.ok(res.ok, `Failed to seed ${docPath}: ${res.status} ${text}`);
}

/**
 * Creates an Auth user with an exact UID in the Auth Emulator.
 */
async function createAuthUserWithExactUid(uid, email, password) {
  const url = `${AUTH_EMU}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer owner",
    },
    body: JSON.stringify({
      localId: uid,
      email,
      password,
      emailVerified: true,
    }),
  });
  const data = await res.json();
  assert.ok(res.ok, `Failed to create exact-UID user ${uid}: ${JSON.stringify(data)}`);
  return data;
}

function createClient(name) {
  const app = initializeApp(EMU_CONFIG, name);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);
  connectAuthEmulator(auth, AUTH_EMU, { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  return { app, auth, db, storage };
}

async function main() {
  console.log("\n=== VV Properties Firebase Emulator Integration & Security Tests ===\n");

  // Guard: verify local emulators are reachable before running anything
  const health = await fetch(`${FIRESTORE_EMU}/`).catch(() => null);
  assert.ok(health, "Firestore emulator is not reachable on 127.0.0.1:8080");

  await clearEmulators();

  const pub = createClient("public-client");
  const adminClient = createClient("admin-client");
  const attackerClient = createClient("attacker-client");

  let superAdminUid = "";
  let regularAdminUid = "";
  let disabledAdminUid = "";

  // 1. Firebase initialization & singleton check
  await runTest("Firebase initializes cleanly without duplicate default app errors", async () => {
    assert.ok(getApps().length >= 3);
    assert.equal(pub.app.options.projectId, PROJECT_ID);
    assert.ok(pub.db && pub.auth && pub.storage);
  });

  // 2. Seed Auth accounts + Firestore role docs
  await runTest("Seed Super Admin, Regular Admin, and Deactivated Admin accounts in Emulator", async () => {
    const sa = await createUserWithEmailAndPassword(
      adminClient.auth,
      "superadmin@vvproperties.test",
      "StrongPass123!"
    );
    superAdminUid = sa.user.uid;
    await seedEmulatorDoc(`users/${superAdminUid}`, {
      email: { stringValue: "superadmin@vvproperties.test" },
      displayName: { stringValue: "Super Admin" },
      role: { stringValue: "super_admin" },
      isActive: { booleanValue: true },
    });

    const ra = await createUserWithEmailAndPassword(
      adminClient.auth,
      "editor@vvproperties.test",
      "StrongPass123!"
    );
    regularAdminUid = ra.user.uid;
    await seedEmulatorDoc(`users/${regularAdminUid}`, {
      email: { stringValue: "editor@vvproperties.test" },
      displayName: { stringValue: "Regular Admin" },
      role: { stringValue: "admin" },
      isActive: { booleanValue: true },
    });

    const da = await createUserWithEmailAndPassword(
      adminClient.auth,
      "suspended@vvproperties.test",
      "StrongPass123!"
    );
    disabledAdminUid = da.user.uid;
    await seedEmulatorDoc(`users/${disabledAdminUid}`, {
      email: { stringValue: "suspended@vvproperties.test" },
      displayName: { stringValue: "Suspended Admin" },
      role: { stringValue: "super_admin" },
      isActive: { booleanValue: false },
    });

    await signOut(adminClient.auth);
  });

  // 3. Super Admin CRUD: Properties (Ongoing, Prelaunch, Upcoming, Sold Out, Draft)
  let ongoingPropId = "";
  let prelaunchPropId = "";
  let upcomingPropId = "";
  let soldOutPropId = "";
  let draftPropId = "";

  await runTest("Super Admin creates Ongoing, Prelaunch, Upcoming, Sold Out, and Draft properties", async () => {
    await signInWithEmailAndPassword(
      adminClient.auth,
      "superadmin@vvproperties.test",
      "StrongPass123!"
    );

    const makeProp = (overrides) => ({
      title: "Test Property",
      slug: "test-property",
      short_description: "Short summary",
      description: "Detailed description for integration testing.",
      property_type: "Residential Plot",
      location: "Saravanampatti, Coimbatore",
      price: 5500000,
      price_label: "₹55 Lakhs",
      price_on_request: false,
      availability_status: "Ongoing",
      is_featured: true,
      is_published: true,
      status: "active",
      amenities: ["Blacktop Roads", "24/7 Security"],
      nearby_landmarks: ["IT Park - 5 mins"],
      cover_image_url: "/api/media/test-cover-1",
      images: [
        {
          id: "img-1",
          property_id: "pending",
          image_url: "/api/media/test-cover-1",
          alt_text: "Cover",
          is_cover: true,
          display_order: 0,
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    });

    ongoingPropId = (
      await addDoc(
        collection(adminClient.db, "properties"),
        makeProp({ title: "Green Meadows", slug: "green-meadows" })
      )
    ).id;

    prelaunchPropId = (
      await addDoc(
        collection(adminClient.db, "properties"),
        makeProp({
          title: "Prelaunch Villa Enclave",
          slug: "prelaunch-villa-enclave",
          availability_status: "Prelaunch",
          status: "active",
          is_published: true,
        })
      )
    ).id;

    upcomingPropId = (
      await addDoc(
        collection(adminClient.db, "properties"),
        makeProp({
          title: "Upcoming Foothills Plots",
          slug: "upcoming-foothills-plots",
          availability_status: "Upcoming",
          status: "active",
          is_published: true,
        })
      )
    ).id;

    soldOutPropId = (
      await addDoc(
        collection(adminClient.db, "properties"),
        makeProp({
          title: "Sold Out Enclave",
          slug: "sold-out-enclave",
          availability_status: "Sold Out",
          status: "sold_out",
          is_published: true,
        })
      )
    ).id;

    draftPropId = (
      await addDoc(
        collection(adminClient.db, "properties"),
        makeProp({
          title: "Hidden Draft Plot",
          slug: "hidden-draft-plot",
          availability_status: "Ongoing",
          is_published: false,
          status: "draft",
        })
      )
    ).id;

    assert.ok(
      ongoingPropId &&
        prelaunchPropId &&
        upcomingPropId &&
        soldOutPropId &&
        draftPropId
    );
  });

  // 4. Public visitor reads Published active properties (Ongoing + Prelaunch + Upcoming), blocked from Sold Out, Drafts & Private Collections
  await runTest("Public visitor reads Ongoing, Prelaunch, Upcoming and is DENIED Sold Out and Drafts", async () => {
    const pubSnap = await getDocs(
      query(
        collection(pub.db, "properties"),
        where("status", "==", "active"),
        where("is_published", "==", true)
      )
    );
    const ids = pubSnap.docs.map((d) => d.id);
    assert.equal(
      pubSnap.size,
      3,
      "Public should see Ongoing + Prelaunch + Upcoming only"
    );
    assert.ok(ids.includes(ongoingPropId));
    assert.ok(ids.includes(prelaunchPropId));
    assert.ok(ids.includes(upcomingPropId));
    assert.ok(!ids.includes(soldOutPropId), "Sold Out must NOT appear in public query");
    assert.ok(!ids.includes(draftPropId), "Draft must NOT appear in public query");

    await expectPermissionDenied(
      getDoc(doc(pub.db, "properties", soldOutPropId)),
      "public direct get on Sold Out property"
    );
    await expectPermissionDenied(
      getDoc(doc(pub.db, "properties", draftPropId)),
      "public direct get on Draft property"
    );
    await expectPermissionDenied(
      getDocs(
        query(collection(pub.db, "properties"), where("is_published", "==", true))
      ),
      "public is_published-only query without status == active"
    );
    await expectPermissionDenied(
      getDocs(collection(pub.db, "properties")),
      "public unfiltered list on properties"
    );
    await expectPermissionDenied(
      getDocs(collection(pub.db, "enquiries")),
      "public read enquiries"
    );
    await expectPermissionDenied(
      getDocs(collection(pub.db, "users")),
      "public read users"
    );
    await expectPermissionDenied(
      getDocs(collection(pub.db, "activity_logs")),
      "public read activity_logs"
    );

    // Admin still reads ALL 5 properties including Sold Out & Draft
    const adminSnap = await getDocs(collection(adminClient.db, "properties"));
    assert.equal(adminSnap.size, 5, "Admin should see all 5 properties");
  });

  // 5. Public visitor enquiry submission validation
  let enquiryId = "";
  await runTest("Public visitor submits valid enquiry; invalid/tampered enquiries are rejected by rules", async () => {
    const created = await addDoc(collection(pub.db, "enquiries"), {
      name: "Karthik Buyer",
      phone: "+91 9876543210",
      email: "karthik@example.com",
      message: "Interested in Green Meadows plots",
      status: "new",
      internal_notes: "",
      source_page: "/properties/green-meadows",
      createdAt: serverTimestamp(),
    });
    enquiryId = created.id;
    assert.ok(enquiryId);

    // Reject enquiry with injected internal_notes
    await expectPermissionDenied(
      addDoc(collection(pub.db, "enquiries"), {
        name: "Bad Actor",
        phone: "9876543210",
        status: "new",
        internal_notes: "Injected admin note",
      }),
      "public enquiry with non-empty internal_notes"
    );

    // Reject enquiry with forged status
    await expectPermissionDenied(
      addDoc(collection(pub.db, "enquiries"), {
        name: "Bad Actor",
        phone: "9876543210",
        status: "Closed",
        internal_notes: "",
      }),
      "public enquiry with forged status"
    );

    // Reject enquiry with too-short phone
    await expectPermissionDenied(
      addDoc(collection(pub.db, "enquiries"), {
        name: "Bad Actor",
        phone: "123",
        status: "new",
        internal_notes: "",
      }),
      "public enquiry with invalid phone"
    );
  });

  // 6. CRITICAL SECURITY TEST: Anonymous self-registered Firebase Auth attacker has ZERO admin access
  await runTest("Anonymous self-registered Firebase Auth attacker is DENIED all admin access & self-promotion", async () => {
    const attackerCred = await createUserWithEmailAndPassword(
      attackerClient.auth,
      "attacker@evil.test",
      "EvilPass123!"
    );

    await expectPermissionDenied(
      setDoc(doc(attackerClient.db, "users", attackerCred.user.uid), {
        email: "attacker@evil.test",
        role: "super_admin",
        isActive: true,
      }),
      "attacker self-creating super_admin user doc"
    );
    await expectPermissionDenied(
      getDoc(doc(attackerClient.db, "properties", draftPropId)),
      "attacker reading draft property"
    );
    await expectPermissionDenied(
      addDoc(collection(attackerClient.db, "properties"), {
        title: "Hacked Property",
        is_published: true,
      }),
      "attacker creating property"
    );
    await expectPermissionDenied(
      getDocs(collection(attackerClient.db, "enquiries")),
      "attacker reading customer enquiries"
    );
    await expectPermissionDenied(
      addDoc(collection(attackerClient.db, "media_library"), {
        dataUrl: "data:image/webp;base64,AA==",
        mimeType: "image/webp",
      }),
      "attacker uploading to media_library"
    );
    await expectPermissionDenied(
      uploadBytes(
        ref(attackerClient.storage, "properties/hack/test.png"),
        new Uint8Array([137, 80, 78, 71]),
        { contentType: "image/png" }
      ),
      "attacker uploading to Firebase Storage"
    );

    await signOut(attackerClient.auth);
  });

  // 7. Deactivated / suspended admin account is denied everywhere
  await runTest("Deactivated admin account (isActive: false) is DENIED all admin reads/writes", async () => {
    await signInWithEmailAndPassword(
      attackerClient.auth,
      "suspended@vvproperties.test",
      "StrongPass123!"
    );

    await expectPermissionDenied(
      getDoc(doc(attackerClient.db, "properties", draftPropId)),
      "suspended admin reading draft"
    );
    await expectPermissionDenied(
      updateDoc(doc(attackerClient.db, "properties", ongoingPropId), {
        title: "Tampered",
      }),
      "suspended admin updating property"
    );
    await expectPermissionDenied(
      getDocs(collection(attackerClient.db, "enquiries")),
      "suspended admin reading enquiries"
    );
    await expectPermissionDenied(
      updateDoc(doc(attackerClient.db, "users", disabledAdminUid), {
        isActive: true,
      }),
      "suspended admin reactivating self"
    );

    await signOut(attackerClient.auth);
  });

  // 8. Regular admin RBAC boundaries (can manage content, CANNOT escalate role or create accounts)
  await runTest("Regular admin can manage content/enquiries but CANNOT self-escalate to super_admin", async () => {
    await signInWithEmailAndPassword(
      attackerClient.auth,
      "editor@vvproperties.test",
      "StrongPass123!"
    );

    // Allowed: update own displayName keeping role & isActive identical
    await updateDoc(doc(attackerClient.db, "users", regularAdminUid), {
      displayName: "Updated Editor Name",
      role: "admin",
      isActive: true,
    });

    // Denied: escalate own role to super_admin
    await expectPermissionDenied(
      updateDoc(doc(attackerClient.db, "users", regularAdminUid), {
        role: "super_admin",
        isActive: true,
      }),
      "regular admin escalating own role to super_admin"
    );

    // Denied: create another user doc
    await expectPermissionDenied(
      setDoc(doc(attackerClient.db, "users", "new-rogue-uid"), {
        email: "rogue@vvproperties.test",
        role: "super_admin",
        isActive: true,
      }),
      "regular admin creating new admin account"
    );

    // Allowed: update enquiry status & notes
    await updateDoc(doc(attackerClient.db, "enquiries", enquiryId), {
      status: "Contacted",
      internal_notes: "Called buyer, scheduled site visit",
    });

    await signOut(attackerClient.auth);
  });

  // 9. Verified Primary Admin Bootstrap Safety (gP6ikMC5DiejRrAsnPlm1F8ZhUn2)
  await runTest("Primary admin UID (gP6ikMC5DiejRrAsnPlm1F8ZhUn2) can safely bootstrap users/{uid} without lockout", async () => {
    await createAuthUserWithExactUid(
      PRIMARY_ADMIN_UID,
      "primary-owner@vvproperties.test",
      "OwnerPass123!"
    );

    await signInWithEmailAndPassword(
      attackerClient.auth,
      "primary-owner@vvproperties.test",
      "OwnerPass123!"
    );

    // Without users/{PRIMARY_ADMIN_UID} existing yet, bootstrap allows creating own super_admin doc
    await setDoc(doc(attackerClient.db, "users", PRIMARY_ADMIN_UID), {
      email: "primary-owner@vvproperties.test",
      displayName: "Primary Owner",
      role: "super_admin",
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const snap = await getDoc(doc(attackerClient.db, "users", PRIMARY_ADMIN_UID));
    assert.ok(snap.exists());
    assert.equal(snap.data().role, "super_admin");
    assert.equal(snap.data().isActive, true);

    await signOut(attackerClient.auth);
  });

  // 10. Hero Banners, Testimonials, Activity Logs, Property Edit/Delete sync
  await runTest("Admin manages Hero Banners, Testimonials, Property edits/deletes, and Public reads sync cleanly", async () => {
    // Re-verify Super Admin session
    await signInWithEmailAndPassword(
      adminClient.auth,
      "superadmin@vvproperties.test",
      "StrongPass123!"
    );

    // Update Hero Banners in system_settings/global
    await setDoc(doc(adminClient.db, "system_settings", "global"), {
      business_name: "V.V Properties",
      hero_images: ["/api/media/banner-1", "/images/hero-villa.jpg"],
      hero_banners: [
        { id: "b1", image_url: "/api/media/banner-1", is_active: true, display_order: 0 },
        { id: "b2", image_url: "/images/hero-villa.jpg", is_active: true, display_order: 1 },
        { id: "b3", image_url: "/images/plot-layout.jpg", is_active: false, display_order: 2 },
      ],
      hero_slide_delay_ms: 4000,
    });
    const pubSettings = await getDoc(doc(pub.db, "system_settings", "global"));
    assert.ok(pubSettings.exists());
    assert.equal(pubSettings.data().hero_images[0], "/api/media/banner-1");

    // Create published + hidden testimonials
    const pubTestiId = (
      await addDoc(collection(adminClient.db, "testimonials"), {
        author_name: "Priya Sundaram",
        author_role: "Villa Buyer",
        location: "Saravanampatti",
        quote: "Transparent process from site visit to registration.",
        rating: 5,
        avatar_url: null,
        is_published: true,
        status: "published",
        display_order: 0,
      })
    ).id;
    const hiddenTestiId = (
      await addDoc(collection(adminClient.db, "testimonials"), {
        author_name: "Hidden Reviewer",
        author_role: "Draft",
        location: "Coimbatore",
        quote: "Not yet approved for homepage display.",
        rating: 5,
        avatar_url: null,
        is_published: false,
        status: "hidden",
        display_order: 1,
      })
    ).id;

    const pubTestiSnap = await getDocs(
      query(collection(pub.db, "testimonials"), where("is_published", "==", true))
    );
    assert.equal(pubTestiSnap.size, 1);
    assert.equal(pubTestiSnap.docs[0].id, pubTestiId);
    await expectPermissionDenied(
      getDoc(doc(pub.db, "testimonials", hiddenTestiId)),
      "public reading hidden testimonial"
    );

    // Transition Ongoing -> Sold Out -> verify hidden publicly -> Prelaunch -> Upcoming -> Ongoing -> delete
    await updateDoc(doc(adminClient.db, "properties", ongoingPropId), {
      title: "Green Meadows Phase 2",
      price: 6200000,
      price_label: "₹62 Lakhs",
      availability_status: "Sold Out",
      status: "sold_out",
    });
    await expectPermissionDenied(
      getDoc(doc(pub.db, "properties", ongoingPropId)),
      "public direct get after property marked Sold Out"
    );
    const adminSoldDoc = await getDoc(doc(adminClient.db, "properties", ongoingPropId));
    assert.equal(adminSoldDoc.data().availability_status, "Sold Out");
    assert.equal(adminSoldDoc.data().is_published, true);

    // Re-open as Prelaunch -> public sees Prelaunch immediately
    await updateDoc(doc(adminClient.db, "properties", ongoingPropId), {
      availability_status: "Prelaunch",
      status: "active",
    });
    const prelaunchPubDoc = await getDoc(doc(pub.db, "properties", ongoingPropId));
    assert.equal(prelaunchPubDoc.data().title, "Green Meadows Phase 2");
    assert.equal(prelaunchPubDoc.data().availability_status, "Prelaunch");

    // Transition to Upcoming -> public sees Upcoming immediately
    await updateDoc(doc(adminClient.db, "properties", ongoingPropId), {
      availability_status: "Upcoming",
      status: "active",
    });
    const upcomingPubDoc = await getDoc(doc(pub.db, "properties", ongoingPropId));
    assert.equal(upcomingPubDoc.data().availability_status, "Upcoming");

    await deleteDoc(doc(adminClient.db, "properties", ongoingPropId));
    const afterDelSnap = await getDocs(
      query(
        collection(pub.db, "properties"),
        where("status", "==", "active"),
        where("is_published", "==", true)
      )
    );
    assert.ok(!afterDelSnap.docs.some((d) => d.id === ongoingPropId));
  });

  // 10b. Safe, idempotent legacy status migration verification (Available -> Ongoing, Sold/Booked -> Sold Out)
  await runTest("Safe idempotent migration preserves all fields and timestamps while migrating legacy statuses", async () => {
    const { computeMigratedStatusFields } = await import(
      "../scripts/migrate-property-statuses.mjs"
    );
    const origCreated = "2026-06-01T10:00:00.000Z";
    const origUpdated = "2026-06-15T12:00:00.000Z";

    const legacyAvailRef = await addDoc(collection(adminClient.db, "properties"), {
      title: "Legacy Available Project",
      slug: "legacy-available-project",
      availability_status: "Available",
      status: "active",
      is_published: true,
      cover_image_url: "/images/plot-layout.jpg",
      images: [{ id: "leg-1", image_url: "/images/plot-layout.jpg", is_cover: true }],
      amenities: ["Blacktop Roads"],
      price: 4500000,
      location: "Vadavalli, Coimbatore",
      created_at: origCreated,
      updated_at: origUpdated,
    });

    const legacySoldRef = await addDoc(collection(adminClient.db, "properties"), {
      title: "Legacy Sold Project",
      slug: "legacy-sold-project",
      availability_status: "Sold",
      status: "sold",
      is_published: true,
      cover_image_url: "/images/villa-duplex.jpg",
      created_at: origCreated,
      updated_at: origUpdated,
    });

    const legacyDraftRef = await addDoc(collection(adminClient.db, "properties"), {
      title: "Legacy Draft Project",
      slug: "legacy-draft-project",
      availability_status: "Available",
      status: "draft",
      is_published: false,
      created_at: origCreated,
      updated_at: origUpdated,
    });

    for (const refDoc of [legacyAvailRef, legacySoldRef, legacyDraftRef]) {
      const snap = await getDoc(refDoc);
      const plan = computeMigratedStatusFields(snap.data());
      assert.equal(plan.needsUpdate, true);
      await updateDoc(refDoc, {
        availability_status: plan.availability_status,
        status: plan.status,
      });
    }

    // Verify migrated state + preserved timestamps/images/draft states
    const migratedAvail = (await getDoc(legacyAvailRef)).data();
    assert.equal(migratedAvail.availability_status, "Ongoing");
    assert.equal(migratedAvail.status, "active");
    assert.equal(migratedAvail.is_published, true);
    assert.equal(migratedAvail.cover_image_url, "/images/plot-layout.jpg");
    assert.deepEqual(migratedAvail.amenities, ["Blacktop Roads"]);
    assert.equal(migratedAvail.created_at, origCreated);
    assert.equal(migratedAvail.updated_at, origUpdated);

    const migratedSold = (await getDoc(legacySoldRef)).data();
    assert.equal(migratedSold.availability_status, "Sold Out");
    assert.equal(migratedSold.status, "sold_out");
    assert.equal(migratedSold.is_published, true);
    assert.equal(migratedSold.created_at, origCreated);
    assert.equal(migratedSold.updated_at, origUpdated);

    const migratedDraft = (await getDoc(legacyDraftRef)).data();
    assert.equal(migratedDraft.availability_status, "Ongoing");
    assert.equal(migratedDraft.status, "draft");
    assert.equal(migratedDraft.is_published, false);
    assert.equal(migratedDraft.created_at, origCreated);

    // Idempotency check: second pass requires 0 updates
    for (const refDoc of [legacyAvailRef, legacySoldRef, legacyDraftRef]) {
      const snap = await getDoc(refDoc);
      const plan2 = computeMigratedStatusFields(snap.data());
      assert.equal(plan2.needsUpdate, false, "Migration must be idempotent");
    }

    // Public visibility post-migration: migratedAvail visible, migratedSold & migratedDraft denied
    const pubAvail = await getDoc(doc(pub.db, "properties", legacyAvailRef.id));
    assert.ok(pubAvail.exists());
    await expectPermissionDenied(
      getDoc(doc(pub.db, "properties", legacySoldRef.id)),
      "public reading migrated Sold Out doc"
    );
    await expectPermissionDenied(
      getDoc(doc(pub.db, "properties", legacyDraftRef.id)),
      "public reading migrated Draft doc"
    );

    await Promise.all([
      deleteDoc(legacyAvailRef),
      deleteDoc(legacySoldRef),
      deleteDoc(legacyDraftRef),
    ]);
  });

  // 11. Media Library (Spark) + Firebase Storage Rules (Optional Blaze)
  await runTest("Spark media_library rules & Firebase Storage rules validate MIME/size and allow admin CRUD", async () => {
    // Valid Spark media_library doc
    const mediaRef = await addDoc(collection(adminClient.db, "media_library"), {
      dataUrl: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
      mimeType: "image/webp",
      fileName: "cover.webp",
      scope: "cover",
      sizeBytes: 42,
      uploadedBy: superAdminUid,
      createdAt: serverTimestamp(),
    });
    const pubMedia = await getDoc(doc(pub.db, "media_library", mediaRef.id));
    assert.ok(pubMedia.exists());
    await deleteDoc(mediaRef);

    // Oversized media_library doc rejected (> 950KB dataUrl)
    await expectPermissionDenied(
      addDoc(collection(adminClient.db, "media_library"), {
        dataUrl: "data:image/webp;base64," + "A".repeat(960000),
        mimeType: "image/webp",
        fileName: "huge.webp",
      }),
      "oversized media_library document"
    );

    // Firebase Storage valid PNG upload + downloadURL + delete
    const pngBytes = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
    ]);
    const stRef = ref(adminClient.storage, "properties/test-prop/sample.png");
    await uploadBytes(stRef, pngBytes, { contentType: "image/png" });
    const dlUrl = await getDownloadURL(stRef);
    assert.ok(dlUrl.includes("sample.png"));
    await deleteObject(stRef);

    // Firebase Storage rejects non-image text file on banners/
    await expectPermissionDenied(
      uploadBytes(
        ref(adminClient.storage, "banners/malicious.txt"),
        new Uint8Array([104, 101, 108, 108, 111]),
        { contentType: "text/plain" }
      ),
      "non-image upload to banners/"
    );
  });

  // Cleanup Firebase client instances
  await Promise.all([
    deleteApp(pub.app).catch(() => null),
    deleteApp(adminClient.app).catch(() => null),
    deleteApp(attackerClient.app).catch(() => null),
  ]);

  const passed = results.filter((r) => r.status === "PASSED").length;
  const failed = results.filter((r) => r.status === "FAILED").length;
  console.log(`\nSummary: ${passed} passed, ${failed} failed out of ${results.length} tests.\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal test runner error:", err);
  process.exit(1);
});
