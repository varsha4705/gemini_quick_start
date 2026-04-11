// ── Component Definitions ────────────────────────────────────────────

export type ComponentCategory = "pmod" | "basic" | "connector";

export type PinType = "male-header" | "female-header" | "smd-pad" | "wire-lead";

export interface PinDef {
  id: string;
  label: string;
  type: PinType;
  side: "top" | "bottom" | "left" | "right";
  offset: number; // 0–1 normalized along that side
  electricalType: "power" | "ground" | "signal" | "analog";
  voltage?: number;
  direction: "input" | "output" | "bidirectional";
  maxCurrent_mA?: number;
}

export interface GeometryPart {
  type: "box" | "cylinder" | "sphere" | "ic-chip" | "capacitor" | "header-row";
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  interactiveId?: string;
  label?: string;
}

export interface ProceduralGeometryDef {
  width: number;
  height: number;
  depth: number;
  parts: GeometryPart[];
  bodyColor: string;
  bodyMaterial: "pcb" | "plastic" | "ceramic" | "metal";
}

export interface ComponentDef {
  id: string;
  name: string;
  category: ComponentCategory;
  description: string;
  pins: PinDef[];
  geometry: ProceduralGeometryDef;
  voltageRange?: { min: number; max: number };
  maxCurrent_mA?: number;
  maxFrequency_Hz?: number;
  tags: string[]; // for search
}

// ── Placed Instances ─────────────────────────────────────────────────

export interface PlacedComponent {
  instanceId: string;
  defId: string;
  position: [number, number, number];
  rotation: number; // Y-axis radians (0, π/2, π, 3π/2)
}

// ── Wires ────────────────────────────────────────────────────────────

export interface PinRef {
  instanceId: string; // PlacedComponent.instanceId or "basys3"
  pinId: string;
}

export type WireStatus = "valid" | "warning" | "error";

export interface WireConnection {
  id: string;
  fromPin: PinRef;
  toPin: PinRef;
  path: [number, number, number][];
  color: string;
  status: WireStatus;
  errorType?: DamageType;
}

// ── FPGA Board Pins ──────────────────────────────────────────────────

export interface FPGAPinDef {
  id: string;           // "JA1", "JA2", etc.
  pmodHeader: string;   // "JA", "JB", "JC", "JD"
  pinIndex: number;     // 1-12
  worldPosition: [number, number, number];
  electricalType: "signal" | "power" | "ground";
  voltage?: number;
}

// ── Damage / Validation ──────────────────────────────────────────────

export type DamageType =
  | "short-circuit"
  | "power-overload"
  | "voltage-mismatch"
  | "signal-contention"
  | "unconnected-power"
  | "reversed-polarity";

export interface DamageEvent {
  wireId: string;
  type: DamageType;
  severity: "warning" | "critical";
  title: string;
  message: string;
  realWorldConsequence: string;
  fix: string;
  position: [number, number, number];
}

// ── Interactive State ────────────────────────────────────────────────

export interface BoardInteractiveState {
  switches: boolean[];   // 16 switches
  leds: boolean[];       // 16 LEDs
  digits: boolean[][];   // 4 arrays of 7 booleans (seven-segment)
  digitActive: boolean[]; // 4 digit-active flags
}

export type ComponentInteractiveState = Record<
  string,
  {
    switchStates?: boolean[];
    buttonStates?: boolean[];
    ledStates?: boolean[];
    segmentStates?: boolean[];
    digitActive?: boolean[];
    keyStates?: boolean[];
  }
>;

// ── Tool Modes ───────────────────────────────────────────────────────

export type ToolMode = "select" | "place" | "wire" | "delete";

// ── Circuit Lab State ────────────────────────────────────────────────

export interface CircuitLabState {
  components: PlacedComponent[];
  wires: WireConnection[];
  selectedId: string | null;
  tool: ToolMode;
  ghostComponent: string | null; // defId being placed
  wireInProgress: { fromPin: PinRef; fromPos: [number, number, number] } | null;
  damages: DamageEvent[];
  powerBudget: {
    total_mA: number;
    limit_mA: number;
    components: { name: string; current_mA: number }[];
  };
  boardState: BoardInteractiveState;
  componentStates: ComponentInteractiveState;
}

// ── Actions ──────────────────────────────────────────────────────────

export type CircuitLabAction =
  | { type: "PLACE_COMPONENT"; defId: string; position: [number, number, number] }
  | { type: "MOVE_COMPONENT"; instanceId: string; position: [number, number, number] }
  | { type: "ROTATE_COMPONENT"; instanceId: string }
  | { type: "DELETE_COMPONENT"; instanceId: string }
  | { type: "START_WIRE"; fromPin: PinRef; fromPos: [number, number, number] }
  | { type: "FINISH_WIRE"; toPin: PinRef; toPos: [number, number, number] }
  | { type: "CANCEL_WIRE" }
  | { type: "DELETE_WIRE"; wireId: string }
  | { type: "SET_TOOL"; tool: ToolMode }
  | { type: "SET_GHOST"; defId: string | null }
  | { type: "SELECT"; id: string | null }
  | { type: "SET_DAMAGES"; damages: DamageEvent[] }
  | { type: "SET_POWER_BUDGET"; budget: CircuitLabState["powerBudget"] }
  | { type: "TOGGLE_BOARD_SWITCH"; index: number }
  | { type: "PUSH_BOARD_BUTTON"; label: string }
  | { type: "TOGGLE_COMPONENT_SWITCH"; instanceId: string; switchIndex: number }
  | { type: "PUSH_COMPONENT_BUTTON"; instanceId: string; buttonIndex: number }
  | { type: "PRESS_KEYPAD_KEY"; instanceId: string; keyIndex: number }
  | { type: "DERIVE_SIGNALS" };
