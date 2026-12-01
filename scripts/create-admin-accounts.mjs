/**
 * Helper script to provision the two Supabase Admin accounts for V.V Properties.
 *
 * Usage:
 *   1. Ensure .env.local contains NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 *   2. Provide the two admin credentials via environment variables:
 *      ADMIN_1_EMAIL=... ADMIN_1_PASSWORD=... ADMIN_1_NAME="Admin One" \
 *      ADMIN_2_EMAIL=... ADMIN_2_PASSWORD=... ADMIN_2_NAME="Admin Two" \
 *      node scripts/create-admin-accounts.mjs
 */

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

// Load .env.local if present
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey || url.includes("your-project-id")) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
  );
  process.exit(1);
}

const accounts = [
  {
    email: process.env.ADMIN_1_EMAIL,
    password: process.env.ADMIN_1_PASSWORD,
    fullName: process.env.ADMIN_1_NAME || "V.V Properties Admin 1",
  },
  {
    email: process.env.ADMIN_2_EMAIL,
    password: process.env.ADMIN_2_PASSWORD,
    fullName: process.env.ADMIN_2_NAME || "V.V Properties Admin 2",
  },
].filter((a) => a.email && a.password);

if (accounts.length === 0) {
  console.error(
    "Provide ADMIN_1_EMAIL/ADMIN_1_PASSWORD (and optional ADMIN_2_EMAIL/ADMIN_2_PASSWORD)."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

for (const acc of accounts) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: acc.email,
    password: acc.password,
    email_confirm: true,
    user_metadata: { full_name: acc.fullName },
  });

  if (error) {
    console.error(`Failed creating ${acc.email}:`, error.message);
    continue;
  }

  const userId = data.user?.id;
  if (userId) {
    await supabase
      .from("profiles")
      .upsert({
        id: userId,
        email: acc.email,
        full_name: acc.fullName,
        role: "admin",
      });
    console.log(`Admin ready: ${acc.email} (id: ${userId})`);
  }
}
