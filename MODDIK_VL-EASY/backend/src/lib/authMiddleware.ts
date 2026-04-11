import { Request, Response, NextFunction } from "express";
import { verifyAuthToken } from "./clerk.js";
import { db } from "./supabase.js";
import {
  getCachedSession,
  cacheSession,
  isTokenBlacklisted,
} from "./sessionCache.js";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "staff" | "student";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Extract Bearer token from Authorization header or query param.
 */
function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  const queryToken = req.query.token as string | undefined;
  if (authHeader?.startsWith("Bearer ")) return authHeader.slice(7);
  if (queryToken) return queryToken;
  return null;
}

/**
 * Verify a Supabase Auth token and return the AuthUser.
 * Checks Redis cache first, falls back to Supabase Auth verification + profile lookup.
 */
async function verifyToken(token: string): Promise<AuthUser | null> {
  // 1. Check Redis blacklist
  if (await isTokenBlacklisted(token)) return null;

  // 2. Check Redis cache
  const cached = await getCachedSession(token);
  if (cached) return cached;

  // 3. Verify with Supabase Auth
  try {
    const authUser = await verifyAuthToken(token);
    if (!authUser) return null;

    const userId = authUser.id;

    // 4. Fetch profile from Supabase
    const { data: profile, error } = await db
      .from("profiles")
      .select("name, email, role")
      .eq("id", userId)
      .single();

    if (error || !profile) return null;

    const user: AuthUser = {
      id: userId,
      email: profile.email,
      name: profile.name,
      role: profile.role,
    };

    // 5. Cache for subsequent requests
    cacheSession(token, user).catch(() => {});

    return user;
  } catch {
    return null;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: "Unauthorized — missing token" });
    return;
  }

  const user = await verifyToken(token);
  if (!user) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  req.user = user;
  next();
}

/**
 * Optional auth — attaches req.user if a valid token is present, but does NOT
 * reject the request when no token is provided.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (token) {
    const user = await verifyToken(token);
    if (user) req.user = user;
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden — insufficient role" });
      return;
    }
    next();
  };
}
