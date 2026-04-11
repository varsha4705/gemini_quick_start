/**
 * VCD (Value Change Dump) Parser
 *
 * Converts Icarus Verilog VCD output into a structured JSON signal timeline.
 * This is the core of the VFEP pipeline — VCD is the "hardware truth source"
 * that drives the virtual FPGA board.
 */

// ── Types ───────────────────────────────────────────────────────────

export interface SignalValue {
    time: number;
    value: string; // "0", "1", "x", "z", or binary string for vectors
}

export interface Signal {
    name: string;
    width: number;
    type: "wire" | "reg" | "integer" | "parameter";
    values: SignalValue[];
}

export interface SignalTimeline {
    signals: Signal[];
    totalTime: number;
    timeScale: string; // e.g., "1ns", "1ps"
    modules: string[];
}

// ── Internal parsing types ──────────────────────────────────────────

interface VarDef {
    type: string;
    width: number;
    id: string;
    name: string;
    scope: string;
}

// ── Parser ──────────────────────────────────────────────────────────

export function parseVCD(vcdContent: string): SignalTimeline {
    const lines = vcdContent.split("\n");
    const vars = new Map<string, VarDef>(); // id → definition
    const values = new Map<string, SignalValue[]>(); // id → value changes
    const modules: string[] = [];

    let timeScale = "1ns";
    let currentTime = 0;
    let maxTime = 0;
    const scopeStack: string[] = [];
    let inDefinitions = true;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // ── Header section ────────────────────────────────────────────

        if (line.startsWith("$timescale")) {
            // May be on same line or next line
            const tsMatch = line.match(/\$timescale\s+(.+?)\s*\$end/);
            if (tsMatch) {
                timeScale = tsMatch[1].trim();
            } else {
                // Multi-line: read next non-empty line
                for (let j = i + 1; j < lines.length; j++) {
                    const tsLine = lines[j].trim();
                    if (tsLine === "$end") break;
                    if (tsLine) {
                        timeScale = tsLine;
                        break;
                    }
                }
            }
            continue;
        }

        if (line.startsWith("$scope")) {
            const m = line.match(/\$scope\s+\w+\s+(\S+)/);
            if (m) {
                scopeStack.push(m[1]);
                if (!modules.includes(m[1])) modules.push(m[1]);
            }
            continue;
        }

        if (line.startsWith("$upscope")) {
            scopeStack.pop();
            continue;
        }

        if (line.startsWith("$var")) {
            const m = line.match(
                /\$var\s+(\w+)\s+(\d+)\s+(\S+)\s+(\S+)(?:\s+\[.*?\])?\s*\$end/
            );
            if (m) {
                const varDef: VarDef = {
                    type: m[1],
                    width: parseInt(m[2], 10),
                    id: m[3],
                    name: m[4],
                    scope: scopeStack.join("."),
                };
                vars.set(m[3], varDef);
                values.set(m[3], []);
            }
            continue;
        }

        if (line.startsWith("$enddefinitions")) {
            inDefinitions = false;
            continue;
        }

        if (inDefinitions) continue;

        // ── Value change section ──────────────────────────────────────

        // Timestamp: #<number>
        if (line.startsWith("#")) {
            currentTime = parseInt(line.slice(1), 10);
            if (currentTime > maxTime) maxTime = currentTime;
            continue;
        }

        // Scalar value change: <value><id>  (e.g., "0!", "1#", "x$")
        const scalarMatch = line.match(/^([01xXzZ])(.+)$/);
        if (scalarMatch) {
            const [, val, id] = scalarMatch;
            const valList = values.get(id);
            if (valList) {
                valList.push({ time: currentTime, value: val.toLowerCase() });
            }
            continue;
        }

        // Vector value change: b<binary> <id>  (e.g., "b1010 %")
        const vectorMatch = line.match(/^b([01xXzZ]+)\s+(.+)$/);
        if (vectorMatch) {
            const [, val, id] = vectorMatch;
            const valList = values.get(id);
            if (valList) {
                valList.push({ time: currentTime, value: val.toLowerCase() });
            }
            continue;
        }

        // Real value change: r<float> <id>
        const realMatch = line.match(/^r([\d.eE+-]+)\s+(.+)$/);
        if (realMatch) {
            const [, val, id] = realMatch;
            const valList = values.get(id);
            if (valList) {
                valList.push({ time: currentTime, value: val });
            }
            continue;
        }
    }

    // ── Build output ────────────────────────────────────────────────

    const signals: Signal[] = [];
    for (const [id, varDef] of vars) {
        const signalValues = values.get(id) ?? [];
        const fullName = varDef.scope
            ? `${varDef.scope}.${varDef.name}`
            : varDef.name;

        signals.push({
            name: fullName,
            width: varDef.width,
            type: varDef.type as Signal["type"],
            values: signalValues,
        });
    }

    return {
        signals,
        totalTime: maxTime,
        timeScale,
        modules,
    };
}

// ── Helpers ─────────────────────────────────────────────────────────

/**
 * Extract the final (latest) value of a signal at a given time.
 */
export function getSignalValueAt(signal: Signal, time: number): string {
    let lastValue = signal.width > 1 ? "0".repeat(signal.width) : "x";
    for (const v of signal.values) {
        if (v.time > time) break;
        lastValue = v.value;
    }
    return lastValue;
}

/**
 * Extract LED states from a signal timeline as a boolean array.
 * Looks for signals matching "led" pattern.
 */
export function extractLedStates(
    timeline: SignalTimeline,
    time?: number
): boolean[] {
    const t = time ?? timeline.totalTime;
    const leds: boolean[] = new Array(16).fill(false);

    for (const sig of timeline.signals) {
        const ledMatch = sig.name.match(/led\[(\d+)\]$/i);
        if (ledMatch) {
            const idx = parseInt(ledMatch[1], 10);
            const val = getSignalValueAt(sig, t);
            if (idx >= 0 && idx < 16) leds[idx] = val === "1";
            continue;
        }

        // Vector led signal: e.g., "led" with width > 1
        if (/\bled$/i.test(sig.name) && sig.width > 1) {
            const val = getSignalValueAt(sig, t);
            const padded = val.padStart(sig.width, "0");
            for (let i = 0; i < Math.min(padded.length, 16); i++) {
                leds[i] = padded[padded.length - 1 - i] === "1";
            }
        }
    }

    return leds;
}

/**
 * Extract 7-segment display state from signals.
 * Returns { seg: number (7 bits), an: number (4 bits) }
 */
export function extract7SegState(
    timeline: SignalTimeline,
    time?: number
): { seg: number; an: number } {
    const t = time ?? timeline.totalTime;
    let seg = 0;
    let an = 0;

    for (const sig of timeline.signals) {
        if (/\bseg$/i.test(sig.name) && sig.width >= 7) {
            const val = getSignalValueAt(sig, t);
            seg = parseInt(val.replace(/[^01]/g, "0"), 2) & 0x7f;
        }
        if (/\ban$/i.test(sig.name) && sig.width >= 4) {
            const val = getSignalValueAt(sig, t);
            an = parseInt(val.replace(/[^01]/g, "0"), 2) & 0x0f;
        }
    }

    return { seg, an };
}
