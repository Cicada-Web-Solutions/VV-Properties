import { createClient } from "@supabase/supabase-js";
import {
  isSupabaseAdminConfigured,
  supabaseServiceKey,
  supabaseUrl,
} from "./config";

/**
 * Server-only Supabase client using the Service Role key.
 * NEVER import this module into any Client Component.
 */
export function createAdminSupabaseClient() {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
