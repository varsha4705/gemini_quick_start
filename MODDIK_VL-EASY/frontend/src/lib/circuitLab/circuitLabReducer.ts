import type {
  CircuitLabState,
  CircuitLabAction,
  WireConnection,
  BoardInteractiveState,
} from "@/types/circuitLab";
import { deriveSignals } from "./signalEngine";
import { COMPONENT_REGISTRY } from "./componentRegistry";

let _wireCounter = 0;
function nextWireId() {
  return `wire_${++_wireCounter}`;
}

let _compCounter = 0;
function nextInstanceId() {
  return `comp_${++_compCounter}`;
}

const WIRE_COLORS = ["#33dd77", "#3399ff", "#ff6644", "#ffcc33", "#cc66ff", "#ff66aa"];
let _colorIdx = 0;
function nextWireColor() {
  return WIRE_COLORS[_colorIdx++ % WIRE_COLORS.length];
}

/** Compute an L-shaped wire path between two 3D points */
function computeWirePath(
  from: [number, number, number],
  to: [number, number, number],
): [number, number, number][] {
  const liftY = Math.max(from[1], to[1]) + 1.5;
  return [
    from,
    [from[0], liftY, from[2]],
    [to[0], liftY, from[2]],
    [to[0], liftY, to[2]],
    to,
  ];
}

const INTERACTIVE_DEF_IDS = new Set([
  "pmod-swt",
  "pmod-btn",
  "pmod-8ld",
  "pmod-ssd",
  "pmod-kypd",
]);

function makeDefaultComponentState(defId: string) {
  switch (defId) {
    case "pmod-swt":
      return { switchStates: new Array(4).fill(false) };
    case "pmod-btn":
      return { buttonStates: new Array(4).fill(false) };
    case "pmod-8ld":
      return { ledStates: new Array(8).fill(false) };
    case "pmod-ssd":
      return { segmentStates: new Array(7).fill(false), digitActive: new Array(1).fill(false) };
    case "pmod-kypd":
      return { keyStates: new Array(16).fill(false) };
    default:
      return {};
  }
}

function derive(state: CircuitLabState): CircuitLabState {
  const { boardState, componentStates } = deriveSignals(
    state.components,
    state.wires,
    state.boardState,
    state.componentStates,
    COMPONENT_REGISTRY,
  );
  return { ...state, boardState, componentStates };
}

const defaultBoardState: BoardInteractiveState = {
  switches: new Array(16).fill(false),
  leds: new Array(16).fill(false),
  digits: Array.from({ length: 4 }, () => new Array(7).fill(false)),
  digitActive: new Array(4).fill(false),
};

export const initialCircuitLabState: CircuitLabState = {
  components: [],
  wires: [],
  selectedId: null,
  tool: "select",
  ghostComponent: null,
  wireInProgress: null,
  damages: [],
  powerBudget: { total_mA: 0, limit_mA: 500, components: [] },
  boardState: { ...defaultBoardState, switches: [...defaultBoardState.switches], leds: [...defaultBoardState.leds], digits: defaultBoardState.digits.map(d => [...d]), digitActive: [...defaultBoardState.digitActive] },
  componentStates: {},
};

export function circuitLabReducer(
  state: CircuitLabState,
  action: CircuitLabAction,
): CircuitLabState {
  switch (action.type) {
    case "PLACE_COMPONENT": {
      const instanceId = nextInstanceId();
      const newState: CircuitLabState = {
        ...state,
        components: [
          ...state.components,
          {
            instanceId,
            defId: action.defId,
            position: action.position,
            rotation: 0,
          },
        ],
        selectedId: instanceId,
      };
      if (INTERACTIVE_DEF_IDS.has(action.defId)) {
        newState.componentStates = {
          ...newState.componentStates,
          [instanceId]: makeDefaultComponentState(action.defId),
        };
      }
      return newState;
    }

    case "MOVE_COMPONENT":
      return {
        ...state,
        components: state.components.map((c) =>
          c.instanceId === action.instanceId
            ? { ...c, position: action.position }
            : c,
        ),
      };

    case "ROTATE_COMPONENT":
      return {
        ...state,
        components: state.components.map((c) =>
          c.instanceId === action.instanceId
            ? { ...c, rotation: (c.rotation + Math.PI / 2) % (Math.PI * 2) }
            : c,
        ),
      };

    case "DELETE_COMPONENT": {
      // Also remove all wires connected to this component
      const wires = state.wires.filter(
        (w) =>
          w.fromPin.instanceId !== action.instanceId &&
          w.toPin.instanceId !== action.instanceId,
      );
      const { [action.instanceId]: _removed, ...remainingComponentStates } =
        state.componentStates;
      const afterDelete: CircuitLabState = {
        ...state,
        components: state.components.filter(
          (c) => c.instanceId !== action.instanceId,
        ),
        wires,
        selectedId:
          state.selectedId === action.instanceId ? null : state.selectedId,
        componentStates: remainingComponentStates,
      };
      return derive(afterDelete);
    }

    case "START_WIRE":
      return {
        ...state,
        wireInProgress: { fromPin: action.fromPin, fromPos: action.fromPos },
        tool: "wire",
      };

    case "FINISH_WIRE": {
      if (!state.wireInProgress) return state;
      const wire: WireConnection = {
        id: nextWireId(),
        fromPin: state.wireInProgress.fromPin,
        toPin: action.toPin,
        path: computeWirePath(state.wireInProgress.fromPos, action.toPos),
        color: nextWireColor(),
        status: "valid",
      };
      return derive({
        ...state,
        wires: [...state.wires, wire],
        wireInProgress: null,
      });
    }

    case "CANCEL_WIRE":
      return { ...state, wireInProgress: null };

    case "DELETE_WIRE":
      return derive({
        ...state,
        wires: state.wires.filter((w) => w.id !== action.wireId),
        selectedId:
          state.selectedId === action.wireId ? null : state.selectedId,
      });

    case "SET_TOOL":
      return {
        ...state,
        tool: action.tool,
        ghostComponent: action.tool !== "place" ? null : state.ghostComponent,
        wireInProgress: action.tool !== "wire" ? null : state.wireInProgress,
      };

    case "SET_GHOST":
      return {
        ...state,
        ghostComponent: action.defId,
        tool: action.defId ? "place" : state.tool,
      };

    case "SELECT":
      return { ...state, selectedId: action.id };

    case "SET_DAMAGES":
      return {
        ...state,
        damages: action.damages,
        // Update wire statuses based on damages
        wires: state.wires.map((w) => {
          const damage = action.damages.find((d) => d.wireId === w.id);
          if (damage) {
            return {
              ...w,
              status: damage.severity === "critical" ? "error" : "warning",
              errorType: damage.type,
            } as WireConnection;
          }
          return { ...w, status: "valid", errorType: undefined } as WireConnection;
        }),
      };

    case "SET_POWER_BUDGET":
      return { ...state, powerBudget: action.budget };

    case "TOGGLE_BOARD_SWITCH": {
      const switches = [...state.boardState.switches];
      switches[action.index] = !switches[action.index];
      return derive({
        ...state,
        boardState: { ...state.boardState, switches },
      });
    }

    case "PUSH_BOARD_BUTTON": {
      // Buttons are momentary; the UI handles the timeout.
      // Just derive signals with current state.
      return derive(state);
    }

    case "TOGGLE_COMPONENT_SWITCH": {
      const prev = state.componentStates[action.instanceId];
      if (!prev?.switchStates) return state;
      const switchStates = [...prev.switchStates];
      switchStates[action.switchIndex] = !switchStates[action.switchIndex];
      return derive({
        ...state,
        componentStates: {
          ...state.componentStates,
          [action.instanceId]: { ...prev, switchStates },
        },
      });
    }

    case "PUSH_COMPONENT_BUTTON": {
      const prev = state.componentStates[action.instanceId];
      if (!prev?.buttonStates) return state;
      const buttonStates = [...prev.buttonStates];
      buttonStates[action.buttonIndex] = true;
      return derive({
        ...state,
        componentStates: {
          ...state.componentStates,
          [action.instanceId]: { ...prev, buttonStates },
        },
      });
    }

    case "PRESS_KEYPAD_KEY": {
      const prev = state.componentStates[action.instanceId];
      if (!prev?.keyStates) return state;
      const keyStates = [...prev.keyStates];
      keyStates[action.keyIndex] = true;
      return derive({
        ...state,
        componentStates: {
          ...state.componentStates,
          [action.instanceId]: { ...prev, keyStates },
        },
      });
    }

    case "DERIVE_SIGNALS":
      return derive(state);

    default:
      return state;
  }
}
