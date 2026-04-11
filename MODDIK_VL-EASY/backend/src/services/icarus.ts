import { EventEmitter } from "node:events";
import { readFile, readdir } from "node:fs/promises";
import { join, basename } from "node:path";
import { runCommand } from "../jobs/JobRunner.js";
import { execSync } from "node:child_process";
import { createTempDir, writeSourceFiles } from "../utils/tempDir.js";
import type { SourceFile } from "../jobs/JobManager.js";
import { parseVCD, type SignalTimeline } from "./vcdParser.js";

/**
 * Run `iverilog` to compile, then `vvp` to simulate.
 * Returns structured VCD data as a SignalTimeline JSON.
 */
/**
 * Extract the first `module <name>` declaration from Verilog source text.
 */
function extractModuleName(content: string): string | null {
  const m = content.match(/\bmodule\s+(\w+)/);
  return m ? m[1] : null;
}

export function runSimulation(
  sources: SourceFile[],
  testbench: SourceFile[],
  tbTopModule: string,
): { emitter: EventEmitter } {
  const emitter = new EventEmitter();

  (async () => {
    const tmp = await createTempDir("vfep-sim-");
    try {
      // Ensure all files have a Verilog extension so iverilog recognises them
      const allFiles = [...sources, ...testbench].map((f) => ({
        ...f,
        name: /\.(sv|v)$/i.test(f.name) ? f.name : `${f.name}.v`,
      }));
      await writeSourceFiles(tmp.path, allFiles);
      const allNames = allFiles.map((f) => f.name);

      const isDocker = process.env.TOOLCHAIN_MODE === "docker";
      const TOOLCHAIN_CONTAINER = process.env.TOOLCHAIN_CONTAINER || "moddik-toolchain";
      const folderName = basename(tmp.path);
      const dockerWorkPath = `/work/${folderName}`;

      if (isDocker) {
        try {
          execSync(`docker exec ${TOOLCHAIN_CONTAINER} mkdir -p ${dockerWorkPath}`);
          for (const f of allFiles) {
            execSync(`docker cp "${join(tmp.path, f.name)}" ${TOOLCHAIN_CONTAINER}:${dockerWorkPath}/${f.name}`);
          }
        } catch (err) {
          throw new Error("Failed to provision Docker environment");
        }
      }

      // For simulation, the -s module must be the testbench (it has $dumpfile/$finish).
      // If we have testbench files, extract the module name from the first one.
      const simTop = (testbench.length > 0 && extractModuleName(testbench[0].content))
        || tbTopModule;

      // Step 1: compile
      emitter.emit("log", `[VFEP] iverilog -o sim.vvp -s ${simTop} ${allNames.join(" ")}`);

      const { emitter: compileEmitter } = runCommand(
        "iverilog",
        ["-o", "sim.vvp", "-s", simTop, ...allNames],
        tmp.path,
      );

      compileEmitter.on("log", (line: string) => emitter.emit("log", line));

      compileEmitter.on("complete", ({ exitCode }: { exitCode: number }) => {
        if (exitCode !== 0) {
          emitter.emit("log", `[ERROR] Compilation failed (exit code ${exitCode})`);
          emitter.emit("complete", { success: false, result: { phase: "compile", exitCode } });
          tmp.cleanup();
          return;
        }

        emitter.emit("log", "[PASS] Compilation successful");
        emitter.emit("log", "[VFEP] Running simulation...");

        // Step 2: simulate
        const { emitter: simEmitter } = runCommand("vvp", ["sim.vvp"], tmp.path);

        simEmitter.on("log", (line: string) => emitter.emit("log", line));

        simEmitter.on("complete", async ({ exitCode: simExit }: { exitCode: number }) => {
          if (simExit === 0) {
            // Parse VCD output into structured signal timeline
            let timeline: SignalTimeline | undefined;
            let rawVcd: string | undefined;
            try {
              // Copy any .vcd files from Docker container back to host
              if (isDocker) {
                try {
                  const lsOut = execSync(
                    `docker exec ${TOOLCHAIN_CONTAINER} sh -c "ls ${dockerWorkPath}/*.vcd 2>/dev/null"`,
                    { encoding: "utf-8" },
                  ).trim();
                  for (const remotePath of lsOut.split("\n").filter(Boolean)) {
                    const vcdName = remotePath.split("/").pop()!;
                    execSync(`docker cp ${TOOLCHAIN_CONTAINER}:${remotePath} "${join(tmp.path, vcdName)}"`);
                  }
                } catch {
                  // No VCD files in container
                }
              }

              // Find the first .vcd file in the temp directory
              const dirFiles = await readdir(tmp.path);
              const vcdFile = dirFiles.find((f) => f.endsWith(".vcd"));
              if (!vcdFile) throw new Error("No .vcd file generated");

              rawVcd = await readFile(join(tmp.path, vcdFile), "utf-8");
              timeline = parseVCD(rawVcd);
              emitter.emit("log", `[VFEP] VCD parsed (${vcdFile}): ${timeline.signals.length} signals, ${timeline.totalTime} time units`);
            } catch {
              emitter.emit("log", "[WARN] No VCD output found (testbench may not generate $dumpfile)");
            }
            emitter.emit("log", "[DONE] Simulation complete");
            emitter.emit("complete", {
              success: true,
              result: {
                timeline,          // Structured signal timeline (VFEP core data)
                vcd: rawVcd,       // Raw VCD for advanced usage
                signalCount: timeline?.signals.length ?? 0,
                totalTime: timeline?.totalTime ?? 0,
              },
            });
          } else {
            emitter.emit("log", `[ERROR] Simulation failed (exit code ${simExit})`);
            emitter.emit("complete", { success: false, result: { phase: "simulate", exitCode: simExit } });
          }
          if (isDocker) { try { execSync(`docker exec ${TOOLCHAIN_CONTAINER} rm -rf ${dockerWorkPath}`); } catch { } }
          tmp.cleanup();
        });

        simEmitter.on("error", (err: Error) => {
          emitter.emit("log", `[ERROR] ${err.message}`);
          emitter.emit("complete", { success: false, result: { error: err.message } });
          if (isDocker) { try { execSync(`docker exec ${TOOLCHAIN_CONTAINER} rm -rf ${dockerWorkPath}`); } catch { } }
          tmp.cleanup();
        });
      });

      compileEmitter.on("error", (err: Error) => {
        emitter.emit("log", `[ERROR] ${err.message}`);
        emitter.emit("complete", { success: false, result: { error: err.message } });
        if (isDocker) { try { execSync(`docker exec ${TOOLCHAIN_CONTAINER} rm -rf ${dockerWorkPath}`); } catch { } }
        tmp.cleanup();
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      emitter.emit("log", `[ERROR] ${msg}`);
      emitter.emit("complete", { success: false, result: { error: msg } });
      try {
        const isDocker = process.env.TOOLCHAIN_MODE === "docker";
        const TOOLCHAIN_CONTAINER = process.env.TOOLCHAIN_CONTAINER || "moddik-toolchain";
        const folderName = basename(tmp.path);
        if (isDocker) execSync(`docker exec ${TOOLCHAIN_CONTAINER} rm -rf /work/${folderName}`);
      } catch { }
      tmp.cleanup();
    }
  })();

  return { emitter };
}
