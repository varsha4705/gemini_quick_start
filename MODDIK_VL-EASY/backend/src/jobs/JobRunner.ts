import { spawn, execSync, type ChildProcess } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { EventEmitter } from "node:events";

export interface RunResult {
  exitCode: number;
  logs: string[];
}

const TOOLCHAIN_MODE = process.env.TOOLCHAIN_MODE || "local";
const TOOLCHAIN_CONTAINER = process.env.TOOLCHAIN_CONTAINER || "moddik-toolchain";

/**
 * Runs a shell command, streaming stdout/stderr line-by-line via an EventEmitter.
 *
 * Events:
 *   "log"      → (line: string)
 *   "complete"  → (result: RunResult)
 *   "error"    → (err: Error)
 */
export function runCommand(
  command: string,
  args: string[],
  cwd: string,
): { emitter: EventEmitter; proc: ChildProcess } {
  if (TOOLCHAIN_MODE === "docker") {
    return runInDocker(command, args, cwd);
  }
  return runLocal(command, args, cwd);
}

/**
 * Run a command locally (dev mode — tools installed on host).
 */
function runLocal(
  command: string,
  args: string[],
  cwd: string,
): { emitter: EventEmitter; proc: ChildProcess } {
  const emitter = new EventEmitter();
  const logs: string[] = [];

  const proc = spawn(command, args, {
    cwd,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
  });

  wireProcessToEmitter(proc, emitter, logs);
  return { emitter, proc };
}

/**
 * Run a command inside the Docker toolchain container.
 * Provisions files from the local cwd into the container, then
 * uses `docker exec` to run the command.
 */
function runInDocker(
  command: string,
  args: string[],
  cwd: string,
): { emitter: EventEmitter; proc: ChildProcess } {
  const emitter = new EventEmitter();
  const logs: string[] = [];

  // Map the host cwd (e.g. C:\Users\...Temp\vfep-xxx) to the docker volume /work/xxx
  const folderName = path.basename(cwd);
  const dockerWorkDir = `/work/${folderName}`;

  // Provision: create dir + copy files into container
  try {
    execSync(`docker exec ${TOOLCHAIN_CONTAINER} mkdir -p ${dockerWorkDir}`, { timeout: 5000 });
    const localFiles = readdirSync(cwd);
    for (const f of localFiles) {
      const localPath = path.join(cwd, f);
      execSync(`docker cp "${localPath}" ${TOOLCHAIN_CONTAINER}:${dockerWorkDir}/${f}`, { timeout: 5000 });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    emitter.emit("log", `[ERROR] Failed to provision Docker environment: ${msg}`);
    // Return a dummy proc so callers don't crash
    const dummyProc = spawn("echo", ["failed"]);
    setTimeout(() => emitter.emit("error", new Error(`Docker provisioning failed: ${msg}`)), 0);
    return { emitter, proc: dummyProc };
  }

  const fullCommand = [command, ...args].join(" ");
  const proc = spawn(
    "docker",
    ["exec", "-w", dockerWorkDir, TOOLCHAIN_CONTAINER, "sh", "-c", fullCommand],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  wireProcessToEmitter(proc, emitter, logs);

  return { emitter, proc };
}

/**
 * Wire stdout/stderr of a child process to an EventEmitter, line by line.
 */
function wireProcessToEmitter(
  proc: ChildProcess,
  emitter: EventEmitter,
  logs: string[],
): void {
  const processLine = (line: string) => {
    const trimmed = line.trimEnd();
    if (trimmed.length > 0) {
      logs.push(trimmed);
      emitter.emit("log", trimmed);
    }
  };

  let stdoutBuf = "";
  proc.stdout?.on("data", (chunk: Buffer) => {
    stdoutBuf += chunk.toString();
    const lines = stdoutBuf.split("\n");
    stdoutBuf = lines.pop() ?? "";
    lines.forEach(processLine);
  });

  let stderrBuf = "";
  proc.stderr?.on("data", (chunk: Buffer) => {
    stderrBuf += chunk.toString();
    const lines = stderrBuf.split("\n");
    stderrBuf = lines.pop() ?? "";
    lines.forEach(processLine);
  });

  proc.on("close", (code) => {
    if (stdoutBuf.trim()) processLine(stdoutBuf);
    if (stderrBuf.trim()) processLine(stderrBuf);
    const exitCode = code ?? 1;
    emitter.emit("complete", { exitCode, logs });
  });

  proc.on("error", (err) => {
    emitter.emit("error", err);
  });
}
