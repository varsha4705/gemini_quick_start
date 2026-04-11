/**
 * Generates a Verilog testbench wrapper for VFEP interactive simulation.
 *
 * The wrapper:
 * - Instantiates the user's top module
 * - Maps I/O ports to Basys3 board signals (led[15:0], sw[15:0], btnU/C/D/L/R, seg, an, clk)
 * - Calls $vpi_bridge_init for VPI communication
 * - Generates a 100 MHz clock (Basys3 default)
 */

// ── Types ───────────────────────────────────────────────────────────

export interface WrapperConfig {
  topModule: string;
  ports: {
    name: string;
    direction: "input" | "output" | "inout";
    width: number;
  }[];
}

// ── Basys3 board defaults ───────────────────────────────────────────

const BASYS3_LED_COUNT = 16;
const BASYS3_SW_COUNT = 16;
const BASYS3_CLOCK_MHZ = 100;
const BASYS3_HALF_PERIOD_NS = Math.round(1000 / (2 * BASYS3_CLOCK_MHZ)); // 5ns

const BASYS3_BUTTONS = ["btnU", "btnC", "btnD", "btnL", "btnR"];
const BASYS3_VGA_PORTS = ["hsync", "vsync", "vgaRed", "vgaGreen", "vgaBlue"];
const BASYS3_STANDARD_PORTS = ["clk", "led", "sw", "seg", "an", ...BASYS3_BUTTONS, ...BASYS3_VGA_PORTS];

/**
 * Generate a testbench wrapper for VPI-based interactive simulation
 * targeting the Basys3 (Artix-7) board.
 */
export function generateWrapper(config: WrapperConfig): string {
  const { topModule, ports } = config;

  // Detect which standard Basys3 ports the user module uses
  const hasClk = ports.some((p) => p.name === "clk");
  const hasLed = ports.some((p) => p.name === "led");
  const hasSw = ports.some((p) => p.name === "sw");
  const hasSeg = ports.some((p) => p.name === "seg");
  const hasAn = ports.some((p) => p.name === "an");
  const usedButtons = BASYS3_BUTTONS.filter((btn) =>
    ports.some((p) => p.name === btn)
  );

  // Detect VGA ports
  const hasHsync = ports.some((p) => p.name === "hsync");
  const hasVsync = ports.some((p) => p.name === "vsync");
  const hasVgaRed = ports.some((p) => p.name === "vgaRed");
  const hasVgaGreen = ports.some((p) => p.name === "vgaGreen");
  const hasVgaBlue = ports.some((p) => p.name === "vgaBlue");
  const hasVga = hasHsync && hasVsync && (hasVgaRed || hasVgaGreen || hasVgaBlue);

  const lines: string[] = [
    "`timescale 1ns / 1ps",
    "",
    "module wrapper;",
    "",
    `  // Basys3 clock: ${BASYS3_CLOCK_MHZ} MHz → half period = ${BASYS3_HALF_PERIOD_NS} ns`,
    `  reg clk;`,
    "",
    `  // Basys3 I/O`,
  ];

  // Standard board signals
  if (hasLed) lines.push(`  wire [${BASYS3_LED_COUNT - 1}:0] led;`);
  if (hasSw) lines.push(`  reg  [${BASYS3_SW_COUNT - 1}:0] sw;`);
  if (hasSeg) lines.push(`  wire [6:0] seg;`);
  if (hasAn) lines.push(`  wire [3:0] an;`);
  for (const btn of usedButtons) {
    lines.push(`  reg  ${btn};`);
  }

  // VGA output signals (active when design has VGA ports)
  if (hasVga) {
    lines.push("");
    lines.push(`  // VGA output (640x480 @ 60Hz)`);
    if (hasHsync) lines.push(`  wire hsync;`);
    if (hasVsync) lines.push(`  wire vsync;`);
    if (hasVgaRed) lines.push(`  wire [3:0] vgaRed;`);
    if (hasVgaGreen) lines.push(`  wire [3:0] vgaGreen;`);
    if (hasVgaBlue) lines.push(`  wire [3:0] vgaBlue;`);
  }

  // Non-standard ports
  for (const port of ports) {
    if (BASYS3_STANDARD_PORTS.includes(port.name)) continue;
    const range = port.width > 1 ? `[${port.width - 1}:0] ` : "";
    if (port.direction === "input") {
      lines.push(`  reg ${range}${port.name};`);
    } else {
      lines.push(`  wire ${range}${port.name};`);
    }
  }

  lines.push("");
  lines.push(`  // Instantiate user design`);
  lines.push(`  ${topModule} dut (`);

  const portConns = ports.map((p) => `    .${p.name}(${p.name})`);
  lines.push(portConns.join(",\n"));
  lines.push(`  );`);

  lines.push("");
  lines.push(`  // Clock generator`);
  lines.push(`  initial clk = 0;`);
  lines.push(`  always #${BASYS3_HALF_PERIOD_NS} clk = ~clk;`);

  lines.push("");
  lines.push(`  // Initialize inputs`);
  lines.push(`  initial begin`);
  if (hasSw) lines.push(`    sw = ${BASYS3_SW_COUNT}'b0;`);
  for (const btn of usedButtons) {
    lines.push(`    ${btn} = 0;`);
  }
  for (const port of ports) {
    if (BASYS3_STANDARD_PORTS.includes(port.name) || port.direction !== "input") continue;
    lines.push(`    ${port.name} = 0;`);
  }
  lines.push(`  end`);

  lines.push("");
  lines.push(`  // VPI bridge — init resolves handles, tick runs at pixel clock rate`);
  lines.push(`  initial $vpi_bridge_init;`);
  lines.push("");
  lines.push(`  // Tick divider — call VPI at 25MHz (every 4th clk edge) to reduce overhead`);
  lines.push(`  reg [1:0] vpi_div;`);
  lines.push(`  initial vpi_div = 0;`);
  lines.push(`  always @(posedge clk) begin`);
  lines.push(`    vpi_div <= vpi_div + 1;`);
  lines.push(`    if (vpi_div == 2'b11) $vpi_bridge_tick;`);
  lines.push(`  end`);

  lines.push("");
  lines.push(`endmodule`);

  return lines.join("\n") + "\n";
}

/**
 * Simple port extractor — parses module declaration from Verilog source.
 * Handles ANSI-style port declarations.
 */
export function extractPorts(
  source: string,
  topModule: string
): WrapperConfig["ports"] {
  const ports: WrapperConfig["ports"] = [];

  const moduleRe = new RegExp(
    `module\\s+${topModule}\\s*(?:#\\s*\\([^)]*\\)\\s*)?\\(([^;]*?)\\)\\s*;`,
    "s"
  );
  const match = source.match(moduleRe);
  if (!match) return ports;

  const portBlock = match[1];

  const portRe =
    /\b(input|output|inout)\s+(?:reg\s+|wire\s+)?(?:\[(\d+):(\d+)\]\s+)?(\w+)/g;
  let m;
  while ((m = portRe.exec(portBlock)) !== null) {
    const direction = m[1] as "input" | "output" | "inout";
    const hi = m[2] !== undefined ? parseInt(m[2], 10) : 0;
    const lo = m[3] !== undefined ? parseInt(m[3], 10) : 0;
    const width = m[2] !== undefined ? Math.abs(hi - lo) + 1 : 1;
    const name = m[4];
    ports.push({ name, direction, width });
  }

  return ports;
}
