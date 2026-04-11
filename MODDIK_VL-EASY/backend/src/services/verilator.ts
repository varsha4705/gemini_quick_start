import { EventEmitter } from "node:events";
import { runCommand } from "../jobs/JobRunner.js";
import { createTempDir, writeSourceFiles } from "../utils/tempDir.js";
import type { SourceFile } from "../jobs/JobManager.js";

/**
 * Run `verilator --lint-only -Wall` on the provided source files.
 */
export function runLint(
  sources: SourceFile[],
  topModule: string,
): { emitter: EventEmitter } {
  const emitter = new EventEmitter();

  (async () => {
    const tmp = await createTempDir("vleasy-lint-");
    try {
      // Ensure all files have a Verilog extension so verilator recognises them
      const normalised = sources.map((f) => ({
        ...f,
        name: /\.(sv|v)$/i.test(f.name) ? f.name : `${f.name}.v`,
      }));
      const filePaths = await writeSourceFiles(tmp.path, normalised);
      const fileNames = normalised.map((f) => f.name);

      emitter.emit("log", `[INFO] verilator --lint-only -Wall ${fileNames.join(" ")}`);

      const { emitter: cmdEmitter } = runCommand(
        "verilator",
        ["--lint-only", "-Wall", "-Wno-fatal", "-Wno-DECLFILENAME", ...fileNames],
        tmp.path,
      );

      const collectedLogs: string[] = [];
      cmdEmitter.on("log", (line: string) => {
        collectedLogs.push(line);
        emitter.emit("log", line);
      });

      cmdEmitter.on("complete", ({ exitCode }: { exitCode: number }) => {
        // Parse Verilator output into structured lint messages
        const messages: { severity: string; file: string; line: number; col?: number; message: string; rule?: string }[] = [];
        for (const raw of collectedLogs) {
          // Match: %Warning-RULE: file:line:col: message  OR  %Error: file:line:col: message
          const m = raw.match(/%(Warning|Error)(?:-(\w+))?:\s*([^:]+):(\d+):(?:(\d+):)?\s*(.+)/);
          if (m) {
            messages.push({
              severity: m[1] === "Error" ? "error" : "warning",
              file: m[3],
              line: parseInt(m[4], 10),
              col: m[5] ? parseInt(m[5], 10) : undefined,
              message: m[6],
              rule: m[2] || undefined,
            });
          }
        }
        const errors = messages.filter(m => m.severity === "error").length;
        const warnings = messages.filter(m => m.severity === "warning").length;

        if (exitCode === 0) {
          emitter.emit("log", `[DONE] Lint complete: ${errors} errors, ${warnings} warnings`);
          emitter.emit("complete", { success: true, result: { errors, warnings, messages } });
        } else {
          emitter.emit("log", `[ERROR] Lint failed (exit code ${exitCode})`);
          emitter.emit("complete", { success: false, result: { exitCode, errors, warnings, messages } });
        }
        tmp.cleanup();
      });

      cmdEmitter.on("error", (err: Error) => {
        emitter.emit("log", `[ERROR] ${err.message}`);
        emitter.emit("complete", { success: false, result: { error: err.message } });
        tmp.cleanup();
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      emitter.emit("log", `[ERROR] ${msg}`);
      emitter.emit("complete", { success: false, result: { error: msg } });
      tmp.cleanup();
    }
  })();

  return { emitter };
}
