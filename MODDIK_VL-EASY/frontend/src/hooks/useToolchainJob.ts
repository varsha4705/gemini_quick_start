"use client";

import { useCallback, useRef, useState } from "react";
import type { FlowStage, JobStatus, SSEEvent, SourceFile } from "@/types/flow";
import { getToken } from "@/lib/auth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface JobPayload {
  type: FlowStage;
  files: {
    sources: SourceFile[];
    testbench: SourceFile[];
    constraints: SourceFile[];
  };
  options: {
    topModule: string;
    targetDevice: string;
  };
}

interface UseToolchainJobReturn {
  status: JobStatus;
  logs: string[];
  result: Record<string, unknown> | null;
  start: (payload: JobPayload) => Promise<void>;
}

export function useToolchainJob(): UseToolchainJobReturn {
  const [status, setStatus] = useState<JobStatus>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (payload: JobPayload) => {
    // Abort any previous stream
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("running");
    setLogs([]);
    setResult(null);

    try {
      // Create the job
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json();
        setLogs((prev) => [...prev, `[ERROR] ${err.error || "Failed to create job"}`]);
        setStatus("error");
        return;
      }

      const { jobId } = await res.json();

      // Open SSE stream (pass token as query param since EventSource can't send headers)
      const streamUrl = token
        ? `${API_BASE}/api/jobs/${jobId}/stream?token=${encodeURIComponent(token)}`
        : `${API_BASE}/api/jobs/${jobId}/stream`;
      const evtSource = new EventSource(streamUrl);

      evtSource.onmessage = (event) => {
        try {
          const data: SSEEvent = JSON.parse(event.data);

          if (data.type === "log") {
            setLogs((prev) => [...prev, data.line]);
          } else if (data.type === "complete") {
            setStatus(data.success ? "success" : "error");
            setResult(data.result);
            evtSource.close();
          }
        } catch {
          // ignore parse errors
        }
      };

      evtSource.onerror = () => {
        evtSource.close();
        setStatus((prev) => (prev === "running" ? "error" : prev));
      };

      // Abort handler
      controller.signal.addEventListener("abort", () => {
        evtSource.close();
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setLogs((prev) => [...prev, `[ERROR] ${(err as Error).message}`]);
        setStatus("error");
      }
    }
  }, []);

  return { status, logs, result, start };
}
