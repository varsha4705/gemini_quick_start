import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE must be set in .env");
}

// Use the service role key for server-side operations (bypasses RLS)
export const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE!);

// Alias for use in route files
export const db = supabase;

export const AVATAR_BUCKET = "avatars";

/** Returns true if Supabase is properly configured */
export function isSupabaseConfigured(): boolean {
  return !!(SUPABASE_URL && SUPABASE_SERVICE_ROLE);
}
