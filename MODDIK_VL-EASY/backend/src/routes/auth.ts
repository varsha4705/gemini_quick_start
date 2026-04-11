import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import { db } from "../lib/supabase.js";
import { createAuthUser, deleteAuthUser, listAuthUsersByEmail } from "../lib/clerk.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { cacheSession, invalidateSession } from "../lib/sessionCache.js";

export const authRouter = Router();

// Supabase client for sign-in (uses anon key for client-side auth flow)
const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE!;
const supabaseAuthClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// POST /api/auth/login — sign in with email/password, return token + user + redirect
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  try {
    const { data, error } = await supabaseAuthClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.session) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = data.session.access_token;
    const userId = data.user.id;

    // Fetch profile from database
    const { data: profile, error: profileErr } = await db
      .from("profiles")
      .select("name, email, role")
      .eq("id", userId)
      .single();

    if (profileErr || !profile) {
      res.status(401).json({ error: "User profile not found" });
      return;
    }

    const user = {
      id: userId,
      email: profile.email,
      name: profile.name,
      role: profile.role,
    };

    // Cache session
    cacheSession(token, user).catch(() => {});

    const redirectMap: Record<string, string> = {
      admin: "/dashboard/admin",
      staff: "/dashboard/staff",
      student: "/dashboard/college",
    };

    res.json({
      token,
      user,
      redirectTo: redirectMap[user.role] ?? "/dashboard/college",
    });
  } catch (err: any) {
    console.error("[auth] login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// POST /api/auth/session — validate token and return user profile + redirect
authRouter.post("/session", requireAuth, async (req, res) => {
  try {
    const user = req.user!;

    // Cache session token for fast subsequent requests
    const token = req.headers.authorization!.slice(7);
    cacheSession(token, user).catch(() => {});

    const redirectMap: Record<string, string> = {
      admin: "/dashboard/admin",
      staff: "/dashboard/staff",
      student: "/dashboard/college",
    };

    res.json({
      user,
      redirectTo: redirectMap[user.role] ?? "/dashboard/college",
    });
  } catch (err: any) {
    console.error("[auth] session error:", err.message);
    res.status(500).json({ error: "Failed to establish session" });
  }
});

// GET /api/auth/me
authRouter.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});

// POST /api/auth/logout
authRouter.post("/logout", requireAuth, async (req, res) => {
  const token = req.headers.authorization!.slice(7);
  await invalidateSession(token, req.user!.id);
  res.json({ success: true });
});

// POST /api/auth/register-admin (one-time setup)
authRouter.post("/register-admin", async (req, res) => {
  const { email, password, name, secret } = req.body;

  if (!secret || secret !== process.env.ADMIN_SECRET) {
    res.status(403).json({ error: "Invalid setup secret" });
    return;
  }

  // Check if an admin already exists
  const { data: existingAdmins } = await db
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .limit(1);

  if (existingAdmins && existingAdmins.length > 0) {
    res.status(409).json({ error: "An admin account already exists" });
    return;
  }

  if (!email || !password || !name) {
    res.status(400).json({ error: "email, password and name are required" });
    return;
  }

  try {
    const authUser = await createAuthUser(email, password, name, "admin");

    await db.from("profiles").insert({
      id: authUser.id,
      name,
      email,
      role: "admin",
      created_at: new Date().toISOString(),
    });

    res.status(201).json({ message: "Admin created. You can now log in." });
  } catch (err: any) {
    console.error("[auth] register-admin error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/reset-admin — delete existing admin and recreate
authRouter.post("/reset-admin", async (req, res) => {
  const { email, password, name, secret } = req.body;
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    res.status(403).json({ error: "Invalid secret" });
    return;
  }
  if (!email || !password || !name) {
    res.status(400).json({ error: "email, password and name are required" });
    return;
  }

  try {
    // Delete all existing admin profiles and their auth users
    const { data: admins } = await db
      .from("profiles")
      .select("id")
      .eq("role", "admin");

    for (const admin of admins ?? []) {
      try { await deleteAuthUser(admin.id); } catch {}
      await db.from("profiles").delete().eq("id", admin.id);
    }

    // Also delete any auth user with this email
    try {
      const existing = await listAuthUsersByEmail(email);
      for (const u of existing) {
        await deleteAuthUser(u.id);
      }
    } catch {}

    // Create fresh admin
    const authUser = await createAuthUser(email, password, name, "admin");
    console.log("[auth] reset-admin: created auth user", authUser.id);

    const { error: insertErr } = await db.from("profiles").insert({
      id: authUser.id,
      name,
      email,
      role: "admin",
      created_at: new Date().toISOString(),
    });

    if (insertErr) {
      console.error("[auth] reset-admin: profile insert error:", insertErr);
      res.status(500).json({ error: "Auth user created but profile insert failed: " + insertErr.message });
      return;
    }

    res.json({ message: "Admin reset and recreated successfully. You can now log in." });
  } catch (err: any) {
    console.error("[auth] reset-admin error:", err.message);
    res.status(500).json({ error: err.message });
  }
});
