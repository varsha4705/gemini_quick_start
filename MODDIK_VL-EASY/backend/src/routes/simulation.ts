/**
 * Interactive simulation routes.
 *
 * POST   /api/simulation/start       → compile + start, return { sessionId }
 * GET    /api/simulation/:id/stream  → SSE stream of BoardState
 * POST   /api/simulation/:id/input   → { signal, value } → writes to VVP stdin
 * DELETE /api/simulation/:id         → stop + cleanup
 */

import { Router, type Request, type Response } from "express";
import { requireAuth } from "../lib/authMiddleware.js";
import { sessionManager } from "../simulation/SessionManager.js";

export const simulationRouter = Router();

// All simulation routes require authentication
simulationRouter.use(requireAuth);

// ── Input validation helpers ────────────────────────────────────────

/** Only allow safe characters in filenames and module names */
const SAFE_NAME = /^[a-zA-Z0-9_.\-]+$/;

function isValidSourceFile(f: unknown): f is { name: string; content: string } {
  if (!f || typeof f !== "object") return false;
  const obj = f as Record<string, unknown>;
  return (
    typeof obj.name === "string" &&
    obj.name.length > 0 &&
    obj.name.length <= 128 &&
    SAFE_NAME.test(obj.name) &&
    typeof obj.content === "string" &&
    obj.content.length > 0 &&
    obj.content.length <= 100_000
  );
}

// ── POST /api/simulation/start ──────────────────────────────────────

interface StartBody {
  sources: { name: string; content: string }[];
  topModule: string;
}

simulationRouter.post(
  "/start",
  async (req: Request<unknown, unknown, StartBody>, res: Response) => {
    const { sources, topModule } = req.body;

    if (!sources || !Array.isArray(sources) || sources.length === 0) {
      res.status(400).json({ error: "Missing required field: sources (non-empty array)" });
      return;
    }

    if (!topModule || typeof topModule !== "string" || !SAFE_NAME.test(topModule)) {
      res.status(400).json({ error: "Missing or invalid topModule (alphanumeric/underscore only)" });
      return;
    }

    if (sources.length > 20) {
      res.status(400).json({ error: "Too many source files (max 20)" });
      return;
    }

    for (const f of sources) {
      if (!isValidSourceFile(f)) {
        res.status(400).json({ error: `Invalid source file: name must be alphanumeric, content must be 1-100k chars` });
        return;
      }
    }

    try {
      const session = await sessionManager.start(sources, topModule);
      res.status(201).json({
        sessionId: session.id,
        status: session.status,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: "Simulation failed to start" });
      console.error("[simulation] start error:", msg);
    }
  }
);

// ── GET /api/simulation/:id/stream ──────────────────────────────────

simulationRouter.get("/:id/stream", (req: Request, res: Response) => {
  const session = sessionManager.get(req.params.id as string);
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Send current state immediately
  res.write(
    `data: ${JSON.stringify({
      type: "state",
      ...session.boardState,
    })}\n\n`
  );

  // Send buffered logs
  for (const line of session.logs) {
    res.write(`data: ${JSON.stringify({ type: "log", line })}\n\n`);
  }

  // If already stopped/error, notify and close
  if (session.status === "stopped" || session.status === "error") {
    res.write(
      `data: ${JSON.stringify({
        type: "stopped",
        status: session.status,
      })}\n\n`
    );
    res.end();
    return;
  }

  // Stream live events
  const { emitter } = session;

  const onState = (state: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify({ type: "state", ...state })}\n\n`);
  };

  const onLog = (line: string) => {
    res.write(`data: ${JSON.stringify({ type: "log", line })}\n\n`);
  };

  const onStopped = () => {
    res.write(
      `data: ${JSON.stringify({ type: "stopped", status: session.status })}\n\n`
    );
    cleanup();
    res.end();
  };

  const onError = (msg: string) => {
    res.write(
      `data: ${JSON.stringify({ type: "error", message: msg })}\n\n`
    );
    cleanup();
    res.end();
  };

  const cleanup = () => {
    emitter.off("state", onState);
    emitter.off("log", onLog);
    emitter.off("stopped", onStopped);
    emitter.off("error", onError);
  };

  emitter.on("state", onState);
  emitter.on("log", onLog);
  emitter.on("stopped", onStopped);
  emitter.on("error", onError);

  req.on("close", cleanup);
});

// ── POST /api/simulation/:id/input ──────────────────────────────────

/** Whitelist of valid input signals */
const VALID_SIGNALS = /^(sw\[\d{1,2}\]|btnU|btnC|btnD|btnL|btnR|btnReset)$/;

interface InputBody {
  signal: string;
  value: number;
}

simulationRouter.post(
  "/:id/input",
  (req: Request<{ id: string }, unknown, InputBody>, res: Response) => {
    const session = sessionManager.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    const { signal, value } = req.body;
    if (typeof signal !== "string" || !VALID_SIGNALS.test(signal)) {
      res.status(400).json({ error: "Invalid signal name" });
      return;
    }
    if (typeof value !== "number" || (value !== 0 && value !== 1)) {
      res.status(400).json({ error: "Value must be 0 or 1" });
      return;
    }

    const ok = sessionManager.sendInput(session.id, signal, value);
    if (!ok) {
      res.status(400).json({ error: "Simulation not running" });
      return;
    }

    res.json({ ok: true });
  }
);

// ── DELETE /api/simulation/:id ──────────────────────────────────────

simulationRouter.delete("/:id", (req: Request, res: Response) => {
  const session = sessionManager.get(req.params.id as string);
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  sessionManager.stop(session.id);
  res.json({ ok: true, status: "stopped" });
});
