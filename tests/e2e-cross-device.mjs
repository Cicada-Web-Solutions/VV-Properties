/**
 * VV Properties — Two-Browser-Context Cross-Device End-to-End Verification
 *
 * Tests the complete Admin -> Firebase -> Public Website workflow across two
 * genuinely isolated Playwright browser contexts (Device A: Desktop Admin,
 * Device B: Mobile Public Visitor — zero shared cookies/localStorage/IndexedDB)
 * running against local Firebase Emulators + Next.js server.
 *
 * NEVER touches production Firebase data.
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  try {
    return require("playwright-core");
  } catch {
    if (process.env.PW_CORE_PATH) {
      return require(process.env.PW_CORE_PATH);
    }
    throw new Error(
      "playwright-core not found. Set PW_CORE_PATH or install playwright-core."
    );
  }
}

const PROJECT_ID = "v-v-properties";
const AUTH_EMU = "http://127.0.0.1:9099";
const FIRESTORE_EMU = "http://127.0.0.1:8080";
const APP_PORT = 3099;
const BASE_URL = `http://127.0.0.1:${APP_PORT}`;

const ADMIN_EMAIL = "e2e-admin@vvproperties.test";
const ADMIN_PASS = "AdminE2EPass123!";

// Valid 1x1 colorful PNG bytes (base64 decoded) for realistic image upload tests
const SAMPLE_PNG_1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEklEQVR4nGP4z8AARwzEcBQAAGbCA/2uK8nPAAAAAElFTkSuQmCC",
  "base64"
);
const SAMPLE_PNG_2 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEklEQVR4nGNg+M/AQAQMxHAUAABnAwP9+5S+2QAAAABJRU5ErkJggg==",
  "base64"
);
const SAMPLE_PNG_3 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEklEQVR4nGP4z8DAQAQMyHAUAABnAgP9t1c4xwAAAABJRU5ErkJggg==",
  "base64"
);

const stepResults = [];

async function runStep(name, fn) {
  const start = Date.now();
  try {
    await fn();
    const ms = Date.now() - start;
    stepResults.push({ name, status: "PASSED", ms });
    console.log(`  [PASS] ${name} (${ms}ms)`);
  } catch (err) {
    const ms = Date.now() - start;
    stepResults.push({ name, status: "FAILED", ms, error: String(err?.message || err) });
    console.error(`  [FAIL] ${name} (${ms}ms):`, err?.message || err);
    throw err;
  }
}

async function seedEmulatorForE2E() {
  await fetch(
    `${FIRESTORE_EMU}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: "DELETE" }
  );
  await fetch(
    `${AUTH_EMU}/emulator/v1/projects/${PROJECT_ID}/accounts`,
    { method: "DELETE" }
  );

  // Create Super Admin account in Auth Emulator
  const authRes = await fetch(
    `${AUTH_EMU}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({
        email: ADMIN_EMAIL,
        password: ADMIN_PASS,
        displayName: "E2E Super Admin",
        emailVerified: true,
      }),
    }
  );
  const authJson = await authRes.json();
  assert.ok(authRes.ok && authJson.localId, `Auth seed failed: ${JSON.stringify(authJson)}`);

  // Seed users/{uid} with super_admin role
  const userRes = await fetch(
    `${FIRESTORE_EMU}/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${authJson.localId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({
        fields: {
          email: { stringValue: ADMIN_EMAIL },
          displayName: { stringValue: "E2E Super Admin" },
          phone: { stringValue: "+91 9842200000" },
          role: { stringValue: "super_admin" },
          photoURL: { stringValue: "" },
          isActive: { booleanValue: true },
        },
      }),
    }
  );
  assert.ok(userRes.ok, `Users seed failed: ${userRes.status}`);

  // Seed system_settings/global so live database mode is initialized
  const setRes = await fetch(
    `${FIRESTORE_EMU}/v1/projects/${PROJECT_ID}/databases/(default)/documents/system_settings/global`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({
        fields: {
          business_name: { stringValue: "V.V Properties" },
          logo_url: { stringValue: "/assets/logo.png" },
          whatsapp_number: { stringValue: "+91 9842200000" },
          phone: { stringValue: "+91 9842200000" },
          hero_slide_delay_ms: { integerValue: "4800" },
          hero_images: {
            arrayValue: {
              values: [{ stringValue: "/images/hero-villa.jpg" }],
            },
          },
        },
      }),
    }
  );
  assert.ok(setRes.ok, `Settings seed failed: ${setRes.status}`);
}

function startNextServer() {
  const isWin = process.platform === "win32";
  const nextBin = path.join(
    process.cwd(),
    "node_modules",
    ".bin",
    isWin ? "next.cmd" : "next"
  );
  const child = spawn(nextBin, ["dev", "-p", String(APP_PORT), "-H", "127.0.0.1"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NEXT_PUBLIC_USE_FIREBASE_EMULATOR: "true",
      NEXT_PUBLIC_FIREBASE_EMULATOR_HOST: "127.0.0.1",
      NEXT_PUBLIC_SITE_URL: BASE_URL,
      NEXT_PUBLIC_FIREBASE_USE_STORAGE: "false",
    },
    stdio: ["ignore", "pipe", "pipe"],
    shell: isWin,
  });

  child.stdout.on("data", (d) => {
    const s = d.toString();
    if (s.includes("Ready in") || s.includes("Error")) {
      process.stdout.write(`[next] ${s}`);
    }
  });
  child.stderr.on("data", (d) => {
    const s = d.toString();
    if (s.includes("Error") || s.includes("EADDRINUSE")) {
      process.stderr.write(`[next-err] ${s}`);
    }
  });

  return child;
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.status >= 200 && r.status < 500) return;
    } catch {
      // Wait and retry
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Next.js server did not become ready at ${url} within ${timeoutMs}ms`);
}

function writeTempFixtures() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vv-e2e-"));
  const files = {
    cover: path.join(dir, "cover-villa.png"),
    gallery1: path.join(dir, "gallery-1.png"),
    gallery2: path.join(dir, "gallery-2.png"),
    banner: path.join(dir, "hero-banner-new.png"),
    avatar: path.join(dir, "client-avatar.png"),
    invalidTxt: path.join(dir, "invalid-doc.txt"),
  };
  fs.writeFileSync(files.cover, SAMPLE_PNG_1);
  fs.writeFileSync(files.gallery1, SAMPLE_PNG_2);
  fs.writeFileSync(files.gallery2, SAMPLE_PNG_3);
  fs.writeFileSync(files.banner, SAMPLE_PNG_2);
  fs.writeFileSync(files.avatar, SAMPLE_PNG_3);
  fs.writeFileSync(files.invalidTxt, "not an image file");
  return { dir, files };
}

async function main() {
  console.log("\n=== VV Properties Two-Context Cross-Device E2E Verification ===\n");

  const health = await fetch(`${FIRESTORE_EMU}/`).catch(() => null);
  assert.ok(health, "Firebase Emulators must be running before starting E2E tests.");

  await seedEmulatorForE2E();
  const { dir: fixtureDir, files } = writeTempFixtures();
  const nextProc = startNextServer();

  const { chromium } = loadPlaywright();
  let browser;
  const pageErrors = [];
  const server5xx = [];

  try {
    await waitForServer(`${BASE_URL}/admin/login`);

    const chromePath =
      process.platform === "win32" &&
      fs.existsSync("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe")
        ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
        : undefined;

    browser = await chromium.launch({
      headless: true,
      executablePath: chromePath,
    });

    // TWO GENUINELY SEPARATE BROWSER CONTEXTS (zero shared cookies, localStorage, or IndexedDB)
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });

    // Skip preloader intro animation cleanly in UI-only sessionStorage for fast E2E runs
    await mobileCtx.addInitScript(() => {
      window.sessionStorage.setItem("vv_intro_seen", "1");
    });

    const pageA = await desktopCtx.newPage(); // Device A: Desktop Admin
    const pageB = await mobileCtx.newPage();  // Device B: Mobile Public Visitor

    pageA.on("pageerror", (e) => pageErrors.push(`Desktop: ${e.message}`));
    pageB.on("pageerror", (e) => pageErrors.push(`Mobile: ${e.message}`));
    pageA.on("response", (res) => {
      if (res.status() >= 500) server5xx.push(`Desktop ${res.status()} ${res.url()}`);
    });
    pageB.on("response", (res) => {
      if (res.status() >= 500) server5xx.push(`Mobile ${res.status()} ${res.url()}`);
    });

    // Auto-accept browser confirm() dialogs during automated delete tests
    pageA.on("dialog", async (dialog) => {
      await dialog.accept();
    });

    // STEP 1: Unauthenticated /admin redirect + Firebase Admin Login
    await runStep("Device A: Protected /admin redirects to /admin/login and authenticates Super Admin", async () => {
      await pageA.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded" });
      await pageA.waitForURL("**/admin/login**", { timeout: 15000 });

      await pageA.fill("#admin-email", ADMIN_EMAIL);
      await pageA.fill("#admin-password", ADMIN_PASS);
      await pageA.click('button[type="submit"]');
      await pageA.waitForURL((url) => url.pathname === "/admin", { timeout: 20000 });
      await pageA.getByRole("heading", { name: "Dashboard Overview" }).waitFor({ timeout: 20000 });
    });

    // STEP 2: Verify Settings Security Record check
    await runStep("Device A: Admin Settings verifies active users/{uid} security record", async () => {
      await pageA.getByRole("button", { name: "Settings" }).click();
      await pageA.getByText("Admin Security Record Verified").waitFor({ timeout: 15000 });
    });

    // STEP 3: Create Property 1 (Ongoing, Featured) + Property 2 (Prelaunch control project) with cover & gallery photos
    await runStep("Device A: Create Ongoing project (with cover/gallery) and verify all 4 status options in editor", async () => {
      await pageA.getByRole("button", { name: "Properties", exact: true }).click();
      await pageA.getByRole("button", { name: "New Property" }).click();
      await pageA.getByRole("heading", { name: "Add New Property" }).waitFor();

      const modal = pageA.locator("div.fixed form").first();

      // Verify the Project Status dropdown exposes EXACTLY the four required statuses
      const statusOptions = await modal
        .locator("#property-availability-status option")
        .allTextContents();
      assert.deepEqual(statusOptions, [
        "Ongoing",
        "Sold Out",
        "Prelaunch",
        "Upcoming",
      ]);

      await modal.locator("input").nth(0).fill("Emerald Gardens Phase 1");
      // Slug auto-fills as emerald-gardens-phase-1
      await modal.locator('input[placeholder*="Saravanampatti"]').fill("Saravanampatti, Coimbatore");
      await modal.locator('input[placeholder*="6500000"]').fill("8500000");
      await modal.locator('input[placeholder*="₹65 Lakhs"]').fill("₹85 Lakhs");
      await modal.locator("#property-availability-status").selectOption("Ongoing");
      await modal.locator("textarea").fill("DTCP approved residential plots with wide blacktop roads and 24/7 security.");
      await modal.getByLabel(/Featured Property/i).check();

      // Toggle a preset amenity chip
      await modal.getByRole("button", { name: /24\/7 Security/i }).click();

      // Verify invalid file type is cleanly rejected with an error banner (does not corrupt state)
      const fileInputs = modal.locator('input[type="file"]');
      await fileInputs.nth(0).setInputFiles(files.invalidTxt);
      await pageA.locator("div.fixed").getByText(/Unsupported file type|Please upload/i).waitFor({ timeout: 10000 });

      // Upload valid cover photo + 2 gallery photos
      await fileInputs.nth(0).setInputFiles(files.cover);
      await modal.getByText(/Property Images \(1 saved in gallery\)/i).waitFor({ timeout: 20000 });

      await fileInputs.nth(1).setInputFiles([files.gallery1, files.gallery2]);
      await modal.getByText(/Property Images \(3 saved in gallery\)/i).waitFor({ timeout: 20000 });

      await modal.getByRole("button", { name: "Create Property" }).click();
      await pageA.getByRole("heading", { name: "Add New Property" }).waitFor({ state: "detached", timeout: 20000 });
      await pageA.getByText("Emerald Gardens Phase 1").first().waitFor({ timeout: 15000 });

      // Create a second control property ("Skyline Villas") with status "Prelaunch" to prove editing one property never alters another
      await pageA.getByRole("button", { name: "New Property" }).click();
      await pageA.getByRole("heading", { name: "Add New Property" }).waitFor();
      const modal2 = pageA.locator("div.fixed form").first();
      await modal2.locator("input").nth(0).fill("Skyline Villas Control");
      await modal2.locator('input[placeholder*="Saravanampatti"]').fill("Vadavalli, Coimbatore");
      await modal2.locator('input[placeholder*="6500000"]').fill("12500000");
      await modal2.locator('input[placeholder*="₹65 Lakhs"]').fill("₹1.25 Cr");
      await modal2.locator("#property-availability-status").selectOption("Prelaunch");
      await modal2.locator("textarea").fill("Boutique luxury villas in Vadavalli with Western Ghats views.");
      await modal2.getByRole("button", { name: "Create Property" }).click();
      await pageA.getByRole("heading", { name: "Add New Property" }).waitFor({ state: "detached", timeout: 20000 });
      await pageA.getByText("Skyline Villas Control").first().waitFor({ timeout: 15000 });
    });

    // STEP 4 (Test 1 — Ongoing): Device B (Mobile) verifies Ongoing project is visible WITHOUT an Ongoing badge + uploaded cover & gallery images
    await runStep("Test 1 (Ongoing) — Device B (Mobile): Sees Ongoing project on homepage, /properties & detail page without Ongoing badge", async () => {
      await pageB.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await pageB.getByText("Emerald Gardens Phase 1").first().waitFor({ timeout: 20000 });
      const homeEmeraldCard = pageB.locator('a[href="/properties/emerald-gardens-phase-1"]').filter({ hasText: "₹85 Lakhs" }).first();
      await homeEmeraldCard.waitFor({ timeout: 15000 });
      assert.equal(
        await homeEmeraldCard.getByText("Ongoing", { exact: true }).count(),
        0,
        "Homepage featured card must NOT display an Ongoing badge"
      );

      await pageB.goto(`${BASE_URL}/properties`, { waitUntil: "domcontentloaded" });
      await pageB.getByText("Emerald Gardens Phase 1").first().waitFor({ timeout: 20000 });
      await pageB.getByText("₹85 Lakhs").first().waitFor({ timeout: 10000 });

      const emeraldCard = pageB.locator('a[href="/properties/emerald-gardens-phase-1"]').first();
      assert.equal(
        await emeraldCard.getByText("Ongoing", { exact: true }).count(),
        0,
        "Catalogue property card must NOT display an Ongoing badge"
      );

      const controlCard = pageB.locator('a[href="/properties/skyline-villas-control"]').first();
      await controlCard.getByText("Prelaunch", { exact: true }).waitFor({ timeout: 10000 });

      // Verify uploaded cover image returns HTTP 200 and loads cleanly on Mobile
      const cardImg = emeraldCard.locator("img").first();
      await cardImg.scrollIntoViewIfNeeded();
      await pageB.waitForFunction(
        () => {
          const el = document.querySelector(
            'a[href="/properties/emerald-gardens-phase-1"] img'
          );
          return Boolean(el && el.complete && el.naturalWidth > 0);
        },
        { timeout: 15000 }
      );
      const cardImgInfo = await cardImg.evaluate((img) => ({
        src: img.getAttribute("src") || "",
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      }));
      assert.ok(
        cardImgInfo.src.includes("/api/media/"),
        `Expected /api/media/ image URL, got: ${cardImgInfo.src}`
      );
      const mediaResp = await fetch(`${BASE_URL}${cardImgInfo.src}`);
      assert.equal(mediaResp.status, 200, `Expected 200 for ${cardImgInfo.src}`);
      assert.ok(
        (mediaResp.headers.get("content-type") || "").startsWith("image/"),
        "Expected image/* Content-Type from /api/media/[id]"
      );

      // Navigate to property detail page
      await pageB.goto(`${BASE_URL}/properties/emerald-gardens-phase-1`, {
        waitUntil: "domcontentloaded",
      });
      await pageB.getByRole("heading", { name: "Emerald Gardens Phase 1" }).waitFor({ timeout: 20000 });
      assert.equal(
        await pageB.getByText("Ongoing", { exact: true }).count(),
        0,
        "Detail page must NOT display an Ongoing badge"
      );
      await pageB.getByText("24/7 Security", { exact: true }).first().waitFor({ timeout: 10000 });

      // Refresh detail page and confirm Ongoing project stays visible without Ongoing badge
      await pageB.reload({ waitUntil: "domcontentloaded" });
      await pageB.getByRole("heading", { name: "Emerald Gardens Phase 1" }).waitFor({ timeout: 20000 });
      assert.equal(
        await pageB.getByText("Ongoing", { exact: true }).count(),
        0,
        "Detail page after refresh must NOT display an Ongoing badge"
      );

      // Confirm 3 thumbnail images exist and load cleanly in PropertyGallery
      const thumbCount = await pageB.locator('button img[src*="/api/media/"]').count();
      assert.equal(thumbCount, 3, `Expected 3 uploaded gallery thumbnails, found ${thumbCount}`);
    });

    // Helper to open Edit modal for a specific property title on Device A
    const editPropertyOnAdmin = async (propTitle, updates) => {
      const card = pageA
        .locator("div.group.rounded-2xl")
        .filter({ hasText: propTitle })
        .first();
      await card.getByRole("button", { name: "Edit" }).click();
      await pageA.getByRole("heading", { name: "Edit Property" }).waitFor({ timeout: 15000 });
      const modal = pageA.locator("div.fixed form").first();
      if (updates.price !== undefined) {
        await modal.locator('input[placeholder*="6500000"]').fill(updates.price);
      }
      if (updates.priceLabel !== undefined) {
        await modal.locator('input[placeholder*="₹65 Lakhs"]').fill(updates.priceLabel);
      }
      if (updates.status !== undefined) {
        await modal.locator("#property-availability-status").selectOption(updates.status);
      }
      if (updates.description !== undefined) {
        await modal.locator("textarea").fill(updates.description);
      }
      await modal.getByRole("button", { name: "Save Changes" }).click();
      await pageA.getByRole("heading", { name: "Edit Property" }).waitFor({ state: "detached", timeout: 20000 });
    };

    // STEP 5 (Test 2 — Sold Out): Device A changes Emerald Gardens -> Sold Out & verifies admin persistence
    await runStep("Test 2 (Sold Out) — Device A: Changes project to Sold Out, persists after reload, leaves control property untouched", async () => {
      await editPropertyOnAdmin("Emerald Gardens Phase 1", {
        price: "9200000",
        priceLabel: "₹92 Lakhs",
        status: "Sold Out",
        description: "Updated premium DTCP approved plots near Saravanampatti IT corridor.",
      });

      // Reload Admin Dashboard to verify Firestore persistence
      await pageA.reload({ waitUntil: "domcontentloaded" });
      await pageA.getByRole("button", { name: "Properties", exact: true }).click();

      const emeraldAdminCard = pageA
        .locator("div.group.rounded-2xl")
        .filter({ hasText: "Emerald Gardens Phase 1" })
        .first();
      await emeraldAdminCard.getByText("Sold Out", { exact: true }).waitFor({ timeout: 15000 });
      await emeraldAdminCard.getByText("Hidden Publicly", { exact: true }).waitFor({ timeout: 10000 });

      // Control property must STILL be Prelaunch (unchanged)
      const controlAdminCard = pageA
        .locator("div.group.rounded-2xl")
        .filter({ hasText: "Skyline Villas Control" })
        .first();
      await controlAdminCard.getByText("Prelaunch", { exact: true }).waitFor({ timeout: 10000 });
    });

    // STEP 6 (Test 2 — Sold Out): Device B (Mobile) verifies complete public hiding across ALL public surfaces
    await runStep("Test 2 (Sold Out) — Device B (Mobile): Disappears live & after reload from detail page, /properties, homepage & similar projects", async () => {
      // pageB is currently open on /properties/emerald-gardens-phase-1 -> live listener must hide it immediately
      await pageB.getByText("This listing is no longer available").waitFor({ timeout: 15000 });
      assert.equal(
        await pageB.getByText("Updated premium DTCP approved plots").count(),
        0,
        "Live unavailable view must not reveal sold-out description"
      );

      // Direct URL visit to sold-out detail page must show not-found experience and NEVER leak project info
      await pageB.goto(`${BASE_URL}/properties/emerald-gardens-phase-1`, {
        waitUntil: "domcontentloaded",
      });
      await pageB
        .getByText(/This page could not be found|This listing is no longer available/i)
        .first()
        .waitFor({ timeout: 15000 });
      const detailHtml = await pageB.content();
      assert.ok(
        !detailHtml.includes("Emerald Gardens Phase 1"),
        "Not-found HTML must not leak Sold Out project title"
      );
      assert.ok(
        !detailHtml.includes("₹92 Lakhs"),
        "Not-found HTML must not leak Sold Out project price"
      );
      assert.ok(
        !detailHtml.includes("Updated premium DTCP approved plots"),
        "Not-found HTML must not leak Sold Out project description"
      );

      // Must NOT appear in /properties catalogue
      await pageB.goto(`${BASE_URL}/properties`, { waitUntil: "domcontentloaded" });
      await pageB.getByText("Skyline Villas Control").first().waitFor({ timeout: 15000 });
      assert.equal(
        await pageB.getByText("Emerald Gardens Phase 1").count(),
        0,
        "Sold Out project must not appear in /properties"
      );

      // Must NOT appear on Homepage (Featured Ticker or Featured Properties section)
      await pageB.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await pageB.getByText("Skyline Villas Control").first().waitFor({ timeout: 15000 });
      assert.equal(
        await pageB.getByText("Emerald Gardens Phase 1").count(),
        0,
        "Sold Out project must not appear on homepage"
      );

      // Must NOT appear in Related/Similar properties on another project's detail page
      await pageB.goto(`${BASE_URL}/properties/skyline-villas-control`, {
        waitUntil: "domcontentloaded",
      });
      await pageB.getByRole("heading", { name: "Skyline Villas Control" }).waitFor({ timeout: 15000 });
      assert.equal(
        await pageB.getByText("Emerald Gardens Phase 1").count(),
        0,
        "Sold Out project must not appear in similar/related projects"
      );
    });

    // STEP 6b (Test 3 — Prelaunch): Device A changes Emerald Gardens from Sold Out -> Prelaunch; Device B verifies Prelaunch badge & detail page
    await runStep("Test 3 (Prelaunch) — Device A -> Device B: Restores Sold Out project as Prelaunch, displays Prelaunch badge, detail page works & persists", async () => {
      await editPropertyOnAdmin("Emerald Gardens Phase 1", {
        status: "Prelaunch",
      });

      await pageB.goto(`${BASE_URL}/properties`, { waitUntil: "domcontentloaded" });
      const emeraldCard = pageB.locator('a[href="/properties/emerald-gardens-phase-1"]').first();
      await emeraldCard.waitFor({ timeout: 15000 });
      await emeraldCard.getByText("Prelaunch", { exact: true }).waitFor({ timeout: 10000 });
      await emeraldCard.getByText("₹92 Lakhs").waitFor({ timeout: 10000 });

      const detailResp = await pageB.goto(`${BASE_URL}/properties/emerald-gardens-phase-1`, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(detailResp?.status(), 200);
      await pageB.getByRole("heading", { name: "Emerald Gardens Phase 1" }).waitFor({ timeout: 15000 });
      await pageB.getByText("Prelaunch", { exact: true }).first().waitFor({ timeout: 10000 });
      await pageB
        .getByText("Updated premium DTCP approved plots near Saravanampatti IT corridor.")
        .first()
        .waitFor({ timeout: 10000 });

      // Full reload persistence check
      await pageB.reload({ waitUntil: "domcontentloaded" });
      await pageB.getByText("Prelaunch", { exact: true }).first().waitFor({ timeout: 15000 });
    });

    // STEP 6c (Test 4 — Upcoming): Device A changes Emerald Gardens -> Upcoming; Device B verifies Upcoming badge & detail page
    await runStep("Test 4 (Upcoming) — Device A -> Device B: Changes project to Upcoming, displays Upcoming badge, detail page works & persists", async () => {
      await editPropertyOnAdmin("Emerald Gardens Phase 1", {
        status: "Upcoming",
      });

      // Live Firestore listener updates detail page badge without reload
      await pageB.getByText("Upcoming", { exact: true }).first().waitFor({ timeout: 15000 });

      // Full reload on detail page
      await pageB.reload({ waitUntil: "domcontentloaded" });
      await pageB.getByText("Upcoming", { exact: true }).first().waitFor({ timeout: 15000 });

      // Verify Upcoming badge on /properties catalogue
      await pageB.goto(`${BASE_URL}/properties`, { waitUntil: "domcontentloaded" });
      const emeraldCard = pageB.locator('a[href="/properties/emerald-gardens-phase-1"]').first();
      await emeraldCard.waitFor({ timeout: 15000 });
      await emeraldCard.getByText("Upcoming", { exact: true }).waitFor({ timeout: 10000 });
    });

    // STEP 6d (Draft independence): Unpublish project -> hidden publicly regardless of Upcoming status; republish -> returns
    await runStep("Draft Control — Device A -> Device B: Draft project stays hidden publicly regardless of status", async () => {
      const emeraldAdminCard = pageA
        .locator("div.group.rounded-2xl")
        .filter({ hasText: "Emerald Gardens Phase 1" })
        .first();
      await emeraldAdminCard.getByRole("button", { name: "Unpublish" }).click();
      await emeraldAdminCard.getByText("Draft", { exact: true }).waitFor({ timeout: 15000 });

      await pageB.goto(`${BASE_URL}/properties/emerald-gardens-phase-1`, {
        waitUntil: "domcontentloaded",
      });
      await pageB
        .getByText(/This page could not be found|This listing is no longer available/i)
        .first()
        .waitFor({ timeout: 15000 });
      const draftHtml = await pageB.content();
      assert.ok(
        !draftHtml.includes("Emerald Gardens Phase 1"),
        "Draft property must not leak title on direct URL access"
      );

      await emeraldAdminCard.getByRole("button", { name: "Publish" }).click();
      await emeraldAdminCard.getByText("Published", { exact: true }).waitFor({ timeout: 15000 });

      const repubResp = await pageB.goto(`${BASE_URL}/properties/emerald-gardens-phase-1`, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(repubResp?.status(), 200, "Republished Upcoming property must return HTTP 200");
      await pageB.getByText("Upcoming", { exact: true }).first().waitFor({ timeout: 10000 });
    });

    // STEP 7: Hero Banner upload & homepage sync
    await runStep("Device A -> Device B: Uploads new Hero Banner and verifies homepage HeroSection sync", async () => {
      await pageA.getByRole("button", { name: "Hero Carousel" }).click();
      await pageA.getByRole("heading", { name: "Hero Section Carousel" }).waitFor();

      // Replace Slide #1 image
      const slideReplaceInput = pageA.locator('input[type="file"]:not([multiple])').first();
      await slideReplaceInput.setInputFiles(files.banner);
      await pageA.getByText(/assigned to Slide #1/i).waitFor({ timeout: 20000 });

      await pageA.getByRole("button", { name: "Save Hero Carousel" }).click();
      await pageA.getByText(/Settings saved to Firebase Firestore/i).waitFor({ timeout: 15000 });

      await pageB.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
      await pageB.waitForFunction(
        () => {
          const el = document.querySelector('img[src*="/api/media/"]');
          return Boolean(el && el.complete && el.naturalWidth > 0);
        },
        { timeout: 15000 }
      );
      const heroImg = await pageB
        .locator('img[src*="/api/media/"]')
        .first()
        .evaluate((img) => ({
          src: img.getAttribute("src") || "",
          complete: img.complete,
          naturalWidth: img.naturalWidth,
        }));
      assert.ok(heroImg.src.includes("/api/media/"));
      assert.ok(heroImg.complete && heroImg.naturalWidth > 0);
    });

    // STEP 8: Testimonial create & homepage sync
    await runStep("Device A -> Device B: Creates published Testimonial with photo and verifies homepage sync", async () => {
      await pageA.getByRole("button", { name: "Testimonials" }).click();
      await pageA.getByRole("button", { name: "Add Testimonial" }).click();
      await pageA.getByRole("heading", { name: "Add Client Testimonial" }).waitFor();

      const modal = pageA.locator("div.fixed form").first();
      await modal.locator('input[placeholder*="Karthik"]').fill("Meenakshi Krishnan");
      await modal.locator('input[placeholder*="Villa Buyer"]').fill("Villa Buyer");
      await modal.locator('input[placeholder="Coimbatore"]').fill("Vadavalli");
      await modal
        .locator("textarea")
        .fill("Smooth transparent documentation and guided site visits across Coimbatore.");
      await modal.locator('input[type="file"]').setInputFiles(files.avatar);
      await modal.locator('img[alt="Meenakshi Krishnan"]').waitFor({ timeout: 20000 });

      await modal.getByRole("button", { name: "Add Testimonial" }).click();
      await pageA.getByRole("heading", { name: "Add Client Testimonial" }).waitFor({ state: "detached", timeout: 15000 });

      await pageB.reload({ waitUntil: "domcontentloaded" });
      await pageB.getByText("Meenakshi Krishnan").first().waitFor({ timeout: 15000 });
      await pageB
        .getByText(/Smooth transparent documentation and guided site visits/i)
        .first()
        .waitFor({ timeout: 15000 });
    });

    // STEP 9: Public Enquiry on Device B -> Real-Time Admin CRM on Device A + Status/Notes + Persistence
    await runStep("Device B -> Device A: Public enquiry appears in Admin CRM in real time, updates & persists", async () => {
      await pageB.fill("#enq-name", "Suresh Kumar");
      await pageB.fill("#enq-phone", "+91 9842211223");
      await pageB.fill("#enq-email", "suresh@example.com");
      await pageB.fill("#enq-msg", "Requesting site visit this weekend");
      await pageB.getByRole("button", { name: "Submit Enquiry" }).click();
      await pageB.getByText(/saved to Firebase/i).waitFor({ timeout: 15000 });

      // Device A opens Enquiries WITHOUT page refresh (verifies live Firestore subscription!)
      await pageA.getByRole("button", { name: /Enquiries/i }).click();
      await pageA.getByText("Suresh Kumar").first().waitFor({ timeout: 15000 });

      // Verify WhatsApp quick-reply link & CSV export button exist
      const waHref = await pageA
        .locator('a[title="Reply on WhatsApp"]')
        .first()
        .getAttribute("href");
      assert.ok(waHref && waHref.includes("wa.me/919842211223"), `Unexpected WhatsApp href: ${waHref}`);
      const csvDisabled = await pageA.getByRole("button", { name: /Export \(\.csv\)/i }).isDisabled();
      assert.equal(csvDisabled, false);

      // Update status to Qualified + internal notes
      await pageA.locator("select").first().selectOption("Qualified");
      await pageA
        .locator('input[placeholder*="internal team follow-up notes"]')
        .first()
        .fill("Site visit scheduled for Saturday 10 AM");
      await pageA.getByRole("button", { name: "Save" }).first().click();
      await pageA.waitForTimeout(800);

      // Reload Admin page to verify persistence across refresh
      await pageA.reload({ waitUntil: "domcontentloaded" });
      await pageA.getByRole("button", { name: /Enquiries/i }).click();
      await pageA.getByText("Suresh Kumar").first().waitFor({ timeout: 15000 });
      const persistedStatus = await pageA.locator("select").first().inputValue();
      const persistedNotes = await pageA
        .locator('input[placeholder*="internal team follow-up notes"]')
        .first()
        .inputValue();
      assert.equal(persistedStatus, "Qualified");
      assert.equal(persistedNotes, "Site visit scheduled for Saturday 10 AM");
    });

    // STEP 10: Delete Property on Device A -> Verified removed on Device B
    await runStep("Device A -> Device B: Deleting property removes it from public listings", async () => {
      await pageA.getByRole("button", { name: "Properties", exact: true }).click();
      await pageA.getByRole("button", { name: "Delete Emerald Gardens Phase 1" }).click();
      await pageA
        .getByText("Emerald Gardens Phase 1")
        .waitFor({ state: "detached", timeout: 15000 });

      await pageB.goto(`${BASE_URL}/properties`, { waitUntil: "domcontentloaded" });
      await pageB.waitForTimeout(1000);
      const count = await pageB.getByText("Emerald Gardens Phase 1").count();
      assert.equal(count, 0, "Deleted property should no longer appear publicly");
    });

    // STEP 11: Verify zero uncaught page errors or HTTP 5xx
    await runStep("Zero uncaught browser errors and zero HTTP 5xx responses across both devices", async () => {
      assert.deepEqual(pageErrors, [], `Uncaught browser errors: ${pageErrors.join("; ")}`);
      assert.deepEqual(server5xx, [], `HTTP 5xx responses: ${server5xx.join("; ")}`);
    });

    await desktopCtx.close();
    await mobileCtx.close();
  } finally {
    if (browser) await browser.close().catch(() => null);
    if (nextProc && !nextProc.killed) {
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(nextProc.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        nextProc.kill("SIGTERM");
      }
    }
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }

  const passed = stepResults.filter((r) => r.status === "PASSED").length;
  const failed = stepResults.filter((r) => r.status === "FAILED").length;
  console.log(`\nE2E Summary: ${passed} passed, ${failed} failed out of ${stepResults.length} steps.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("E2E suite failed:", err);
  process.exit(1);
});
