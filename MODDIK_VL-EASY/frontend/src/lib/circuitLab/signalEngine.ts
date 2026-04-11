import type {
  PlacedComponent,
  WireConnection,
  BoardInteractiveState,
  ComponentInteractiveState,
  ComponentDef,
} from "@/types/circuitLab";

/**
 * Single-pass signal propagation engine.
 *
 * Reads switch / button states from boardState and componentStates,
 * propagates HIGH signals through wires, and writes output states
 * (LEDs, seven-segment displays) back.
 */
export function deriveSignals(
  components: PlacedComponent[],
  wires: WireConnection[],
  boardState: BoardInteractiveState,
  componentStates: ComponentInteractiveState,
  _registry: ComponentDef[],
): { boardState: BoardInteractiveState; componentStates: ComponentInteractiveState } {
  // Deep-copy state so we don't mutate the originals
  const newBoard: BoardInteractiveState = {
    switches: [...boardState.switches],
    leds: new Array(16).fill(false),
    digits: Array.from({ length: 4 }, () => new Array(7).fill(false)),
    digitActive: new Array(4).fill(false),
  };

  const newComp: ComponentInteractiveState = {};
  for (const [id, s] of Object.entries(componentStates)) {
    newComp[id] = {
      switchStates: s.switchStates ? [...s.switchStates] : undefined,
      buttonStates: s.buttonStates ? [...s.buttonStates] : undefined,
      ledStates: s.ledStates ? new Array(s.ledStates.length).fill(false) : undefined,
      segmentStates: s.segmentStates ? new Array(s.segmentStates.length).fill(false) : undefined,
      digitActive: s.digitActive ? new Array(s.digitActive.length).fill(false) : undefined,
      keyStates: s.keyStates ? [...s.keyStates] : undefined,
    };
  }

  // Build a lookup: instanceId → defId
  const defLookup = new Map<string, string>();
  for (const c of components) {
    defLookup.set(c.instanceId, c.defId);
  }

  // ── Step 1: Collect pin signal values ─────────────────────────────
  // Key: "instanceId:pinId" → boolean (HIGH = true)
  const pinSignals = new Map<string, boolean>();

  // Board switches → virtual basys3 pins
  for (let i = 0; i < 16; i++) {
    if (newBoard.switches[i]) {
      pinSignals.set(`basys3:SW${i}`, true);
    }
  }

  // Component input pins
  for (const [instanceId, s] of Object.entries(componentStates)) {
    const defId = defLookup.get(instanceId);

    // Pmod SWT: switchStates[i] → pin(i+1)
    if (defId === "pmod-swt" && s.switchStates) {
      for (let i = 0; i < s.switchStates.length; i++) {
        if (s.switchStates[i]) {
          pinSignals.set(`${instanceId}:pin${i + 1}`, true);
        }
      }
    }

    // Pmod BTN: buttonStates[i] → pin(i+1)
    if (defId === "pmod-btn" && s.buttonStates) {
      for (let i = 0; i < s.buttonStates.length; i++) {
        if (s.buttonStates[i]) {
          pinSignals.set(`${instanceId}:pin${i + 1}`, true);
        }
      }
    }

    // Pmod KYPD: keyStates → pins (pass-through, keys drive pins HIGH)
    if (defId === "pmod-kypd" && s.keyStates) {
      for (let i = 0; i < s.keyStates.length; i++) {
        if (s.keyStates[i]) {
          pinSignals.set(`${instanceId}:pin${i + 1}`, true);
        }
      }
    }
  }

  // ── Step 2: Propagate through wires ───────────────────────────────
  for (const wire of wires) {
    const srcKey = `${wire.fromPin.instanceId}:${wire.fromPin.pinId}`;
    const dstKey = `${wire.toPin.instanceId}:${wire.toPin.pinId}`;

    if (pinSignals.get(srcKey)) {
      pinSignals.set(dstKey, true);
    }
    // Also propagate in reverse (wires are bidirectional for simple signals)
    if (pinSignals.get(dstKey)) {
      pinSignals.set(srcKey, true);
    }
  }

  // ── Step 3: Compute outputs ───────────────────────────────────────

  // Board LEDs: basys3:LD{i}
  for (let i = 0; i < 16; i++) {
    if (pinSignals.get(`basys3:LD${i}`)) {
      newBoard.leds[i] = true;
    }
  }

  // Component outputs
  for (const [instanceId, s] of Object.entries(newComp)) {
    const defId = defLookup.get(instanceId);

    // Pmod 8LD: pins pin1-pin4 → LD0-LD3, pins pin7-pin10 → LD4-LD7
    if (defId === "pmod-8ld" && s.ledStates) {
      const pinToLed: [string, number][] = [
        [`${instanceId}:pin1`, 0],
        [`${instanceId}:pin2`, 1],
        [`${instanceId}:pin3`, 2],
        [`${instanceId}:pin4`, 3],
        [`${instanceId}:pin7`, 4],
        [`${instanceId}:pin8`, 5],
        [`${instanceId}:pin9`, 6],
        [`${instanceId}:pin10`, 7],
      ];
      for (const [pinKey, ledIdx] of pinToLed) {
        if (pinSignals.get(pinKey)) {
          s.ledStates[ledIdx] = true;
        }
      }
    }

    // Pmod SSD: pin1=seg-a … pin7=seg-g, pin10=CAT (digit select)
    if (defId === "pmod-ssd" && s.segmentStates && s.digitActive) {
      for (let seg = 0; seg < 7; seg++) {
        if (pinSignals.get(`${instanceId}:pin${seg + 1}`)) {
          s.segmentStates[seg] = true;
        }
      }
      // pin10 = CAT (digit select)
      if (pinSignals.get(`${instanceId}:pin10`)) {
        s.digitActive[0] = true;
      }
    }
  }

  return { boardState: newBoard, componentStates: newComp };
}
