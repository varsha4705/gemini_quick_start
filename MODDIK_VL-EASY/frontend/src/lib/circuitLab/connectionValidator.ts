import type {
  PlacedComponent,
  WireConnection,
  ComponentDef,
  DamageEvent,
  PinDef,
  PinRef,
} from "@/types/circuitLab";
import { BASYS3_PMOD_PINS } from "./fpgaPinMap";

interface ResolvedPin {
  pinDef: PinDef;
  instanceId: string;
  worldPosition: [number, number, number];
}

function resolvePin(
  ref: PinRef,
  wire: WireConnection,
  components: PlacedComponent[],
  registry: ComponentDef[],
): ResolvedPin | null {
  if (ref.instanceId === "basys3") {
    const fpgaPin = BASYS3_PMOD_PINS.find((p) => p.id === ref.pinId);
    if (!fpgaPin) return null;
    return {
      pinDef: {
        id: fpgaPin.id,
        label: fpgaPin.id,
        type: "female-header",
        side: "top",
        offset: 0,
        electricalType: fpgaPin.electricalType,
        voltage: fpgaPin.voltage,
        direction: fpgaPin.electricalType === "signal" ? "bidirectional" : "input",
      },
      instanceId: "basys3",
      worldPosition: fpgaPin.worldPosition,
    };
  }

  const comp = components.find((c) => c.instanceId === ref.instanceId);
  if (!comp) return null;
  const def = registry.find((d) => d.id === comp.defId);
  if (!def) return null;
  const pinDef = def.pins.find((p) => p.id === ref.pinId);
  if (!pinDef) return null;

  // Get wire endpoint position
  const isFrom = ref === wire.fromPin;
  const pos = isFrom ? wire.path[0] : wire.path[wire.path.length - 1];

  return {
    pinDef,
    instanceId: ref.instanceId,
    worldPosition: pos as [number, number, number],
  };
}

function midpoint(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2, (a[2] + b[2]) / 2];
}

export function validateCircuit(
  components: PlacedComponent[],
  wires: WireConnection[],
  registry: ComponentDef[],
): DamageEvent[] {
  const damages: DamageEvent[] = [];

  for (const wire of wires) {
    const from = resolvePin(wire.fromPin, wire, components, registry);
    const to = resolvePin(wire.toPin, wire, components, registry);
    if (!from || !to) continue;

    const pos = midpoint(from.worldPosition, to.worldPosition);

    // ── Rule 1: Short Circuit — power directly to ground ──
    if (
      (from.pinDef.electricalType === "power" && to.pinDef.electricalType === "ground") ||
      (from.pinDef.electricalType === "ground" && to.pinDef.electricalType === "power")
    ) {
      damages.push({
        wireId: wire.id,
        type: "short-circuit",
        severity: "critical",
        title: "Short Circuit Detected",
        message: `Direct connection between ${from.pinDef.label} (power) and ${to.pinDef.label} (ground).`,
        realWorldConsequence:
          "This creates a direct path from VCC to GND with near-zero resistance. " +
          "The resulting current surge would burn the copper trace, overheat the voltage regulator, " +
          "and potentially damage the FPGA chip permanently.",
        fix: "Never connect power directly to ground. Use a load (LED, resistor, motor) in between.",
        position: pos,
      });
      continue;
    }

    // ── Rule 2: Voltage Mismatch — 5V signal into 3.3V-rated pin ──
    const fromV = from.pinDef.voltage;
    const toV = to.pinDef.voltage;
    if (fromV && toV && fromV > toV * 1.1) {
      damages.push({
        wireId: wire.id,
        type: "voltage-mismatch",
        severity: "critical",
        title: "Voltage Mismatch",
        message: `${from.pinDef.label} outputs ${fromV}V but ${to.pinDef.label} is rated for ${toV}V.`,
        realWorldConsequence:
          "Exceeding the rated voltage on an FPGA I/O pin destroys the input protection diodes " +
          "and can damage the entire I/O bank, affecting multiple pins at once.",
        fix: `Use a voltage level shifter or a voltage divider (two resistors) to step down from ${fromV}V to ${toV}V.`,
        position: pos,
      });
      continue;
    }

    // ── Rule 3: Signal Contention — two outputs driving same net ──
    // Check if this wire's target pin already has another output driving it
    if (from.pinDef.direction === "output" && to.pinDef.direction === "output") {
      damages.push({
        wireId: wire.id,
        type: "signal-contention",
        severity: "critical",
        title: "Signal Contention",
        message: `Both ${from.pinDef.label} and ${to.pinDef.label} are configured as outputs.`,
        realWorldConsequence:
          "Two outputs driving the same wire creates a 'bus fight' where one tries to drive HIGH " +
          "and the other LOW. This causes excessive current flow through both output buffers, " +
          "overheating and eventually destroying them.",
        fix: "Only one output should drive a wire. Use a multiplexer, tri-state buffer, or change one pin to input.",
        position: pos,
      });
      continue;
    }

    // ── Rule 4: Reversed Polarity (LED) ──
    if (
      from.pinDef.electricalType === "ground" &&
      to.pinDef.id === "anode"
    ) {
      damages.push({
        wireId: wire.id,
        type: "reversed-polarity",
        severity: "warning",
        title: "Reversed Polarity",
        message: `Ground connected to LED anode (+). The LED is reverse-biased.`,
        realWorldConsequence:
          "A reverse-biased LED won't light up. Most LEDs can tolerate 5V reverse voltage, " +
          "but exceeding this can cause breakdown and permanent damage.",
        fix: "Connect the anode (+) to a signal/power source through a current-limiting resistor, " +
          "and connect the cathode (-) to ground.",
        position: pos,
      });
      continue;
    }
    if (
      from.pinDef.electricalType === "power" &&
      to.pinDef.id === "cathode"
    ) {
      damages.push({
        wireId: wire.id,
        type: "reversed-polarity",
        severity: "warning",
        title: "Reversed Polarity",
        message: `Power connected to LED cathode (-). The LED is reverse-biased.`,
        realWorldConsequence:
          "A reverse-biased LED won't light up and may be damaged if the reverse voltage exceeds its rating.",
        fix: "Connect the cathode (-) to ground, and the anode (+) to the signal source through a resistor.",
        position: pos,
      });
      continue;
    }
  }

  // ── Rule 5: Power Overload — total current exceeds USB limit ──
  let totalCurrent = 0;
  const currentComponents: { name: string; current_mA: number }[] = [];

  for (const comp of components) {
    const def = registry.find((d) => d.id === comp.defId);
    if (def?.maxCurrent_mA) {
      // Only count if the component has at least one wire connected
      const hasWire = wires.some(
        (w) =>
          w.fromPin.instanceId === comp.instanceId ||
          w.toPin.instanceId === comp.instanceId,
      );
      if (hasWire) {
        totalCurrent += def.maxCurrent_mA;
        currentComponents.push({
          name: def.name,
          current_mA: def.maxCurrent_mA,
        });
      }
    }
  }

  if (totalCurrent > 500) {
    // Find a wire to attach this damage to (use the last wire)
    const lastWire = wires[wires.length - 1];
    if (lastWire) {
      damages.push({
        wireId: lastWire.id + "_power",
        type: "power-overload",
        severity: "critical",
        title: "I/O Power Budget Exceeded",
        message: `Total current draw: ${totalCurrent}mA exceeds USB limit of 500mA.`,
        realWorldConsequence:
          "The USB port can only supply 500mA. Exceeding this causes the host PC's USB controller " +
          "to shut down the port for safety, or the FPGA's on-board voltage regulator overheats " +
          "and goes into thermal shutdown, resetting the board repeatedly.",
        fix: `Use an external 5V power supply for high-current components. ` +
          `Current breakdown: ${currentComponents.map((c) => `${c.name} (${c.current_mA}mA)`).join(", ")}`,
        position: [0, 8, 0],
      });
    }
  }

  // ── Rule 6: Unconnected Power Pins ──
  for (const comp of components) {
    const def = registry.find((d) => d.id === comp.defId);
    if (!def) continue;

    const powerPins = def.pins.filter((p) => p.electricalType === "power");
    const groundPins = def.pins.filter((p) => p.electricalType === "ground");

    // Only check if component has at least one signal wire connected
    const hasSignalWire = wires.some(
      (w) =>
        (w.fromPin.instanceId === comp.instanceId &&
          def.pins.find((p) => p.id === w.fromPin.pinId)?.electricalType === "signal") ||
        (w.toPin.instanceId === comp.instanceId &&
          def.pins.find((p) => p.id === w.toPin.pinId)?.electricalType === "signal"),
    );
    if (!hasSignalWire) continue;

    for (const pp of powerPins) {
      const connected = wires.some(
        (w) =>
          (w.fromPin.instanceId === comp.instanceId && w.fromPin.pinId === pp.id) ||
          (w.toPin.instanceId === comp.instanceId && w.toPin.pinId === pp.id),
      );
      if (!connected) {
        damages.push({
          wireId: `unconnected_${comp.instanceId}_${pp.id}`,
          type: "unconnected-power",
          severity: "warning",
          title: "Missing Power Connection",
          message: `${def.name}: ${pp.label} pin is not connected.`,
          realWorldConsequence:
            "Without power, the component will not function. Some ICs may behave unpredictably " +
            "with floating power pins, potentially drawing current through signal pins (latch-up).",
          fix: `Connect ${pp.label} to a ${pp.voltage ?? 3.3}V power source.`,
          position: comp.position,
        });
      }
    }

    for (const gp of groundPins) {
      const connected = wires.some(
        (w) =>
          (w.fromPin.instanceId === comp.instanceId && w.fromPin.pinId === gp.id) ||
          (w.toPin.instanceId === comp.instanceId && w.toPin.pinId === gp.id),
      );
      if (!connected) {
        damages.push({
          wireId: `unconnected_${comp.instanceId}_${gp.id}`,
          type: "unconnected-power",
          severity: "warning",
          title: "Missing Ground Connection",
          message: `${def.name}: ${gp.label} pin is not connected to ground.`,
          realWorldConsequence:
            "Without a ground reference, the component has no return path for current. " +
            "This can cause signal levels to float, creating unpredictable behavior and potential damage.",
          fix: `Connect ${gp.label} to GND.`,
          position: comp.position,
        });
      }
    }
  }

  return damages;
}
