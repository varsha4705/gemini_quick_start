import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE!;

// Separate Supabase client for auth operations (service role)
const supabaseAuth = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/**
 * Create a user in Supabase Auth with a given role in user_metadata.
 * Returns an object with { id } matching the Supabase Auth user ID.
 */
export async function createAuthUser(
  email: string,
  password: string,
  name: string,
  role: "admin" | "staff" | "student",
) {
  const { data, error } = await supabaseAuth.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // skip email verification
    user_metadata: { name, role },
  });

  if (error) throw error;
  return data.user;
}

/**
 * Delete a user from Supabase Auth by ID.
 */
export async function deleteAuthUser(userId: string) {
  const { error } = await supabaseAuth.auth.admin.deleteUser(userId);
  if (error) throw error;
}

/**
 * List Supabase Auth users by email.
 */
export async function listAuthUsersByEmail(email: string) {
  // Supabase admin API doesn't have direct email filter on listUsers,
  // so we use a workaround
  const { data, error } = await supabaseAuth.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  return data.users.filter((u) => u.email === email);
}

/**
 * Verify a Supabase Auth JWT token. Returns the user payload or null.
 */
export async function verifyAuthToken(token: string) {
  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}
