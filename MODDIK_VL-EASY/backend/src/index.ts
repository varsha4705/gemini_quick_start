import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import redis, { isRedisAvailable } from "./lib/redis.js";
import { verifyAuthToken } from "./lib/clerk.js";
import { getCachedSession, isTokenBlacklisted } from "./lib/sessionCache.js";
import { apiLimiter, authLimiter, heavyLimiter } from "./lib/rateLimiter.js";
import { jobsRouter } from "./routes/jobs.js";
import { catalogRouter } from "./routes/catalog.js";
import { userRouter } from "./routes/user.js";
import { workspaceRouter } from "./routes/workspace.js";
import { announcementsRouter } from "./routes/announcements.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { simulationRouter } from "./routes/simulation.js";
import { notificationsRouter } from "./routes/notifications.js";
import { progressRouter } from "./routes/progress.js";
import { chatRouter } from "./routes/chat.js";
import { groupChatRouter } from "./routes/groupChat.js";
import { profileRouter } from "./routes/profile.js";
import { followRouter } from "./routes/follow.js";
import { feedRouter } from "./routes/feed.js";
import { leaderboardRouter } from "./routes/leaderboard.js";
import { quizzesRouter } from "./routes/quizzes.js";
import { sessionManager } from "./simulation/SessionManager.js";

const app = express();
const PORT = parseInt(process.env.PORT || "4000", 10);

// ── Security headers ────────────────────────────────────────────────
app.use(helmet());

// ── CORS ────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
  : ["http://localhost:3000", "http://127.0.0.1:3000"];
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "5mb" }));

// ── Global rate limit ───────────────────────────────────────────────
app.use("/api/", apiLimiter);

// ── Stricter rate limits for auth ───────────────────────────────────
app.use("/api/auth/session", authLimiter);
app.use("/api/auth/register-admin", authLimiter);

// ── Stricter rate limits for heavy endpoints ────────────────────────
app.use("/api/simulation", heavyLimiter);
app.use("/api/jobs", heavyLimiter);
app.use("/api/chat", heavyLimiter);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    pipeline: "VFEP",
    timestamp: new Date().toISOString(),
    redis: isRedisAvailable() ? "connected" : "disconnected",
  });
});

// REST Routes
app.use("/api/auth", authRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api", catalogRouter);
app.use("/api/user", userRouter);
app.use("/api/workspace", workspaceRouter);
app.use("/api/announcements", announcementsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/simulation", simulationRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/progress", progressRouter);
app.use("/api/chat", chatRouter);
app.use("/api/groupChat", groupChatRouter);
app.use("/api/profile", profileRouter);
app.use("/api/follow", followRouter);
app.use("/api/feed", feedRouter);
app.use("/api/leaderboard", leaderboardRouter);
app.use("/api/quizzes", quizzesRouter);

// ── Global error handler ────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[global-error]", err.message);
  res.status(500).json({ error: "Internal server error" });
});

// ── HTTP + WebSocket Server ─────────────────────────────────────────

const server = createServer(app);

const wss = new WebSocketServer({ server, path: "/ws/simulation" });

/**
 * Authenticate a WebSocket connection using Bearer token from query param or protocol header.
 * Returns the uid on success, null on failure.
 */
async function authenticateWs(req: import("node:http").IncomingMessage): Promise<string | null> {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const token = url.searchParams.get("token");

  if (!token) return null;

  try {
    // Check blacklist
    if (await isTokenBlacklisted(token)) return null;

    // Check Redis cache
    const cached = await getCachedSession(token);
    if (cached) return cached.id;

    // Supabase Auth fallback
    const authUser = await verifyAuthToken(token);
    return authUser?.id ?? null;
  } catch {
    return null;
  }
}

wss.on("connection", async (ws: WebSocket, req) => {
  // ── Authenticate ──────────────────────────────────────────────────
  const userId = await authenticateWs(req);
  if (!userId) {
    ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
    ws.close();
    return;
  }

  // Extract session ID from URL: /ws/simulation?sessionId=xxx&token=yyy
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const sessionId = url.searchParams.get("sessionId");

  if (!sessionId) {
    ws.send(JSON.stringify({ type: "error", message: "Missing sessionId" }));
    ws.close();
    return;
  }

  const session = sessionManager.get(sessionId);
  if (!session) {
    ws.send(JSON.stringify({ type: "error", message: "Session not found" }));
    ws.close();
    return;
  }

  console.log(`[VFEP-WS] Client ${userId} connected to session ${sessionId}`);

  // Send current board state immediately
  ws.send(JSON.stringify({ type: "state", ...session.boardState }));

  // Send buffered logs
  for (const line of session.logs) {
    ws.send(JSON.stringify({ type: "log", line }));
  }

  // Wire emitter events → WebSocket
  const onState = (state: Record<string, unknown>) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "state", ...state }));
    }
  };

  const onLog = (line: string) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "log", line }));
    }
  };

  const onStopped = () => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "stopped", status: session.status }));
    }
  };

  const onError = (msg: string) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "error", message: msg }));
    }
  };

  const onMeta = (meta: { startedAt: number; maxDuration: number }) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "meta", ...meta }));
    }
  };

  const onWarning = (message: string) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "warning", message }));
    }
  };

  const onVgaFrame = (frameData: string) => {
    if (ws.readyState === WebSocket.OPEN) {
      // Send VGA frame as binary-friendly message (base64 encoded RGB565)
      ws.send(JSON.stringify({ type: "vga_frame", data: frameData }));
    }
  };

  session.emitter.on("state", onState);
  session.emitter.on("log", onLog);
  session.emitter.on("stopped", onStopped);
  session.emitter.on("error", onError);
  session.emitter.on("meta", onMeta);
  session.emitter.on("warning", onWarning);
  session.emitter.on("vga_frame", onVgaFrame);

  // If session is already running, send meta immediately
  if (session.status === "running" && session.startedAt) {
    ws.send(JSON.stringify({ type: "meta", startedAt: session.startedAt, maxDuration: 600, hasVga: session.hasVga }));
  }

  // Handle incoming messages (switch/button input)
  ws.on("message", (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === "input" && msg.signal && msg.value !== undefined) {
        sessionManager.sendInput(sessionId, msg.signal, msg.value);
      }
    } catch {
      // Ignore malformed messages
    }
  });

  // Cleanup on disconnect
  ws.on("close", () => {
    console.log(`[VFEP-WS] Client ${userId} disconnected from session ${sessionId}`);
    session.emitter.off("state", onState);
    session.emitter.off("log", onLog);
    session.emitter.off("stopped", onStopped);
    session.emitter.off("error", onError);
    session.emitter.off("meta", onMeta);
    session.emitter.off("warning", onWarning);
    session.emitter.off("vga_frame", onVgaFrame);
  });
});

server.listen(PORT, () => {
  console.log(`[moddik-vfep] listening on http://localhost:${PORT}`);
  console.log(`[moddik-vfep] WebSocket at ws://localhost:${PORT}/ws/simulation`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("[moddik-vfep] shutting down...");
  await redis.quit();
  server.close();
});
