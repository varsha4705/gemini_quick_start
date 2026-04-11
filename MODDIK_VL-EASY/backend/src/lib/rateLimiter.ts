import rateLimit from "express-rate-limit";

/** Strict limit for auth endpoints (login, register) — prevents brute force */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, please try again after 15 minutes" },
});

/** General API limiter — prevents abuse across all endpoints */
export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please slow down" },
});

/** Heavy endpoints — simulation, jobs, chat (AI) */
export const heavyLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // 10 per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests for this resource, please wait" },
  keyGenerator: (req) => req.user?.id ?? req.ip ?? "unknown",
  validate: false,
});

/** Upload limiter — avatar/cover uploads */
export const uploadLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // 5 uploads per 5 min
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many uploads, please try again later" },
  keyGenerator: (req) => req.user?.id ?? req.ip ?? "unknown",
  validate: false,
});
