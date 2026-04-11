import { Router, type Request, type Response } from "express";
import { jobManager, type JobType, type JobFiles, type JobOptions } from "../jobs/JobManager.js";
import { runLint } from "../services/verilator.js";
import { runSimulation } from "../services/icarus.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { EventEmitter } from "node:events";


export const jobsRouter = Router();

// All job routes require authentication
jobsRouter.use(requireAuth);

// Map of jobId → EventEmitter for SSE streaming
const jobEmitters = new Map<string, EventEmitter>();

// ── Input validation ────────────────────────────────────────────────

const SAFE_NAME = /^[a-zA-Z0-9_.\-]+$/;
const MAX_FILE_SIZE = 100_000; // 100KB per file
const MAX_FILES = 20;

function validateFiles(files: JobFiles): string | null {
  for (const category of [files.sources, files.testbench, files.constraints]) {
    if (!Array.isArray(category)) continue;
    if (category.length > MAX_FILES) return `Too many files (max ${MAX_FILES})`;
    for (const f of category) {
      if (!f.name || typeof f.name !== "string" || !SAFE_NAME.test(f.name)) {
        return `Invalid filename: ${f.name ?? "(empty)"}. Use alphanumeric, underscore, dash, dot only.`;
      }
      if (!f.content || typeof f.content !== "string" || f.content.length > MAX_FILE_SIZE) {
        return `File "${f.name}" content is missing or too large (max 100KB)`;
      }
    }
  }
  return null;
}

// ── POST /api/jobs — create and start a job ─────────────────────────

interface CreateJobBody {
  type: JobType;
  files: JobFiles;
  options: JobOptions;
}

jobsRouter.post("/", (req: Request<unknown, unknown, CreateJobBody>, res: Response) => {
  const { type, files, options } = req.body;

  if (!type || !files || !options) {
    res.status(400).json({ error: "Missing required fields: type, files, options" });
    return;
  }

  if (!["lint", "simulate"].includes(type)) {
    res.status(400).json({ error: `Unknown job type: ${type}` });
    return;
  }

  if (!options.topModule || typeof options.topModule !== "string" || !SAFE_NAME.test(options.topModule)) {
    res.status(400).json({ error: "Invalid topModule name (alphanumeric/underscore only)" });
    return;
  }

  const fileError = validateFiles(files);
  if (fileError) {
    res.status(400).json({ error: fileError });
    return;
  }

  const job = jobManager.create(type, files, options);
  job.status = "running";

  // Pick the right tool wrapper
  let toolResult: { emitter: EventEmitter };
  switch (type) {
    case "lint":
      toolResult = runLint(files.sources, options.topModule);
      break;
    case "simulate":
      toolResult = runSimulation(files.sources, files.testbench, options.topModule);
      break;
    default:
      res.status(400).json({ error: `Unknown job type: ${type}` });
      return;
  }


  // Wire up the emitter → JobManager
  const { emitter } = toolResult;

  emitter.on("log", (line: string) => {
    jobManager.appendLog(job.id, line);
  });

  emitter.on("complete", ({ success, result }: { success: boolean; result: Record<string, unknown> }) => {
    jobManager.setStatus(job.id, success ? "success" : "error");
    if (result) jobManager.setResult(job.id, result);
    // Clean up emitter after a delay
    setTimeout(() => jobEmitters.delete(job.id), 60_000);
  });

  emitter.on("error", (err: Error) => {
    jobManager.appendLog(job.id, `[ERROR] ${err.message}`);
    jobManager.setStatus(job.id, "error");
  });

  jobEmitters.set(job.id, emitter);

  res.status(201).json({ jobId: job.id, status: job.status });
});

// ── GET /api/jobs/:id — poll job status ─────────────────────────────

jobsRouter.get("/:id", (req: Request, res: Response) => {
  const job = jobManager.get(req.params.id as string);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.json({
    jobId: job.id,
    type: job.type,
    status: job.status,
    logs: job.logs,
    result: job.result,
  });
});

// ── GET /api/jobs/:id/stream — SSE log stream ──────────────────────

jobsRouter.get("/:id/stream", (req: Request, res: Response) => {
  const job = jobManager.get(req.params.id as string);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  // Set up SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Send existing logs first
  for (const line of job.logs) {
    res.write(`data: ${JSON.stringify({ type: "log", line })}\n\n`);
  }

  // If already complete, send final event and close
  if (job.status === "success" || job.status === "error") {
    res.write(
      `data: ${JSON.stringify({
        type: "complete",
        success: job.status === "success",
        result: job.result ?? {},
      })}\n\n`,
    );
    res.end();
    return;
  }

  // Stream new events
  const emitter = jobEmitters.get(job.id);
  if (!emitter) {
    res.end();
    return;
  }

  const onLog = (line: string) => {
    res.write(`data: ${JSON.stringify({ type: "log", line })}\n\n`);
  };

  const onComplete = ({ success, result }: { success: boolean; result: Record<string, unknown> }) => {
    res.write(`data: ${JSON.stringify({ type: "complete", success, result })}\n\n`);
    cleanup();
    res.end();
  };

  const onError = (err: Error) => {
    res.write(`data: ${JSON.stringify({ type: "complete", success: false, result: { error: err.message } })}\n\n`);
    cleanup();
    res.end();
  };

  const cleanup = () => {
    emitter.off("log", onLog);
    emitter.off("complete", onComplete);
    emitter.off("error", onError);
  };

  emitter.on("log", onLog);
  emitter.on("complete", onComplete);
  emitter.on("error", onError);

  // Handle client disconnect
  req.on("close", cleanup);
});
