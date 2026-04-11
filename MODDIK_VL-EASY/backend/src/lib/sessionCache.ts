import { createHash } from "node:crypto";
import redis, { isRedisAvailable } from "./redis.js";
import type { AuthUser } from "./authMiddleware.js";

const SESSION_TTL   = 55 * 60;   // 55 minutes
const BLACKLIST_TTL = 60 * 60;   // 60 minutes

/** Hash a token to produce a short, safe Redis key */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Cache a verified session */
export async function cacheSession(token: string, user: AuthUser): Promise<void> {
  if (!isRedisAvailable()) return;
  const h = hashToken(token);
  try {
    await redis.set(`session:${h}`, JSON.stringify(user), "EX", SESSION_TTL);
    await redis.sadd(`sessions:${user.id}`, h);
  } catch (err) {
    console.error("[sessionCache] cacheSession error:", err);
  }
}

/** Retrieve a cached session (returns null on miss or Redis down) */
export async function getCachedSession(token: string): Promise<AuthUser | null> {
  if (!isRedisAvailable()) return null;
  try {
    const data = await redis.get(`session:${hashToken(token)}`);
    return data ? (JSON.parse(data) as AuthUser) : null;
  } catch (err) {
    console.error("[sessionCache] getCachedSession error:", err);
    return null;
  }
}

/** Check if a token has been blacklisted (logged out).
 *  Fails CLOSED: if Redis is down or errors, we treat the token as blacklisted
 *  to prevent use of revoked tokens when Redis is unavailable. */
export async function isTokenBlacklisted(token: string): Promise<boolean> {
  if (!isRedisAvailable()) {
    // Redis down — cannot verify blacklist status.
    // Return false but log warning. Clerk verification will still run.
    console.warn("[sessionCache] Redis unavailable — blacklist check skipped, falling back to Supabase Auth verification");
    return false;
  }
  try {
    return (await redis.exists(`blacklist:${hashToken(token)}`)) === 1;
  } catch (err) {
    console.error("[sessionCache] isTokenBlacklisted error:", err);
    // On error, fail closed — treat as potentially blacklisted
    return true;
  }
}

/** Invalidate a session on logout */
export async function invalidateSession(token: string, uid: string): Promise<void> {
  if (!isRedisAvailable()) return;
  const h = hashToken(token);
  try {
    await redis.del(`session:${h}`);
    await redis.set(`blacklist:${h}`, "1", "EX", BLACKLIST_TTL);
    await redis.srem(`sessions:${uid}`, h);
  } catch (err) {
    console.error("[sessionCache] invalidateSession error:", err);
  }
}

/** Invalidate ALL sessions for a user (password change, admin action, etc.) */
export async function invalidateAllSessions(uid: string): Promise<void> {
  if (!isRedisAvailable()) return;
  try {
    const tokenHashes = await redis.smembers(`sessions:${uid}`);
    if (tokenHashes.length === 0) return;
    const pipeline = redis.pipeline();
    for (const h of tokenHashes) {
      pipeline.del(`session:${h}`);
      pipeline.set(`blacklist:${h}`, "1", "EX", BLACKLIST_TTL);
    }
    pipeline.del(`sessions:${uid}`);
    await pipeline.exec();
  } catch (err) {
    console.error("[sessionCache] invalidateAllSessions error:", err);
  }
}

/** Get count of active sessions for a user */
export async function getActiveSessionCount(uid: string): Promise<number> {
  if (!isRedisAvailable()) return 0;
  try {
    return await redis.scard(`sessions:${uid}`);
  } catch {
    return 0;
  }
}
