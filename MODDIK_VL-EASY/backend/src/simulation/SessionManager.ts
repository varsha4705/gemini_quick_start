/**
 * Interactive simulation session manager for VFEP.
 *
 * Manages persistent Icarus VVP processes with VPI bridge for real-time
 * switch/button → LED/7-seg interaction on the Basys3 Digital Twin.
 *
 * Basys3 IO mapping:
 *   - 16 LEDs:     led[15:0]
 *   - 16 switches: sw[15:0]
 *   - 5 buttons:   btnU, btnC, btnD, btnL, btnR
 *   - 1 reset:     btnReset
 *   - 7-segment:   seg[6:0], an[3:0]
 *   - Clock:       clk (100 MHz)
 */

import { v4 as uuidv4 } from "uuid";
import { spawn, execSync, type ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { writeFile, mkdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  generateWrapper,
  extractPorts,
} from "./wrapperGen.js";

// ── Toolchain config ────────────────────────────────────────────────

const TOOLCHAIN_MODE = process.env.TOOLCHAIN_MODE || "local";
const TOOLCHAIN_CONTAINER = process.env.TOOLCHAIN_CONTAINER || "moddik-toolchain";
/** Shared volume mount point inside the container */
const DOCKER_WORK_DIR = "/work";
/** Local path that maps to the shared Docker volume (Windows) */
const LOCAL_WORK_ROOT = process.env.TOOLCHAIN_WORK_DIR || path.join(os.tmpdir(), "vfep-work");

function isDocker(): boolean {
  return TOOLCHAIN_MODE === "docker";
}

/** Find vpi_bridge.vpi — works from both src/ (tsx dev) and dist/ (prod) */
function findVpiPath(): string {
  // Try __dirname first (works in prod when running from dist/)
  const here = path.resolve(__dirname, "vpi_bridge.vpi");
  if (existsSync(here)) return here;
  // Dev mode: __dirname is src/simulation, VPI is in dist/simulation
  const dist = path.resolve(__dirname, "../../dist/simulation/vpi_bridge.vpi");
  if (existsSync(dist)) return dist;
  throw new Error("VPI bridge not found. Compile: docker exec moddik-toolchain bash -c 'cd /tmp && iverilog-vpi vpi_bridge.c'");
}

// ── Types ───────────────────────────────────────────────────────────

export type SimStatus = "compiling" | "running" | "stopped" | "error";

export interface BoardState {
  led: number[];      // 16 LEDs
  sw: number[];       // 16 switches
  btn: number[];      // 6 buttons: [btnU, btnC, btnD, btnL, btnR, btnReset]
  seg: number;        // 7-segment segments (7 bits)
  an: number;         // 7-segment anodes (4 bits)
  time: number;       // Simulation time
  ready?: boolean;
  vga?: boolean;      // Whether VGA signals were detected
}

export interface SimSession {
  id: string;
  status: SimStatus;
  emitter: EventEmitter;
  process: ChildProcess | null;
  boardState: BoardState;
  logs: string[];
  workDir: string;
  createdAt: Date;
  /** Epoch ms when simulation entered "running" state */
  startedAt: number | null;
  tickInterval: ReturnType<typeof setInterval> | null;
  /** Safety-cap timer for server protection */
  watchdog: ReturnType<typeof setTimeout> | null;
  /** Warning timer before auto-stop */
  watchdogWarning: ReturnType<typeof setTimeout> | null;
  /** Event rate tracking */
  eventCount: number;
  eventResetInterval: ReturnType<typeof setInterval> | null;
  /** Whether stdin is draining (backpressure) */
  stdinDraining: boolean;
  /** Whether VGA signals were detected in the design */
  hasVga: boolean;
}

// ── Basys3 default state ────────────────────────────────────────────

const INITIAL_BOARD_STATE: BoardState = {
  led: new Array(16).fill(0),
  sw: new Array(16).fill(0),
  btn: [0, 0, 0, 0, 0, 0], // btnU, btnC, btnD, btnL, btnR, btnReset
  seg: 0,
  an: 0,
  time: 0,
};

// ── P8: Runtime protection constants ────────────────────────────────

/** Maximum simulation runtime before auto-stop (seconds) — safety cap for server protection */
const MAX_SIM_DURATION_SEC = 600; // 10 minutes
/** Warning before auto-stop (seconds before end) */
const WARN_BEFORE_STOP_SEC = 60;
/** Maximum state events per second (prevents browser flooding) */
const MAX_EVENTS_PER_SEC = 60;
/** Tick interval in ms — how often we send TICK commands to VVP */
const TICK_INTERVAL_MS = 50;
/** Compilation timeout (seconds) */
const COMPILE_TIMEOUT_SEC = 15;

// ── Session Manager ─────────────────────────────────────────────────

class SessionManager {
  private sessions = new Map<string, SimSession>();
  private cleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();

  async start(
    sources: { name: string; content: string }[],
    topModule: string
  ): Promise<SimSession> {
    const id = `sim_${uuidv4().slice(0, 8)}`;
    const workDir = path.join(os.tmpdir(), `vfep-${id}`);
    await mkdir(workDir, { recursive: true });

    const emitter = new EventEmitter();
    emitter.setMaxListeners(20); // Allow multiple WS clients per session without warnings
    // Prevent crash if "error" is emitted before any WS client attaches a listener
    emitter.on("error", (msg) => {
      console.error(`[VFEP] Session error: ${msg}`);
    });
    const session: SimSession = {
      id,
      status: "compiling",
      emitter,
      process: null,
      boardState: { ...INITIAL_BOARD_STATE, led: [...INITIAL_BOARD_STATE.led], sw: [...INITIAL_BOARD_STATE.sw], btn: [...INITIAL_BOARD_STATE.btn] },
      logs: [],
      workDir,
      createdAt: new Date(),
      startedAt: null,
      tickInterval: null,
      watchdog: null,
      watchdogWarning: null,
      eventCount: 0,
      eventResetInterval: null,
      stdinDraining: false,
      hasVga: false,
    };

    this.sessions.set(id, session);

    try {
      await this.compile(session, sources, topModule);
      await this.run(session);
    } catch (err) {
      session.status = "error";
      const msg = err instanceof Error ? err.message : String(err);
      session.logs.push(`[error] ${msg}`);
      emitter.emit("error", msg);
    }

    // Auto-cleanup after 10 minutes of inactivity
    this.scheduleCleanup(id, 10 * 60 * 1000);

    return session;
  }

  get(id: string): SimSession | undefined {
    return this.sessions.get(id);
  }

  sendInput(id: string, signal: string, value: number): boolean {
    const session = this.sessions.get(id);
    if (!session || !session.process || session.status !== "running") {
      return false;
    }

    // Update local board state
    const swMatch = signal.match(/^sw\[(\d+)\]$/);
    if (swMatch) {
      const idx = parseInt(swMatch[1], 10);
      if (idx >= 0 && idx < 16) {
        session.boardState.sw[idx] = value;
      }
    }

    const btnMap: Record<string, number> = {
      btnU: 0, btnC: 1, btnD: 2, btnL: 3, btnR: 4, btnReset: 5,
    };
    if (signal in btnMap) {
      session.boardState.btn[btnMap[signal]] = value;
    }

    // Send to VPI bridge with backpressure awareness
    this.safeStdinWrite(session, `SET ${signal} ${value}\n`);
    return true;
  }

  /**
   * Write to process stdin with backpressure handling and error safety.
   * Skips the write if the buffer is full (draining) to prevent deadlock.
   */
  private safeStdinWrite(session: SimSession, data: string): boolean {
    if (!session.process?.stdin || session.process.stdin.destroyed) return false;
    if (session.stdinDraining) return false; // Skip if buffer is full

    try {
      const canContinue = session.process.stdin.write(data);
      if (!canContinue) {
        // Buffer is full — pause writes until drained
        session.stdinDraining = true;
        session.process.stdin.once("drain", () => {
          session.stdinDraining = false;
        });
      }
      return true;
    } catch {
      // stdin closed or process crashed — stop the session
      if (session.status === "running") {
        session.logs.push("[VFEP] Process stdin write failed — stopping");
        this.stop(session.id);
      }
      return false;
    }
  }

  stop(id: string): void {
    const session = this.sessions.get(id);
    if (!session) return;

    if (session.tickInterval) {
      clearInterval(session.tickInterval);
      session.tickInterval = null;
    }

    // Clear watchdog, warning, and event rate timer
    if (session.watchdog) {
      clearTimeout(session.watchdog);
      session.watchdog = null;
    }
    if (session.watchdogWarning) {
      clearTimeout(session.watchdogWarning);
      session.watchdogWarning = null;
    }
    if (session.eventResetInterval) {
      clearInterval(session.eventResetInterval);
      session.eventResetInterval = null;
    }

    if (session.process) {
      // Try graceful quit, with forced kill fallback
      try {
        session.process.stdin?.write("QUIT\n");
      } catch {
        // stdin already closed — force kill immediately
      }
      const proc = session.process;
      setTimeout(() => {
        if (proc && !proc.killed) {
          proc.kill("SIGTERM");
          // Final fallback: SIGKILL after another second
          setTimeout(() => {
            if (!proc.killed) proc.kill("SIGKILL");
          }, 1000);
        }
      }, 1000);
    }

    session.status = "stopped";
    session.emitter.emit("stopped");
    this.clearCleanup(id);
    this.scheduleCleanup(id, 30 * 1000);
  }

  // ── Private Methods ─────────────────────────────────────────────

  private async compile(
    session: SimSession,
    sources: { name: string; content: string }[],
    topModule: string
  ): Promise<void> {
    // Ensure all files have a Verilog extension so iverilog recognises them
    const normalizedSources = sources.map((f) => ({
      ...f,
      name: /\.(sv|v)$/i.test(f.name) ? f.name : `${f.name}.v`,
    }));

    // Write source files to workDir
    for (const src of normalizedSources) {
      await writeFile(path.join(session.workDir, src.name), src.content);
    }

    // Extract ports from the top module source
    const topSource = normalizedSources.find((s) => s.name.endsWith(".v") || s.name.endsWith(".sv"))?.content || "";
    const ports = extractPorts(topSource, topModule);

    // Generate Basys3 wrapper testbench
    const wrapper = generateWrapper({ topModule, ports });
    await writeFile(path.join(session.workDir, "wrapper.v"), wrapper);

    const sourceFiles = normalizedSources.map((s) => s.name);
    const iverilogArgs = ["-o", "sim.vvp", "-s", "wrapper", "wrapper.v", ...sourceFiles];

    session.logs.push(`[VFEP] iverilog ${iverilogArgs.join(" ")}`);
    session.emitter.emit("log", `iverilog ${iverilogArgs.join(" ")}`);

    if (isDocker()) {
      // Docker mode: copy files to shared volume, exec in container
      const dockerSubDir = `vfep-${session.id}`;
      const dockerWorkPath = `${DOCKER_WORK_DIR}/${dockerSubDir}`;

      try {
        // Create dir inside container
        execSync(`docker exec ${TOOLCHAIN_CONTAINER} mkdir -p ${dockerWorkPath}`, { timeout: 5000 });

        // Copy each file into the container
        for (const src of normalizedSources) {
          execSync(`docker cp "${path.join(session.workDir, src.name)}" ${TOOLCHAIN_CONTAINER}:${dockerWorkPath}/${src.name}`, { timeout: 5000 });
        }
        execSync(`docker cp "${path.join(session.workDir, "wrapper.v")}" ${TOOLCHAIN_CONTAINER}:${dockerWorkPath}/wrapper.v`, { timeout: 5000 });

        // Run iverilog inside container
        const result = execSync(
          `docker exec --workdir="${dockerWorkPath}" ${TOOLCHAIN_CONTAINER} iverilog ${iverilogArgs.join(" ")}`,
          { timeout: COMPILE_TIMEOUT_SEC * 1000, encoding: "utf-8" }
        );
        if (result) session.logs.push(result);

        // Copy compiled output back to local workDir
        execSync(`docker cp ${TOOLCHAIN_CONTAINER}:${dockerWorkPath}/sim.vvp "${path.join(session.workDir, "sim.vvp")}"`, { timeout: 5000 });

        session.logs.push("[VFEP] Compilation successful (Docker)");
        session.emitter.emit("log", "Compilation successful (Docker)");
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        session.logs.push(`[VFEP] Docker compilation failed: ${msg}`);
        session.emitter.emit("log", `Docker compilation failed: ${msg}`);
        throw new Error(`Docker iverilog failed: ${msg}`);
      }
    } else {
      // Local mode: spawn iverilog directly
      return new Promise<void>((resolve, reject) => {
        const proc = spawn("iverilog", iverilogArgs, {
          cwd: session.workDir,
          shell: false,
        });

        let stderr = "";
        proc.stderr?.on("data", (data: Buffer) => {
          stderr += data.toString();
        });

        proc.on("close", (code) => {
          if (code !== 0) {
            session.logs.push(`[VFEP] Compilation failed:\n${stderr}`);
            session.emitter.emit("log", `Compilation failed:\n${stderr}`);
            reject(new Error(`iverilog exited with code ${code}: ${stderr}`));
          } else {
            session.logs.push("[VFEP] Compilation successful");
            session.emitter.emit("log", "Compilation successful");
            resolve();
          }
        });

        proc.on("error", (err) => {
          reject(new Error(`Failed to spawn iverilog: ${err.message}. Is iverilog installed? Try TOOLCHAIN_MODE=docker`));
        });
      });
    }
  }

  private async run(session: SimSession): Promise<void> {
    let proc: ChildProcess;

    if (isDocker()) {
      // Docker mode: copy sim.vvp + vpi_bridge.vpi into container, run vvp there
      const dockerSubDir = `vfep-${session.id}`;
      const dockerWorkPath = `${DOCKER_WORK_DIR}/${dockerSubDir}`;
      const vpiPath = findVpiPath();

      try {
        execSync(`docker exec ${TOOLCHAIN_CONTAINER} mkdir -p ${dockerWorkPath}`, { timeout: 5000 });
        execSync(`docker cp "${path.join(session.workDir, "sim.vvp")}" ${TOOLCHAIN_CONTAINER}:${dockerWorkPath}/sim.vvp`, { timeout: 5000 });
        execSync(`docker cp "${vpiPath}" ${TOOLCHAIN_CONTAINER}:${dockerWorkPath}/vpi_bridge.vpi`, { timeout: 5000 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Failed to copy files to Docker: ${msg}`);
      }

      const dockerArgs = [
        "exec", "-i",
        TOOLCHAIN_CONTAINER,
        "bash", "-c",
        `cd ${dockerWorkPath} && vvp -M. -m vpi_bridge sim.vvp`,
      ];

      session.logs.push(`[VFEP] docker ${dockerArgs.join(" ")}`);
      session.emitter.emit("log", `Starting VFEP simulation (Docker): vvp -M. -m vpi_bridge sim.vvp`);

      proc = spawn("docker", dockerArgs, {
        shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      });
    } else {
      // Local mode: run vvp directly
      const vpiPath = findVpiPath();
      const args = ["-M", path.dirname(vpiPath), "-m", "vpi_bridge", "sim.vvp"];

      session.logs.push(`[VFEP] vvp ${args.join(" ")}`);
      session.emitter.emit("log", `Starting VFEP simulation: vvp ${args.join(" ")}`);

      proc = spawn("vvp", args, {
        cwd: session.workDir,
        shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      });
    }

    session.process = proc;

    // Parse stdout for STATE JSON messages
    let stdoutBuf = "";
    proc.stdout?.on("data", (data: Buffer) => {
      stdoutBuf += data.toString();
      const lines = stdoutBuf.split("\n");
      stdoutBuf = lines.pop() || "";

      for (const line of lines) {
        // Debug: log all non-STATE lines and first few chars of each line
        if (!line.startsWith("STATE ")) {
          console.log(`[VFEP-stdout] ${line.slice(0, 120)}${line.length > 120 ? `... (${line.length} chars)` : ""}`);
        }
        if (line.startsWith("STATE ")) {
          try {
            const state = JSON.parse(line.slice(6)) as BoardState;
            if (state.ready) {
              session.status = "running";
              session.startedAt = Date.now();
              session.hasVga = !!state.vga;
              console.log(`[VFEP] Ready state received: vga=${state.vga}, hasVga=${session.hasVga}`);
              session.emitter.emit("ready");
              session.emitter.emit("log", `VFEP Digital Twin ready — running like a real board${state.vga ? " (VGA output detected)" : ""}`);

              // Emit meta info so frontend knows timing budget and VGA capability
              session.emitter.emit("meta", {
                startedAt: session.startedAt,
                maxDuration: MAX_SIM_DURATION_SEC,
                hasVga: session.hasVga,
              });

              // Warning before auto-stop
              session.watchdogWarning = setTimeout(() => {
                const msg = `Session will auto-stop in ${WARN_BEFORE_STOP_SEC}s for server protection`;
                session.logs.push(`[VFEP] ${msg}`);
                session.emitter.emit("warning", msg);
              }, (MAX_SIM_DURATION_SEC - WARN_BEFORE_STOP_SEC) * 1000);

              // Safety-cap watchdog — auto-stop after MAX_SIM_DURATION_SEC
              session.watchdog = setTimeout(() => {
                session.logs.push(`[VFEP] Session reached ${MAX_SIM_DURATION_SEC / 60}-minute safety limit — stopping`);
                session.emitter.emit("log", `Session reached ${MAX_SIM_DURATION_SEC / 60}-minute safety limit. Click 'Program Board' to restart.`);
                this.stop(session.id);
              }, MAX_SIM_DURATION_SEC * 1000);

              // Event rate counter — reset every second
              session.eventResetInterval = setInterval(() => {
                session.eventCount = 0;
              }, 1000);

              // With the new non-blocking VPI bridge, time advances via the
              // wrapper's always @(posedge clk) $vpi_bridge_tick; — no TICK needed.
              // The VPI bridge auto-dumps state every 50000 clock edges (~500us sim time).
              // We keep a low-frequency heartbeat to detect stale sessions.
              session.tickInterval = setInterval(() => {
                if (session.process && session.status === "running") {
                  this.safeStdinWrite(session, "QUERY\n");
                }
              }, 2000); // Every 2 seconds — just a heartbeat
            } else {
              // Update board state from VPI bridge (always update internal state)
              if (state.led) session.boardState.led = state.led;
              if (state.seg !== undefined) session.boardState.seg = state.seg;
              if (state.an !== undefined) session.boardState.an = state.an;
              if (state.time !== undefined) session.boardState.time = state.time;

              // Rate limit: only emit to clients within budget
              session.eventCount++;
              if (session.eventCount <= MAX_EVENTS_PER_SEC) {
                session.emitter.emit("state", { ...session.boardState });
              }
            }
          } catch {
            // Ignore malformed JSON
          }
        } else if (line.startsWith("VGAFRAME ")) {
          // VGA frame data: base64-encoded RGB565 (640x480)
          const frameData = line.slice(9); // strip "VGAFRAME " prefix
          console.log(`[VFEP] *** VGA FRAME RECEIVED *** (${frameData.length} chars)`);
          session.emitter.emit("vga_frame", frameData);
        } else if (line.startsWith("VPI_BRIDGE:")) {
          session.logs.push(line);
          session.emitter.emit("log", line);
        }
      }
    });

    proc.stderr?.on("data", (data: Buffer) => {
      const msg = data.toString().trim();
      if (msg) {
        console.log(`[VFEP-stderr] ${msg}`);
        session.logs.push(`[stderr] ${msg}`);
        session.emitter.emit("log", msg);
      }
    });

    // Handle stdin errors (broken pipe when VVP crashes)
    proc.stdin?.on("error", (err) => {
      session.logs.push(`[VFEP] stdin error: ${err.message}`);
      if (session.status === "running") {
        this.stop(session.id);
      }
    });

    proc.on("close", (code) => {
      // Clean up all timers
      if (session.tickInterval) {
        clearInterval(session.tickInterval);
        session.tickInterval = null;
      }
      if (session.watchdog) {
        clearTimeout(session.watchdog);
        session.watchdog = null;
      }
      if (session.watchdogWarning) {
        clearTimeout(session.watchdogWarning);
        session.watchdogWarning = null;
      }
      if (session.eventResetInterval) {
        clearInterval(session.eventResetInterval);
        session.eventResetInterval = null;
      }

      if (session.status === "running") {
        session.status = "stopped";
        session.emitter.emit("stopped");
      }
      session.process = null;
      session.logs.push(`[VFEP] Process exited with code ${code}`);
    });

    proc.on("error", (err) => {
      session.status = "error";
      session.emitter.emit("error", err.message);
    });
  }

  private scheduleCleanup(id: string, ms: number) {
    this.clearCleanup(id);
    const timer = setTimeout(() => {
      this.stop(id);
      this.sessions.delete(id);
      this.cleanupTimers.delete(id);
    }, ms);
    this.cleanupTimers.set(id, timer);
  }

  private clearCleanup(id: string) {
    const timer = this.cleanupTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.cleanupTimers.delete(id);
    }
  }
}

export const sessionManager = new SessionManager();
