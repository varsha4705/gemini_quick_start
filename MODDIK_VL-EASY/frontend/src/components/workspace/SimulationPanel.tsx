"use client";

import { useState, useMemo } from "react";
import { Play, Square, Terminal, Activity, CheckCircle2, Clock, CircuitBoard } from "lucide-react";
import NeonButton from "@/components/ui/NeonButton";
import OutputConsole from "./OutputConsole";
import SchematicViewer from "./SchematicViewer";
import type { JobStatus } from "@/types/flow";

// ── VCD Parser ──────────────────────────────────────────────────────

interface VcdSignal {
  name: string;
  width: number;
  id: string;
}

interface ParsedVcd {
  signals: VcdSignal[];
  timePoints: number[];
  // signalId → { time → value }
  values: Record<string, Record<number, string>>;
}

function parseVcd(raw: string): ParsedVcd {
  const signals: VcdSignal[] = [];
  const values: Record<string, Record<number, string>> = {};
  const timeSet = new Set<number>();
  let currentTime = 0;
  const scopeStack: string[] = [];

  for (const line of raw.split("\n")) {
    const trimmed = line.trim();

    // Track scope hierarchy for fully-qualified signal names
    const scopeMatch = trimmed.match(/^\$scope\s+\w+\s+(\S+)\s+\$end/);
    if (scopeMatch) {
      scopeStack.push(scopeMatch[1]);
      continue;
    }
    if (trimmed === "$upscope $end") {
      scopeStack.pop();
      continue;
    }

    // Parse signal definitions: $var wire 4 ! a [3:0] $end
    const varMatch = trimmed.match(/^\$var\s+\w+\s+(\d+)\s+(\S+)\s+(\S+)(?:\s+\[.*?\])?\s+\$end/);
    if (varMatch) {
      const width = parseInt(varMatch[1], 10);
      const id = varMatch[2];
      const shortName = varMatch[3];
      const name = scopeStack.length > 0
        ? `${scopeStack.join(".")}.${shortName}`
        : shortName;
      signals.push({ name, width, id });
      values[id] = {};
      continue;
    }

    // Parse time changes: #0, #10, etc.
    const timeMatch = trimmed.match(/^#(\d+)/);
    if (timeMatch) {
      currentTime = parseInt(timeMatch[1], 10);
      timeSet.add(currentTime);
      continue;
    }

    // Parse scalar value changes: 0!, 1!, x!
    const scalarMatch = trimmed.match(/^([01xXzZ])(\S+)/);
    if (scalarMatch) {
      const val = scalarMatch[1];
      const id = scalarMatch[2];
      if (values[id]) {
        values[id][currentTime] = val;
      }
      continue;
    }

    // Parse vector value changes: b0011 !
    const vectorMatch = trimmed.match(/^b([01xXzZ]+)\s+(\S+)/);
    if (vectorMatch) {
      const val = vectorMatch[1];
      const id = vectorMatch[2];
      if (values[id]) {
        values[id][currentTime] = val;
      }
    }
  }

  const timePoints = Array.from(timeSet).sort((a, b) => a - b);
  return { signals, timePoints, values };
}

// ── Waveform data types ─────────────────────────────────────────────

interface WaveformTransition {
  time: number;
  value: string;
}

interface WaveformSignal {
  name: string;
  type: "wire" | "bus";
  width: number;
  transitions: WaveformTransition[];
}

/** Convert binary string to hex for display */
function binToHex(bin: string): string {
  const clean = bin.replace(/[^01]/g, "0");
  const padded = clean.padStart(Math.ceil(clean.length / 4) * 4, "0");
  let hex = "";
  for (let i = 0; i < padded.length; i += 4) {
    hex += parseInt(padded.slice(i, i + 4), 2).toString(16);
  }
  return hex.toUpperCase();
}

function buildWaveformSignals(parsed: ParsedVcd): WaveformSignal[] {
  // Deduplicate signals sharing the same VCD id
  const seenIds = new Set<string>();
  const uniqueSignals = parsed.signals.filter((sig) => {
    if (seenIds.has(sig.id)) return false;
    seenIds.add(sig.id);
    return true;
  });

  return uniqueSignals.map((sig) => {
    const vals = parsed.values[sig.id] ?? {};
    const transitions: WaveformTransition[] = [];

    // Initial value at time 0
    const initVal = sig.width === 1 ? "0" : "0".repeat(sig.width);
    transitions.push({ time: 0, value: vals[0] ?? initVal });

    // Collect all transitions in chronological order
    for (const tp of parsed.timePoints) {
      if (tp === 0) continue;
      if (vals[tp] !== undefined) {
        transitions.push({ time: tp, value: vals[tp] });
      }
    }

    const type: WaveformSignal["type"] = sig.width > 1 ? "bus" : "wire";
    const displayName = sig.width > 1 ? `${sig.name}[${sig.width - 1}:0]` : sig.name;
    return { name: displayName, type, width: sig.width, transitions };
  });
}

// ── SVG Waveform Renderers ──────────────────────────────────────────

const WAVE_H = 32;           // Height per signal row
const WAVE_HIGH = 4;         // Y for logic HIGH
const WAVE_LOW = WAVE_H - 4; // Y for logic LOW
const BUS_TOP = 4;
const BUS_BOT = WAVE_H - 4;
const BUS_SLANT = 4;         // Width of the X-crossing slant

function renderWireWaveform(
  transitions: WaveformTransition[],
  maxTime: number,
  w: number
): string {
  if (transitions.length === 0) return "";
  const scale = (t: number) => (t / maxTime) * w;

  let path = "";
  for (let i = 0; i < transitions.length; i++) {
    const t = transitions[i];
    const x = scale(t.time);
    const y = t.value === "1" ? WAVE_HIGH : WAVE_LOW;
    const nextX = i < transitions.length - 1 ? scale(transitions[i + 1].time) : w;

    if (i === 0) {
      path += `M ${x} ${y}`;
    } else {
      // Vertical transition line
      path += ` L ${x} ${y}`;
    }
    // Horizontal hold
    path += ` L ${nextX} ${y}`;
  }
  return path;
}

function renderBusWaveform(
  transitions: WaveformTransition[],
  maxTime: number,
  w: number
): { regions: { x1: number; x2: number; value: string }[] } {
  if (transitions.length === 0) return { regions: [] };
  const scale = (t: number) => (t / maxTime) * w;

  const regions: { x1: number; x2: number; value: string }[] = [];
  for (let i = 0; i < transitions.length; i++) {
    const x1 = scale(transitions[i].time);
    const x2 = i < transitions.length - 1 ? scale(transitions[i + 1].time) : w;
    regions.push({ x1, x2, value: transitions[i].value });
  }
  return { regions };
}

// ── Props & Component ───────────────────────────────────────────────

interface SimulationPanelProps {
  status: JobStatus;
  logs: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result?: any;
  onRun: () => void;
  sources?: { name: string; content: string }[];
}

export default function SimulationPanel({ status, logs, result, onRun, sources }: SimulationPanelProps) {
  const [activeView, setActiveView] = useState<"console" | "waveform" | "schematic">("console");
  const [cursorX, setCursorX] = useState<number | null>(null);

  const passCount = logs.filter((l) => l.startsWith("[PASS]")).length;
  const doneLog = logs.find((l) => l.startsWith("[DONE]"));

  const { displaySignals, maxTime } = useMemo(() => {
    if (result?.vcd) {
      const parsed = parseVcd(result.vcd);
      const built = buildWaveformSignals(parsed);
      const mt = parsed.timePoints.length > 0 ? parsed.timePoints[parsed.timePoints.length - 1] : 0;
      if (built.length > 0) return { displaySignals: built, maxTime: mt };
    }
    return { displaySignals: null, maxTime: 0 };
  }, [result]);

  // Time grid ticks
  const gridTicks = useMemo(() => {
    if (maxTime <= 0) return [];
    const tickCount = Math.min(10, maxTime);
    const interval = Math.ceil(maxTime / tickCount / 5) * 5 || 1;
    const ticks: number[] = [];
    for (let t = 0; t <= maxTime; t += interval) ticks.push(t);
    return ticks;
  }, [maxTime]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0 bg-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => setActiveView("console")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${activeView === "console" ? "bg-white text-primary shadow-sm" : "text-gray-500"
                }`}
            >
              <Terminal className="w-3 h-3" /> Console
            </button>
            <button
              onClick={() => setActiveView("waveform")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${activeView === "waveform" ? "bg-white text-primary shadow-sm" : "text-gray-500"
                }`}
            >
              <Activity className="w-3 h-3" /> Waveform
            </button>
            <button
              onClick={() => setActiveView("schematic")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${activeView === "schematic" ? "bg-white text-primary shadow-sm" : "text-gray-500"
                }`}
            >
              <CircuitBoard className="w-3 h-3" /> Schematic
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status === "running" ? (
            <NeonButton variant="secondary" size="sm">
              <span className="flex items-center gap-1.5">
                <Square className="w-3 h-3" /> Stop
              </span>
            </NeonButton>
          ) : (
            <NeonButton variant="success" size="sm" onClick={onRun}>
              <span className="flex items-center gap-1.5">
                <Play className="w-3 h-3" /> Simulate
              </span>
            </NeonButton>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto bg-white min-h-0">
        {activeView === "console" ? (
          <OutputConsole
            logs={logs}
            status={status}
            placeholder='Click "Simulate" to run your testbench'
          />
        ) : activeView === "schematic" ? (
          <SchematicViewer sources={sources ?? []} />
        ) : (
          /* ── Industry-Grade Waveform Viewer ── */
          <div className="overflow-auto select-none bg-waveform-pattern">
            {displaySignals ? (
              <div className="waveform-container">
                {/* Time ruler header */}
                <div className="flex sticky top-0 z-10 bg-waveform-header">
                  <div className="signal-label-header">
                    <span className="text-[9px] font-mono text-gray-500 uppercase tracking-wider">Signal</span>
                  </div>
                  <div className="relative waveform-header">
                    <svg width="100%" height={24}>
                      {gridTicks.map((t) => {
                        const x = (t / maxTime) * 100;
                        return (
                          <g key={t}>
                            <line x1={`${x}%`} y1={16} x2={`${x}%`} y2={24} stroke="#444466" strokeWidth={1} />
                            <text x={`${x + 0.3}%`} y={13} fill="#8888aa" fontSize={9} fontFamily="monospace">{t}ns</text>
                          </g>
                        );
                      })}
                      <line x1="0%" y1={23} x2="100%" y2={23} stroke="#333355" strokeWidth={1} />
                    </svg>
                  </div>
                </div>

                {/* Signal rows */}
                {displaySignals.map((signal, si) => (
                  <div
                    key={signal.name}
                    className={`flex ${si % 2 === 0 ? 'bg-waveform-row-even' : 'bg-waveform-row-odd'}`}
                  >
                    {/* Signal name */}
                    <div className="signal-label">
                      <span
                        className={`signal-type ${signal.type === "wire" ? 'bg-wire' : 'bg-bus'} text-wire-bus`}
                      >
                        {signal.type === "wire" ? "W" : "B"}
                      </span>
                      <span className="text-[10px] font-mono text-gray-300 truncate">
                        {signal.name}
                      </span>
                    </div>

                    {/* Waveform area */}
                    <div
                      className="relative waveform-area"
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setCursorX(e.clientX - rect.left);
                      }}
                      onMouseLeave={() => setCursorX(null)}
                    >
                      <svg width="100%" height={WAVE_H}>
                        {/* Grid lines */}
                        {gridTicks.map((t) => {
                          const x = (t / maxTime) * 100;
                          return <line key={t} x1={`${x}%`} y1={0} x2={`${x}%`} y2={WAVE_H} stroke="#222244" strokeWidth={1} />;
                        })}

                        {signal.type === "wire" ? (
                          /* ── Wire: step-function waveform ── */
                          <path
                            d={renderWireWaveform(signal.transitions, maxTime, WAVEFORM_W)}
                            fill="none"
                            stroke="#33dd77"
                            strokeWidth={1.5}
                          />
                        ) : (
                          /* ── Bus: diamond/trapezoid regions with hex values ── */
                          (() => {
                            const { regions } = renderBusWaveform(signal.transitions, maxTime, WAVEFORM_W);
                            return regions.map((r, ri) => {
                              const hexVal = binToHex(r.value);
                              const regionW = r.x2 - r.x1;
                              const slant = Math.min(BUS_SLANT, regionW / 3);
                              // Build diamond/trapezoid shape
                              const polyPoints = [
                                `${r.x1},${(BUS_TOP + BUS_BOT) / 2}`,
                                `${r.x1 + slant},${BUS_TOP}`,
                                `${r.x2 - slant},${BUS_TOP}`,
                                `${r.x2},${(BUS_TOP + BUS_BOT) / 2}`,
                                `${r.x2 - slant},${BUS_BOT}`,
                                `${r.x1 + slant},${BUS_BOT}`,
                              ].join(" ");

                              return (
                                <g key={ri}>
                                  <polygon
                                    points={polyPoints}
                                    fill="rgba(200,170,50,0.08)"
                                    stroke="#ccaa44"
                                    strokeWidth={1.2}
                                  />
                                  {regionW > 30 && (
                                    <text
                                      x={(r.x1 + r.x2) / 2}
                                      y={WAVE_H / 2 + 3.5}
                                      fill="#ddcc66"
                                      fontSize={9}
                                      fontFamily="monospace"
                                      fontWeight="bold"
                                      textAnchor="middle"
                                    >
                                      {hexVal}
                                    </text>
                                  )}
                                </g>
                              );
                            });
                          })()
                        )}

                        {/* Cursor line */}
                        {cursorX !== null && (
                          <line x1={cursorX} y1={0} x2={cursorX} y2={WAVE_H} stroke="#ffffff44" strokeWidth={1} strokeDasharray="2,2" />
                        )}
                      </svg>
                    </div>
                  </div>
                ))}

                {/* Cursor time readout */}
                {cursorX !== null && maxTime > 0 && (
                  <div className="sticky bottom-0 flex items-center px-2 py-1 border-t border-gray-700 bg-waveform-header">
                    <div style={{ width: '160px' }} />
                    <span className="text-[9px] font-mono text-blue-400">
                      Cursor: {Math.round((cursorX / WAVEFORM_W) * maxTime)}ns
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center p-12 text-center">
                <div>
                  <Activity className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No waveform data</p>
                  <p className="text-[10px] text-gray-600 mt-1">Run a simulation with $dumpfile to see waveforms</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-gray-200 bg-gray-50 text-[10px]">
        <div className="flex items-center gap-3">
          {status === "success" && doneLog && (
            <span className="flex items-center gap-1 text-emerald-600">
              <CheckCircle2 className="w-3 h-3" /> {passCount} tests passed
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-gray-400">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {result?.vcd ? "VCD loaded" : "Sim time: --"}
          </span>
        </div>
      </div>
    </div>
  );
}

// CSS
const css = `
  .bg-waveform-pattern {
    background-color: #1a1a2e;
  }
  .bg-waveform-header {
    background-color: #12122a;
  }
  .waveform-container {
    display: flex;
    flex-direction: column;
    width: 100%;
  }
  .signal-label-header {
    flex-shrink: 0;
    border-right: 1px solid #333355;
    width: 160px;
    height: 24px;
    display: flex;
    align-items: center;
    padding: 0 2px;
  }
  .waveform-header {
    width: calc(100% - 160px);
    height: 24px;
  }
  .signal-label {
    flex-shrink: 0;
    border-right: 1px solid #333355;
    width: 160px;
    height: ${WAVE_H}px;
    display: flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0 2px;
    background-color: inherit;
  }
  .waveform-area {
    width: calc(100% - 160px);
    height: ${WAVE_H}px;
  }
  .signal-type {
    text-transform: uppercase;
    font-weight: bold;
    padding: 0.125rem 0.25rem;
    font-size: 8px;
    border-radius: 0.125rem;
  }
  .bg-wire {
    background-color: #1a3a2a;
  }
  .bg-bus {
    background-color: #3a2a1a;
  }
  .text-wire-bus {
    color: #44cc88;
  }
  .bg-waveform-row-even {
    background-color: #1a1a2e;
  }
  .bg-waveform-row-odd {
    background-color: #1e1e34;
  }
`;

// Append styles to the head
const style = document.createElement("style");
style.innerHTML = css;
document.head.appendChild(style);
```

**Notes:**

- **Responsive Layout:** Removing fixed dimensions and using percentages where possible to ensure the design is flexible and adapts to different screen sizes.
- **CSS Grid and Flexbox:** Utilizing flexbox for layout purposes, allowing stackable components as needed.
- **Media Queries:** Not provided explicitly, but could be used to adapt elements and layout at different breakpoints (e.g., adjust waveform widths, button sizes, fonts, etc.).
- **Transitions:** Elementary animation has been incorporated into buttons; further enhancements can be made by adding CSS transitions to interactive elements.
- **CSS Inclusion:** Styles are appended dynamically; ensure this method aligns with your application's approach to styling.
