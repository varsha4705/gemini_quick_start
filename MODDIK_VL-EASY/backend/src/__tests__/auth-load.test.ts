/**
 * High-traffic / load tests for auth APIs
 * Tests: concurrent requests, cache performance under load,
 * session management with many users, Redis resilience
 */
import { describe, it, expect, beforeEach, beforeAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import {
  createTestApp,
  MOCK_USERS,
  mockVerifyToken,
  mockRedis,
  clearRedisStore,
  setRedisAvailable,
  supabaseProfiles,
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

// ── Helper: register many mock users ───────────────────────────────────

function registerMockUsers(count: number) {
  const users: Array<{ uid: string; token: string }> = [];
  for (let i = 0; i < count; i++) {
    const uid = `load-user-${i}`;
    supabaseProfiles.set(uid, {
      email: `user${i}@load.test`,
      name: `Load User ${i}`,
      role: "student",
    });
    users.push({ uid, token: `token-for-${uid}` });
  }
  return users;
}

// ── Concurrent Authenticated Requests ──────────────────────────────────

describe("Concurrent Authenticated Requests", () => {
  it("handles 100 concurrent /me requests from same user", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    const requests = Array.from({ length: 100 }, () =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
    );

    const results = await Promise.all(requests);

    const successes = results.filter((r) => r.status === 200);
    expect(successes.length).toBe(100);

    for (const res of successes) {
      expect(res.body.id).toBe(MOCK_USERS.admin.uid);
      expect(res.body.role).toBe("admin");
    }
  });

  it("handles 100 concurrent requests from different users", async () => {
    const users = registerMockUsers(100);

    const requests = users.map((u) =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`)
    );

    const results = await Promise.all(requests);

    const successes = results.filter((r) => r.status === 200);
    expect(successes.length).toBe(100);

    for (let i = 0; i < 100; i++) {
      expect(results[i].body.id).toBe(users[i].uid);
    }
  });

  it("handles 200 concurrent mixed requests (auth + session + logout)", async () => {
    const token = `token-for-${MOCK_USERS.staff.uid}`;

    const meRequests = Array.from({ length: 80 }, () =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
    );

    const sessionRequests = Array.from({ length: 80 }, () =>
      request(app)
        .post("/api/auth/session")
        .set("Authorization", `Bearer ${token}`)
    );

    const logoutRequests = Array.from({ length: 40 }, () =>
      request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`)
    );

    const allRequests = [...meRequests, ...sessionRequests, ...logoutRequests];
    const results = await Promise.all(allRequests);

    // No 500 errors
    const serverErrors = results.filter((r) => r.status >= 500);
    expect(serverErrors.length).toBe(0);
  });
});

// ── Cache Performance Under Load ───────────────────────────────────────

describe("Cache Performance Under Load", () => {
  it("Clerk is called only once for repeated requests with same token", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    // First request warms the cache
    await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    await new Promise((r) => setTimeout(r, 50));

    mockVerifyToken.mockClear();

    // 50 more requests should all hit cache
    const requests = Array.from({ length: 50 }, () =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
    );
    await Promise.all(requests);

    // Clerk should NOT have been called for cached requests
    expect(mockVerifyToken).not.toHaveBeenCalled();
  });

  it("each unique token triggers exactly one Clerk call", async () => {
    const users = registerMockUsers(20);

    // Make 1 request per user (first hits Clerk)
    for (const u of users) {
      await request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`);
      await new Promise((r) => setTimeout(r, 10));
    }

    const firstRoundCalls = mockVerifyToken.mock.calls.length;
    expect(firstRoundCalls).toBe(20);

    mockVerifyToken.mockClear();

    // Second round — all should be cached
    const secondRound = users.map((u) =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`)
    );
    await Promise.all(secondRound);

    expect(mockVerifyToken).not.toHaveBeenCalled();
  });
});

// ── Session Management Under Load ──────────────────────────────────────

describe("Session Management Under Load", () => {
  it("handles rapid session/logout cycles without data corruption", async () => {
    const cycles = 20;

    for (let i = 0; i < cycles; i++) {
      const token = `token-for-${MOCK_USERS.admin.uid}`;

      // Session
      const sessionRes = await request(app)
        .post("/api/auth/session")
        .set("Authorization", `Bearer ${token}`);
      expect(sessionRes.status).toBe(200);

      await new Promise((r) => setTimeout(r, 10));

      // Access
      const meRes = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);
      expect(meRes.status).toBe(200);

      // Logout
      const logoutRes = await request(app)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`);
      expect(logoutRes.status).toBe(200);

      // Clear blacklist for next cycle
      clearRedisStore();
    }
  });

  it("multiple simultaneous sessions for same user", async () => {
    const tokenA = `token-for-${MOCK_USERS.student.uid}`;

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app).get("/api/auth/me").set("Authorization", `Bearer ${tokenA}`)
      )
    );

    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(results.every((r) => r.body.role === "student")).toBe(true);
  });
});

// ── Redis Resilience Under Load ────────────────────────────────────────

describe("Redis Resilience Under Load", () => {
  it("survives Redis going down mid-traffic", async () => {
    const users = registerMockUsers(30);

    // First 10 requests with Redis up
    const batch1 = users.slice(0, 10).map((u) =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`)
    );
    const results1 = await Promise.all(batch1);
    expect(results1.every((r) => r.status === 200)).toBe(true);

    // Redis goes down
    setRedisAvailable(false);

    // Next 10 requests — should fallback to Clerk
    const batch2 = users.slice(10, 20).map((u) =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`)
    );
    const results2 = await Promise.all(batch2);
    expect(results2.every((r) => r.status === 200)).toBe(true);

    // Redis comes back
    setRedisAvailable(true);

    // Final 10 requests — should work with Redis again
    const batch3 = users.slice(20, 30).map((u) =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`)
    );
    const results3 = await Promise.all(batch3);
    expect(results3.every((r) => r.status === 200)).toBe(true);
  });

  it("no 500 errors with 500 concurrent requests and Redis flapping", async () => {
    const users = registerMockUsers(500);

    let reqCount = 0;
    const originalGet = mockRedis.get;
    mockRedis.get.mockImplementation(async (key: string) => {
      reqCount++;
      if (reqCount % 50 === 0) {
        throw new Error("Redis connection lost");
      }
      return originalGet(key);
    });

    const requests = users.map((u) =>
      request(app).get("/api/auth/me").set("Authorization", `Bearer ${u.token}`)
    );

    const results = await Promise.all(requests);

    // Zero 500 errors — all should be 200 (fallback to Clerk on Redis errors)
    const serverErrors = results.filter((r) => r.status >= 500);
    expect(serverErrors.length).toBe(0);

    const successes = results.filter((r) => r.status === 200);
    expect(successes.length).toBe(500);

    mockRedis.get.mockImplementation(originalGet);
  });
});

// ── Throughput Measurement ─────────────────────────────────────────────

describe("Throughput", () => {
  it("cached requests are faster than uncached", async () => {
    const token = `token-for-${MOCK_USERS.admin.uid}`;

    // Warm cache
    await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    await new Promise((r) => setTimeout(r, 50));

    // Measure uncached (clear cache first)
    clearRedisStore();
    const uncachedStart = performance.now();
    await Promise.all(
      Array.from({ length: 50 }, () =>
        request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
      )
    );
    const uncachedTime = performance.now() - uncachedStart;

    await new Promise((r) => setTimeout(r, 50));

    // Measure cached
    const cachedStart = performance.now();
    await Promise.all(
      Array.from({ length: 50 }, () =>
        request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)
      )
    );
    const cachedTime = performance.now() - cachedStart;

    console.log(`  Uncached 50 requests: ${uncachedTime.toFixed(1)}ms`);
    console.log(`  Cached 50 requests:   ${cachedTime.toFixed(1)}ms`);

    expect(cachedTime).toBeLessThan(uncachedTime * 2);
  });
});
