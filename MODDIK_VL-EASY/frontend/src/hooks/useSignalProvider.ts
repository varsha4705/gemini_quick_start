"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { VirtualFPGADriver, type RawSignalState, type BoardRenderState } from "@/lib/VirtualFPGADriver";
import { SimulationClock } from "@/lib/SimulationClock";
import type { SignalTimeline } from "@/types/flow";
import { getToken } from "@/lib/auth";

// ── Types ───────────────────────────────────────────────────────────

export type ProviderMode = "idle" | "vcd-playback" | "vpi-live";
export type PlaybackState = "stopped" | "playing" | "paused";

const EMPTY_RAW: RawSignalState = {
    led: new Array(16).fill(0),
    sw: new Array(16).fill(0),
    btn: [0, 0, 0, 0, 0, 0],
    seg: 0,
    an: 0,
    time: 0,
};

// ── Signal Provider API ─────────────────────────────────────────────

export interface SignalProviderAPI {
    /** Clean render state from driver (board consumes THIS, not raw signals) */
    renderState: BoardRenderState;
    /** Raw signal state (for debug/inspector) */
    rawState: RawSignalState;
    mode: ProviderMode;
    playback: PlaybackState;
    logs: string[];
    speed: number;
    totalTime: number;
    /** Epoch ms when VPI simulation started running */
    startedAt: number | null;
    /** Max session duration in seconds (safety cap) */
    maxDuration: number;
    /** Whether VGA signals are detected in the current design */
    hasVga: boolean;
    /** Latest VGA frame data (base64-encoded RGB565), null if no frame */
    vgaFrame: string | null;

    startVCDPlayback: (timeline: SignalTimeline) => void;
    startVPILive: (sessionId: string) => void;
    stop: () => void;

    play: () => void;
    pause: () => void;
    seek: (time: number) => void;
    setSpeed: (speed: number) => void;

    sendInput: (signal: string, value: number) => void;
}

// ── Incremental VCD Pointer (P5: O(1) per frame) ───────────────────

/**
 * Instead of scanning the entire timeline every frame,
 * maintain a pointer per signal. Only advance forward.
 * Seeking resets pointers.
 */
interface SignalPointer {
    signalIdx: number;
    valueIdx: number;
}

function createPointers(timeline: SignalTimeline): SignalPointer[] {
    return timeline.signals.map((_, i) => ({ signalIdx: i, valueIdx: 0 }));
}

function sampleAtTime(
    timeline: SignalTimeline,
    pointers: SignalPointer[],
    time: number
): RawSignalState {
    const leds = new Array(16).fill(0);
    let seg = 0;
    let an = 0;

    for (const ptr of pointers) {
        const signal = timeline.signals[ptr.signalIdx];
        if (!signal || signal.values.length === 0) continue;

        // Advance pointer forward to current time (O(1) amortized)
        while (
            ptr.valueIdx < signal.values.length - 1 &&
            signal.values[ptr.valueIdx + 1].time <= time
        ) {
            ptr.valueIdx++;
        }

        const value = signal.values[ptr.valueIdx]?.value ?? "0";
        const name = signal.name.split(".").pop() || signal.name;

        // Map to board signals
        const ledMatch = name.match(/^led\[(\d+)\]$/i);
        if (ledMatch) {
            const idx = parseInt(ledMatch[1], 10);
            if (idx >= 0 && idx < 16) leds[idx] = value === "1" ? 1 : 0;
            continue;
        }

        if (/^led$/i.test(name) && signal.width > 1) {
            const padded = value.padStart(signal.width, "0");
            for (let i = 0; i < Math.min(padded.length, 16); i++) {
                leds[i] = padded[padded.length - 1 - i] === "1" ? 1 : 0;
            }
            continue;
        }

        if (/^led$/i.test(name) && signal.width === 1) {
            leds[0] = value === "1" ? 1 : 0;
            continue;
        }

        if (/^seg$/i.test(name)) {
            seg = parseInt(value.replace(/[^01]/g, "0"), 2) & 0x7f;
            continue;
        }

        if (/^an$/i.test(name)) {
            an = parseInt(value.replace(/[^01]/g, "0"), 2) & 0x0f;
            continue;
        }
    }

    return { led: leds, sw: new Array(16).fill(0), btn: [0, 0, 0, 0, 0, 0], seg, an, time };
}

// ── Hook ────────────────────────────────────────────────────────────

const INITIAL_RENDER: BoardRenderState = {
    leds: new Array(16).fill(false),
    switches: new Array(16).fill(false),
    digits: Array.from({ length: 4 }, () => new Array(7).fill(false)),
    digitActive: new Array(4).fill(false),
    digitHint: new Array(4).fill(null),
    time: 0,
    clockRunning: false,
};

export function useSignalProvider(): SignalProviderAPI {
    const [renderState, setRenderState] = useState<BoardRenderState>(INITIAL_RENDER);
    const [rawState, setRawState] = useState<RawSignalState>(EMPTY_RAW);
    const [mode, setMode] = useState<ProviderMode>("idle");
    const [playback, setPlayback] = useState<PlaybackState>("stopped");
    const [speed, setSpeedState] = useState(1);
    const [totalTime, setTotalTime] = useState(0);
    const [logs, setLogs] = useState<string[]>([]);
    const [startedAt, setStartedAt] = useState<number | null>(null);
    const [maxDuration, setMaxDuration] = useState(600);
    const [hasVga, setHasVga] = useState(false);
    const [vgaFrame, setVgaFrame] = useState<string | null>(null);

    // Core instances (stable refs)
    const driverRef = useRef(new VirtualFPGADriver());
    const clockRef = useRef(new SimulationClock());

    // VCD data
    const timelineRef = useRef<SignalTimeline | null>(null);
    const pointersRef = useRef<SignalPointer[]>([]);

    // Animation loop
    const rafRef = useRef<number | null>(null);

    // Track last sim time across frames (avoids stale closure on React state)
    const lastSimTimeRef = useRef(0);

    // WebSocket
    const wsRef = useRef<WebSocket | null>(null);
    // Track active session for proper backend cleanup
    const sessionIdRef = useRef<string | null>(null);

    // VPI live throttle: buffer latest state and flush at ~30fps
    const pendingVpiStateRef = useRef<RawSignalState | null>(null);
    const vpiThrottleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    const WS_BASE = API_BASE.replace(/^http/, "ws");

    // ── P4: Safe Provider Switching ─────────────────────────────────

    const teardown = useCallback(() => {
        // Stop animation
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        // Clear VPI throttle timer
        if (vpiThrottleRef.current) {
            clearTimeout(vpiThrottleRef.current);
            vpiThrottleRef.current = null;
        }
        pendingVpiStateRef.current = null;
        // Close WebSocket
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
        // Stop backend session (kill VVP process)
        if (sessionIdRef.current) {
            const token = getToken();
            fetch(`${API_BASE}/api/simulation/${sessionIdRef.current}`, {
                method: "DELETE",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            }).catch(() => {});
            sessionIdRef.current = null;
        }
        // Reset driver + clock (flush state)
        driverRef.current.reset();
        clockRef.current.reset();
        // Clear VCD data
        timelineRef.current = null;
        pointersRef.current = [];
        lastSimTimeRef.current = 0;
        setStartedAt(null);
    }, [API_BASE]);

    // ── VCD Playback Engine (P5: incremental) ─────────────────────

    const vcdTick = useCallback((wallMs: number) => {
        const timeline = timelineRef.current;
        const clock = clockRef.current;
        if (!timeline) return;

        // Advance clock
        const simTime = clock.tick(wallMs);

        // If the clock auto-paused (reached end of non-looping timeline),
        // do one final render and stop the RAF loop.
        if (clock.state === "paused" || clock.state === "stopped") {
            // Final render at the end position
            const raw = sampleAtTime(timeline, pointersRef.current, simTime);
            setRawState(raw);
            const rendered = driverRef.current.update(raw, wallMs);
            setRenderState(rendered);
            lastSimTimeRef.current = simTime;
            // Stop the RAF loop — play() will restart it if needed
            rafRef.current = null;
            setPlayback("paused");
            return;
        }

        // If we looped, reset pointers (seek back to start)
        if (simTime < lastSimTimeRef.current) {
            pointersRef.current = createPointers(timeline);
        }
        lastSimTimeRef.current = simTime;

        // Sample signals at current time (O(1) amortized via pointers)
        const raw = sampleAtTime(timeline, pointersRef.current, simTime);
        setRawState(raw);

        // Drive through FPGA driver → clean render state
        const rendered = driverRef.current.update(raw, wallMs);
        setRenderState(rendered);

        // Continue loop
        rafRef.current = requestAnimationFrame(vcdTick);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Public API ──────────────────────────────────────────────────

    const startVCDPlayback = useCallback((timeline: SignalTimeline) => {
        // P4: safe teardown first
        teardown();

        timelineRef.current = timeline;
        pointersRef.current = createPointers(timeline);
        lastSimTimeRef.current = 0;

        const clock = clockRef.current;
        clock.setTotalTime(timeline.totalTime);

        // Auto-calculate timeScale so the full timeline plays over ~5 seconds at 1x speed.
        // Without this, the default timeScale (1000) makes short simulations (e.g. 200ns)
        // cycle through 83+ times per frame, causing rapid flickering on the 3D board.
        const TARGET_PLAYBACK_DURATION_MS = 5000;
        const autoTimeScale = Math.max(0.01, timeline.totalTime / TARGET_PLAYBACK_DURATION_MS);
        clock.setTimeScale(autoTimeScale);

        // Don't loop by default — play once and pause at the end.
        // Users can still seek back to replay.
        clock.setLoop(false);

        clock.setSpeed(1);
        clock.play();

        setTotalTime(timeline.totalTime);
        setMode("vcd-playback");
        setPlayback("playing");
        setSpeedState(1);
        setLogs([`[VFEP] VCD playback: ${timeline.signals.length} signals, ${timeline.totalTime} time units`]);

        // Start animation loop
        rafRef.current = requestAnimationFrame(vcdTick);
    }, [teardown, vcdTick]);

    const startVPILive = useCallback((sessionId: string) => {
        teardown();

        sessionIdRef.current = sessionId;
        setMode("vpi-live");
        setPlayback("stopped");
        setRenderState(INITIAL_RENDER);
        setLogs([`[VFEP] VPI live session: ${sessionId}`]);

        const token = getToken();
        const ws = new WebSocket(`${WS_BASE}/ws/simulation?sessionId=${sessionId}&token=${encodeURIComponent(token ?? "")}`);
        wsRef.current = ws;

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === "state") {
                    const raw: RawSignalState = {
                        led: data.led ?? EMPTY_RAW.led,
                        sw: data.sw ?? EMPTY_RAW.sw,
                        btn: data.btn ?? EMPTY_RAW.btn,
                        seg: data.seg ?? 0,
                        an: data.an ?? 0,
                        time: data.time ?? 0,
                    };
                    // Throttle: buffer latest state, flush at ~30fps
                    pendingVpiStateRef.current = raw;
                    if (!vpiThrottleRef.current) {
                        vpiThrottleRef.current = setTimeout(() => {
                            vpiThrottleRef.current = null;
                            const pending = pendingVpiStateRef.current;
                            if (pending) {
                                pendingVpiStateRef.current = null;
                                setRawState(pending);
                                const rendered = driverRef.current.update(pending, performance.now());
                                setRenderState(rendered);
                            }
                        }, 33); // ~30fps
                    }
                } else if (data.type === "log") {
                    setLogs((prev) => {
                        const next = [...prev, data.line];
                        return next.length > 300 ? next.slice(-300) : next;
                    });
                } else if (data.type === "meta") {
                    setStartedAt(data.startedAt);
                    setMaxDuration(data.maxDuration);
                    if (data.hasVga !== undefined) setHasVga(!!data.hasVga);
                } else if (data.type === "vga_frame") {
                    // VGA frame data — update directly (already throttled by backend)
                    setVgaFrame(data.data);
                } else if (data.type === "warning") {
                    setLogs((prev) => [...prev, `[WARNING] ${data.message}`]);
                } else if (data.type === "stopped") {
                    // Flush any pending state so the final board output is visible
                    const pending = pendingVpiStateRef.current;
                    if (pending) {
                        pendingVpiStateRef.current = null;
                        setRawState(pending);
                        const rendered = driverRef.current.update(pending, performance.now());
                        setRenderState(rendered);
                    }
                    // Keep render state (don't reset!) so the 3D board shows final output
                    setMode("idle");
                    setStartedAt(null);
                    sessionIdRef.current = null;
                    setLogs((prev) => [...prev, "[VFEP] Session stopped"]);
                } else if (data.type === "error") {
                    setLogs((prev) => [...prev, `[error] ${data.message}`]);
                }
            } catch { /* ignore */ }
        };

        ws.onerror = () => setMode("idle");
        ws.onclose = () => {
            // Flush pending state before going idle
            const pending = pendingVpiStateRef.current;
            if (pending) {
                pendingVpiStateRef.current = null;
                setRawState(pending);
                const rendered = driverRef.current.update(pending, performance.now());
                setRenderState(rendered);
            }
            setMode((prev) => (prev === "vpi-live" ? "idle" : prev));
            setStartedAt(null);
        };
    }, [teardown, WS_BASE]);

    const stop = useCallback(() => {
        // Flush any pending VPI state before tearing down
        const pending = pendingVpiStateRef.current;
        if (pending) {
            pendingVpiStateRef.current = null;
            setRawState(pending);
            const rendered = driverRef.current.update(pending, performance.now());
            setRenderState(rendered);
        }
        teardown();
        setMode("idle");
        setPlayback("stopped");
        // Don't reset renderState — keep the final board output visible
        // User can click "Program Board" again to restart
    }, [teardown]);

    const play = useCallback(() => {
        if (mode !== "vcd-playback") return;
        clockRef.current.play();
        setPlayback("playing");
        if (rafRef.current === null) {
            rafRef.current = requestAnimationFrame(vcdTick);
        }
    }, [mode, vcdTick]);

    const pause = useCallback(() => {
        clockRef.current.pause();
        setPlayback("paused");
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
    }, []);

    const seek = useCallback((time: number) => {
        clockRef.current.seek(time);
        // Reset pointers for backward seek
        lastSimTimeRef.current = time;
        if (timelineRef.current) {
            pointersRef.current = createPointers(timelineRef.current);
            // Advance pointers to new time
            const raw = sampleAtTime(timelineRef.current, pointersRef.current, time);
            setRawState(raw);
            const rendered = driverRef.current.update(raw, performance.now());
            setRenderState(rendered);
        }
    }, []);

    const setSpeed = useCallback((s: number) => {
        clockRef.current.setSpeed(s);
        setSpeedState(s);
    }, []);

    const sendInput = useCallback((signal: string, value: number) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: "input", signal, value }));
        }
    }, []);

    // Cleanup on unmount
    useEffect(() => () => teardown(), [teardown]);

    return {
        renderState, rawState, mode, playback, logs, speed, totalTime,
        startedAt, maxDuration, hasVga, vgaFrame,
        startVCDPlayback, startVPILive, stop,
        play, pause, seek, setSpeed,
        sendInput,
    };
}
