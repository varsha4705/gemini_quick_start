/**
 * Test setup: Creates a fully mocked Express app for testing auth APIs
 * without needing Supabase Auth or Redis running.
 */
import express from "express";
import { vi } from "vitest";

// ── Mock data ──────────────────────────────────────────────────────────

export const MOCK_USERS = {
  admin: {
    uid: "admin-uid-001",
    email: "admin@moddik.com",
    name: "Test Admin",
    role: "admin" as const,
  },
  staff: {
    uid: "staff-uid-001",
    email: "staff@moddik.com",
    name: "Test Staff",
    role: "staff" as const,
  },
  student: {
    uid: "student-uid-001",
    email: "student@moddik.com",
    name: "Test Student",
    role: "student" as const,
  },
};

export const VALID_TOKEN = "valid-supabase-token-for-testing";
export const EXPIRED_TOKEN = "expired-supabase-token";
export const MALFORMED_TOKEN = "not-a-real-token";

// ── In-memory Redis mock ───────────────────────────────────────────────

const store = new Map<string, string>();
const sets = new Map<string, Set<string>>();

export const mockRedis = {
  get: vi.fn(async (key: string) => store.get(key) ?? null),
  set: vi.fn(async (key: string, value: string, _ex?: string, _ttl?: number) => {
    store.set(key, value);
    return "OK";
  }),
  del: vi.fn(async (key: string) => {
    store.delete(key);
    return 1;
  }),
  exists: vi.fn(async (key: string) => (store.has(key) ? 1 : 0)),
  sadd: vi.fn(async (key: string, member: string) => {
    if (!sets.has(key)) sets.set(key, new Set());
    sets.get(key)!.add(member);
    return 1;
  }),
  srem: vi.fn(async (key: string, member: string) => {
    sets.get(key)?.delete(member);
    return 1;
  }),
  smembers: vi.fn(async (key: string) => [...(sets.get(key) ?? [])]),
  scard: vi.fn(async (key: string) => sets.get(key)?.size ?? 0),
  pipeline: vi.fn(() => {
    const ops: Array<() => void> = [];
    const pipe = {
      set: (key: string, value: string, _ex?: string, _ttl?: number) => {
        ops.push(() => store.set(key, value));
        return pipe;
      },
      del: (key: string) => {
        ops.push(() => store.delete(key));
        return pipe;
      },
      exec: async () => {
        ops.forEach((op) => op());
        return ops.map(() => [null, "OK"]);
      },
    };
    return pipe;
  }),
  status: "ready" as string,
};

let _redisAvailable = true;

export function setRedisAvailable(val: boolean) {
  _redisAvailable = val;
  mockRedis.status = val ? "ready" : "end";
}

export function clearRedisStore() {
  store.clear();
  sets.clear();
}

// ── Mock Supabase profiles store ────────────────────────────────────────

const supabaseProfiles = new Map<string, Record<string, unknown>>();

// Pre-populate profiles
for (const u of Object.values(MOCK_USERS)) {
  supabaseProfiles.set(u.uid, { email: u.email, name: u.name, role: u.role });
}

export { supabaseProfiles };

// Helper to add mock profiles (used in load tests)
export function registerMockProfile(uid: string, data: Record<string, unknown>) {
  supabaseProfiles.set(uid, data);
}

// ── Mock verifyAuthToken ──────────────────────────────────────────────

export const mockVerifyToken = vi.fn(async (token: string) => {
  if (token === EXPIRED_TOKEN) return null;
  if (token === MALFORMED_TOKEN) return null;
  // For valid tokens, parse uid from token or use default admin
  const uid = (token as string).startsWith("token-for-")
    ? token.replace("token-for-", "")
    : MOCK_USERS.admin.uid;
  if (!supabaseProfiles.has(uid)) return null;
  return { id: uid };
});

// ── Mock Supabase client ───────────────────────────────────────────────

function createMockFrom(tableName: string) {
  return {
    select: (_cols?: string) => ({
      eq: (field: string, value: string) => ({
        single: async () => {
          if (tableName === "profiles" && field === "id") {
            const data = supabaseProfiles.get(value);
            return data
              ? { data, error: null }
              : { data: null, error: { message: "Not found" } };
          }
          return { data: null, error: { message: "Not found" } };
        },
        limit: (_n: number) => ({
          then: async (cb: any) => cb({ data: [], error: null }),
        }),
      }),
      in: (field: string, values: string[]) => ({
        then: async (cb: (res: any) => void) => {
          if (tableName === "profiles" && field === "id") {
            const results = values
              .filter((id) => supabaseProfiles.has(id))
              .map((id) => ({ id, ...supabaseProfiles.get(id) }));
            return cb({ data: results, error: null });
          }
          return cb({ data: [], error: null });
        },
      }),
    }),
    insert: (_data: any) => ({
      select: () => ({
        single: async () => ({ data: _data, error: null }),
      }),
    }),
    update: (_data: any) => ({
      eq: () => ({ then: async (cb: any) => cb({ error: null }) }),
    }),
    delete: () => ({
      eq: () => ({ then: async (cb: any) => cb({ error: null }) }),
    }),
  };
}

const mockSupabase = {
  from: vi.fn((tableName: string) => createMockFrom(tableName)),
};

// ── Register mocks BEFORE importing app modules ────────────────────────

vi.mock("../lib/supabase.js", () => ({
  supabase: mockSupabase,
  db: mockSupabase,
  AVATAR_BUCKET: "avatars",
  isSupabaseConfigured: () => true,
}));

vi.mock("../lib/clerk.js", () => ({
  verifyAuthToken: mockVerifyToken,
  createAuthUser: vi.fn(async (email: string, _password: string, name: string, role: string) => ({
    id: `user_${Date.now()}`,
    email,
  })),
  deleteAuthUser: vi.fn(async () => {}),
  listAuthUsersByEmail: vi.fn(async () => []),
}));

vi.mock("../lib/redis.js", () => ({
  default: mockRedis,
  isRedisAvailable: () => _redisAvailable && mockRedis.status === "ready",
}));

// ── Create test app ────────────────────────────────────────────────────

export async function createTestApp() {
  // Dynamic import AFTER mocks are set
  const { authRouter } = await import("../routes/auth.js");
  const { requireAuth } = await import("../lib/authMiddleware.js");

  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);

  // Test-only protected route to verify role-based access
  const { requireRole } = await import("../lib/authMiddleware.js");
  app.get("/api/test/admin-only", requireAuth, requireRole("admin"), (_req, res) => {
    res.json({ ok: true, user: _req.user });
  });
  app.get("/api/test/staff-only", requireAuth, requireRole("staff"), (_req, res) => {
    res.json({ ok: true, user: _req.user });
  });

  return app;
}
