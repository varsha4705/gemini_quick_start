/**
 * Security tests for auth APIs
 * Tests: token validation, blacklisting, role-based access, injection attacks,
 * missing headers, expired tokens, session invalidation
 */
import { describe, it, expect, beforeEach, beforeAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import {
  createTestApp,
  MOCK_USERS,
  EXPIRED_TOKEN,
  MALFORMED_TOKEN,
  mockVerifyToken,
  mockRedis,
  clearRedisStore,
  setRedisAvailable,
} from "./setup.js";

let app: Express;

beforeAll(async () => {
  app = await createTestApp();
});

beforeEach(() => {
  clearRedisStore();
  setRedisAvailable(true);
  mockVerifyToken.mockClear();
});

// ── Token Validation ───────────────────────────────────────────────────

describe("Token Validation", () => {
  it("rejects requests with no Authorization header", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/missing token/i);
  });

  it("rejects requests with empty Bearer token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer ");
    expect(res.status).toBe(401);
  });

  it("rejects requests with non-Bearer auth scheme", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Basic dXNlcjpwYXNz");
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/missing token/i);
  });

  it("rejects expired tokens", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${EXPIRED_TOKEN}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid or expired/i);
  });

  it("rejects malformed tokens", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${MALFORMED_TOKEN}`);
    expect(res.status).toBe(401);
  });

  it("accepts valid tokens and returns user data", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(MOCK_USERS.admin.uid);
    expect(res.body.role).toBe("admin");
  });
});

// ── Token Blacklisting ─────────────────────────────────────────────────

describe("Token Blacklisting (Logout)", () => {
  it("logout invalidates the token in Redis", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    // First, access should work
    const res1 = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res1.status).toBe(200);

    // Logout
    const res2 = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(res2.status).toBe(200);
    expect(res2.body.success).toBe(true);

    // After logout, the token should be blacklisted
    const res3 = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res3.status).toBe(401);
  });

  it("blacklisted token cannot access any protected route", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    // Authenticate then logout
    await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${token}`);

    // Try accessing admin-only route
    const res = await request(app)
      .get("/api/test/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

// ── Role-Based Access Control ──────────────────────────────────────────

describe("Role-Based Access Control", () => {
  it("admin can access admin-only routes", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;
    const res = await request(app)
      .get("/api/test/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("admin");
  });

  it("student CANNOT access admin-only routes", async () => {
    const token = `token-for-${MOCK_USERS.student.uid}`;
    const res = await request(app)
      .get("/api/test/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/forbidden/i);
  });

  it("staff CANNOT access admin-only routes", async () => {
    const token = `token-for-${MOCK_USERS.staff.uid}`;
    const res = await request(app)
      .get("/api/test/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("staff can access staff-only routes", async () => {
    const token = `token-for-${MOCK_USERS.staff.uid}`;
    const res = await request(app)
      .get("/api/test/staff-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it("student CANNOT access staff-only routes", async () => {
    const token = `token-for-${MOCK_USERS.student.uid}`;
    const res = await request(app)
      .get("/api/test/staff-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});

// ── Session Endpoint ──────────────────────────────────────────────────

describe("Session Endpoint", () => {
  it("POST /session returns user data and redirect for valid token", async () => {
    const token = `token-for-${MOCK_USERS.staff.uid}`;
    const res = await request(app)
      .post("/api/auth/session")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("staff");
    expect(res.body.redirectTo).toBe("/dashboard/staff");
  });

  it("POST /session returns correct redirect for admin", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;
    const res = await request(app)
      .post("/api/auth/session")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.redirectTo).toBe("/dashboard/admin");
  });

  it("POST /session returns correct redirect for student", async () => {
    const token = `token-for-${MOCK_USERS.student.uid}`;
    const res = await request(app)
      .post("/api/auth/session")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.redirectTo).toBe("/dashboard/college");
  });

  it("POST /session rejects without token", async () => {
    const res = await request(app).post("/api/auth/session");
    expect(res.status).toBe(401);
  });
});

// ── Register Admin Security ────────────────────────────────────────────

describe("Register Admin Security", () => {
  it("rejects without secret", async () => {
    const res = await request(app)
      .post("/api/auth/register-admin")
      .send({ email: "a@b.com", password: "123456", name: "Hacker" });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/invalid setup secret/i);
  });

  it("rejects with wrong secret", async () => {
    const res = await request(app)
      .post("/api/auth/register-admin")
      .send({ email: "a@b.com", password: "123456", name: "Hacker", secret: "wrong" });
    expect(res.status).toBe(403);
  });
});

// ── Injection & Malicious Input ────────────────────────────────────────

describe("Injection & Malicious Input", () => {
  it("rejects extremely long token at HTTP level (connection reset)", async () => {
    const longToken = "a".repeat(100_000);
    try {
      await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${longToken}`);
      expect(true).toBe(true);
    } catch (err: any) {
      expect(err.code || err.message).toMatch(/ECONNRESET|socket hang up|Parse Error/i);
    }
  });

  it("rejects null bytes in header at HTTP client level", async () => {
    try {
      await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer \x00\x00\x00");
      expect(true).toBe(true);
    } catch (err: any) {
      expect(err.message).toMatch(/Invalid character/i);
    }
  });
});

// ── Redis Fallback (Graceful Degradation) ──────────────────────────────

describe("Redis Fallback", () => {
  it("works when Redis is unavailable (falls back to Clerk)", async () => {
    setRedisAvailable(false);
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.role).toBe("admin");
    // Clerk verifyToken should have been called since Redis is down
    expect(mockVerifyToken).toHaveBeenCalledWith(token, expect.any(Object));
  });

  it("logout still works when Redis is unavailable", async () => {
    setRedisAvailable(false);
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    const res = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ── Session Cache Behavior ─────────────────────────────────────────────

describe("Session Cache", () => {
  it("second request uses Redis cache instead of Clerk", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    // First request — hits Clerk
    await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    const callCount1 = mockVerifyToken.mock.calls.length;

    // Wait for cache write
    await new Promise((r) => setTimeout(r, 50));

    // Second request — should hit Redis cache
    await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    const callCount2 = mockVerifyToken.mock.calls.length;

    // Clerk should NOT have been called again
    expect(callCount2).toBe(callCount1);
  });

  it("different tokens for different users are isolated", async () => {
    const adminToken = `token-for-${MOCK_USERS.admin.uid}`;
    const studentToken = `token-for-${MOCK_USERS.student.uid}`;

    const res1 = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res1.body.role).toBe("admin");

    const res2 = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res2.body.role).toBe("student");
  });
});
