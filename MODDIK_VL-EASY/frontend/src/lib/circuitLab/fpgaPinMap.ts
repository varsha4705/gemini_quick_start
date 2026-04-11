import type { FPGAPinDef } from "@/types/circuitLab";

/**
 * Basys3 Pmod Header Pin Positions
 *
 * Each Pmod header has 12 pins arranged in 2 rows of 6:
 *   Top row:    Pin 1-6  (1-4 = signal, 5 = VCC, 6 = GND)
 *   Bottom row: Pin 7-12 (7-10 = signal, 11 = VCC, 12 = GND)
 *
 * Positions are approximate 3D world coordinates matching the Basys3 GLB model.
 * The board is centered at origin, connectors are along the edges.
 */

const PIN_SPACING = 2.54; // 2.54mm pitch = ~2.54 3D units at scale
const ROW_GAP = 2.54;

function generatePmodHeader(
  headerName: string,
  baseX: number,
  baseY: number,
  baseZ: number,
  direction: "horizontal" | "vertical" = "horizontal",
): FPGAPinDef[] {
  const pins: FPGAPinDef[] = [];

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const pinIndex = row * 6 + col + 1;
      const isPower = col === 4;
      const isGround = col === 5;

      let x: number, y: number, z: number;
      if (direction === "horizontal") {
        x = baseX + col * PIN_SPACING;
        y = baseY;
        z = baseZ + row * ROW_GAP;
      } else {
        x = baseX + row * ROW_GAP;
        y = baseY;
        z = baseZ + col * PIN_SPACING;
      }

      pins.push({
        id: `${headerName}${pinIndex}`,
        pmodHeader: headerName,
        pinIndex,
        worldPosition: [x, y, z],
        electricalType: isPower ? "power" : isGround ? "ground" : "signal",
        voltage: isPower ? 3.3 : undefined,
      });
    }
  }

  return pins;
}

// Basys3 has 4 Pmod headers positioned around the board edges
// Approximate positions based on Basys3 board geometry (~100x66 3D units)
export const BASYS3_PMOD_PINS: FPGAPinDef[] = [
  // JA — top edge, left side
  ...generatePmodHeader("JA", -42, 3.5, -32, "horizontal"),
  // JB — top edge, right of JA
  ...generatePmodHeader("JB", -22, 3.5, -32, "horizontal"),
  // JC — top edge, right of JB
  ...generatePmodHeader("JC", -2, 3.5, -32, "horizontal"),
  // JXADC — top edge, right side
  ...generatePmodHeader("JXADC", 18, 3.5, -32, "horizontal"),
];

/** Get all pins for a specific Pmod header */
export function getPmodHeaderPins(header: string): FPGAPinDef[] {
  return BASYS3_PMOD_PINS.filter((p) => p.pmodHeader === header);
}

/** Find a specific pin by ID */
export function findFPGAPin(id: string): FPGAPinDef | undefined {
  return BASYS3_PMOD_PINS.find((p) => p.id === id);
}
