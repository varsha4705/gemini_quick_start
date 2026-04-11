"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { apiFetch, API_BASE } from "@/lib/api";
import { getToken } from "@/lib/auth";

// ── Types ───────────────────────────────────────────────────────────

export type SimStatus = "idle" | "compiling" | "running" | "stopped" | "error";

export interface BoardState {
  led: number[];      // 16 LEDs
  sw: number[];       // 16 switches
  btn: number[];      // 6 buttons: [btnU, btnC, btnD, btnL, btnR, btnReset]
  seg: number;        // 7-segment segments (7 bits)
  an: number;         // 7-segment anodes (4 bits)
  time: number;       // Simulation time
}

const INITIAL_STATE: BoardState = {
  led: new Array(16).fill(0),
  sw: new Array(16).fill(0),
  btn: [0, 0, 0, 0, 0, 0],
  seg: 0,
  an: 0,
  time: 0,
};

// WebSocket base URL derived from API_BASE
const WS_BASE = API_BASE.replace(/^http/, "ws");

// ── Hook ────────────────────────────────────────────────────────────

/** Max board state updates per second sent to React (prevents render storm) */
const STATE_THROTTLE_MS = 33; // ~30fps
/** Max log entries to keep in state */
const MAX_LOG_ENTRIES = 500;

export function useSimulationSession() {
  const [status, setStatus] = useState<SimStatus>("idle");
  const [boardState, setBoardState] = useState<BoardState>(INITIAL_STATE);
  const [logs, setLogs] = useState<string[]>([]);
  const sessionIdRef = useRef<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Throttle: buffer the latest state and flush at ~30fps
  const pendingStateRef = useRef<BoardState | null>(null);
  const throttleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanup = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (throttleTimerRef.current) {
      clearTimeout(throttleTimerRef.current);
      throttleTimerRef.current = null;
    }
    pendingStateRef.current = null;
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const start = useCallback(
    async (
      sources: { name: string; content: string }[],
      topModule: string
    ) => {
      cleanup();
      setStatus("compiling");
      setLogs([]);
      setBoardState(INITIAL_STATE);

      try {
        // Start simulation session via REST
        const res = await apiFetch<{ sessionId: string; status: string }>(
          "/api/simulation/start",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sources, topModule }),
          }
        );

        sessionIdRef.current = res.sessionId;

        // Connect via WebSocket for real-time streaming (include auth token)
        const token = getToken();
        const ws = new WebSocket(
          `${WS_BASE}/ws/simulation?sessionId=${res.sessionId}&token=${encodeURIComponent(token ?? "")}`
        );
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            switch (data.type) {
              case "state": {
                // Throttle state updates to ~30fps to prevent React render storm
                const newState: BoardState = {
                  led: data.led ?? INITIAL_STATE.led,
                  sw: data.sw ?? INITIAL_STATE.sw,
                  btn: data.btn ?? INITIAL_STATE.btn,
                  seg: data.seg ?? INITIAL_STATE.seg,
                  an: data.an ?? INITIAL_STATE.an,
                  time: data.time ?? INITIAL_STATE.time,
                };
                pendingStateRef.current = newState;

                if (!throttleTimerRef.current) {
                  throttleTimerRef.current = setTimeout(() => {
                    throttleTimerRef.current = null;
                    if (pendingStateRef.current) {
                      setBoardState(pendingStateRef.current);
                      pendingStateRef.current = null;
                    }
                  }, STATE_THROTTLE_MS);
                }
                setStatus("running");
                break;
              }

              case "log":
                setLogs((prev) => {
                  const next = [...prev, data.line];
                  // Cap log entries to prevent unbounded memory growth
                  return next.length > MAX_LOG_ENTRIES
                    ? next.slice(next.length - MAX_LOG_ENTRIES)
                    : next;
                });
                break;

              case "stopped":
                // Flush any pending state before stopping
                if (pendingStateRef.current) {
                  setBoardState(pendingStateRef.current);
                  pendingStateRef.current = null;
                }
                setStatus("stopped");
                ws.close();
                break;

              case "error":
                setStatus("error");
                setLogs((prev) => [...prev, `[error] ${data.message}`]);
                ws.close();
                break;
            }
          } catch {
            // Ignore parse errors
          }
        };

        ws.onerror = () => {
          setStatus((prev) => (prev === "running" ? "stopped" : "error"));
        };

        ws.onclose = () => {
          // If still running, mark as stopped
          setStatus((prev) => (prev === "running" ? "stopped" : prev));
        };
      } catch (err) {
        setStatus("error");
        setLogs((prev) => [
          ...prev,
          `[error] ${err instanceof Error ? err.message : String(err)}`,
        ]);
      }
    },
    [cleanup]
  );

  /**
   * Send input to the simulation via WebSocket (preferred) or REST fallback.
   */
  const sendInput = useCallback(
    (signal: string, value: number) => {
      // Try WebSocket first (faster, bidirectional)
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "input", signal, value })
        );
        return;
      }

      // REST fallback
      if (!sessionIdRef.current) return;
      apiFetch(`/api/simulation/${sessionIdRef.current}/input`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signal, value }),
      }).catch(() => {
        // Non-critical
      });
    },
    []
  );

  const stop = useCallback(async () => {
    cleanup();
    if (!sessionIdRef.current) return;
    try {
      await apiFetch(`/api/simulation/${sessionIdRef.current}`, {
        method: "DELETE",
      });
    } catch {
      // Cleanup failed — non-critical
    }
    setStatus("stopped");
    sessionIdRef.current = null;
  }, [cleanup]);

  return { status, boardState, logs, start, sendInput, stop };
}
