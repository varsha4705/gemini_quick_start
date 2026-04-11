// ── Flow Navigator Types ────────────────────────────────────────────

export type FlowStage =
  | "lint"
  | "simulate";

export type JobStatus = "idle" | "running" | "success" | "error";

export interface JobResult {
  /** Raw log lines emitted during the run */
  logs: string[];
  /** Stage-specific structured output (utilization, errors, etc.) */
  data?: Record<string, unknown>;
}

export interface StageState {
  status: JobStatus;
  logs: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result?: any;
}

export interface FlowState {
  lint: StageState;
  simulate: StageState;
}

// ── Flow Navigator UI ───────────────────────────────────────────────

export type FlowPanelId =
  | "sources"
  | "run-simulation"
  | "run-linter"
  | "3d-board";

export interface FlowItem {
  id: FlowPanelId;
  label: string;
  /** If true, this item triggers a toolchain job */
  isRunnable?: boolean;
  /** Which stage this item maps to (for status indicators) */
  stage?: FlowStage;
}

export interface FlowSectionDef {
  title: string;
  items: FlowItem[];
}

// ── API Types ───────────────────────────────────────────────────────

export interface SourceFile {
  name: string;
  content: string;
}

export interface JobRequest {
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

export interface JobResponse {
  jobId: string;
  status: JobStatus;
}

export interface SSELogEvent {
  type: "log";
  line: string;
}

export interface SSECompleteEvent {
  type: "complete";
  success: boolean;
  result: Record<string, unknown>;
}

export type SSEEvent = SSELogEvent | SSECompleteEvent;

// ── Lint-specific result types ──────────────────────────────────────

export interface LintMessage {
  severity: "error" | "warning" | "info";
  file: string;
  line: number;
  col?: number;
  message: string;
  rule?: string;
}

// ── VFEP Board / Simulation Types ───────────────────────────────────

export interface BoardState {
  led: number[];      // 16 LEDs
  sw: number[];       // 16 switches
  btn: number[];      // 6 buttons: [btnU, btnC, btnD, btnL, btnR, btnReset]
  seg: number;        // 7-segment segments (7 bits)
  an: number;         // 7-segment anodes (4 bits)
  time: number;       // Simulation time
}

export type SimStatus = "idle" | "compiling" | "running" | "stopped" | "error";

// ── WebSocket message types ─────────────────────────────────────────

export interface WSStateEvent {
  type: "state";
  led: number[];
  sw: number[];
  btn: number[];
  seg: number;
  an: number;
  time: number;
}

export interface WSStoppedEvent {
  type: "stopped";
  status: string;
}

export interface WSErrorEvent {
  type: "error";
  message: string;
}

export interface WSInputMessage {
  type: "input";
  signal: string;
  value: number;
}

export type WSEvent = WSStateEvent | WSStoppedEvent | WSErrorEvent | SSELogEvent;

// ── Signal timeline (from VCD parser) ───────────────────────────────

export interface SignalValue {
  time: number;
  value: string;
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
  timeScale: string;
  modules: string[];
}

// ── Flow reducer ────────────────────────────────────────────────────

export type FlowAction =
  | { type: "JOB_START"; stage: FlowStage }
  | { type: "JOB_LOG"; stage: FlowStage; line: string }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | { type: "JOB_SUCCESS"; stage: FlowStage; result?: any }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | { type: "JOB_ERROR"; stage: FlowStage; result?: any }
  | { type: "RESET_STAGE"; stage: FlowStage };
