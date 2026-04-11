/**
 * Verilog-to-Netlist Parser for RTL Schematic Generation
 *
 * Parses synthesizable Verilog source and extracts:
 * - Module ports (input/output/inout with bit widths)
 * - Continuous assigns → decomposed into primitive gate nodes
 * - Gate primitives (and, or, not, xor, nand, nor, xnor, buf)
 * - Module instances → rendered as black-box rectangles
 * - Always blocks → rendered as process blocks
 */

// ── Types ───────────────────────────────────────────────────────────

export type GateKind =
  | "AND" | "OR" | "NOT" | "XOR"
  | "NAND" | "NOR" | "XNOR" | "BUF"
  | "MUX" | "REDUCE_AND" | "REDUCE_OR" | "REDUCE_XOR";

export type NodeKind = "gate" | "instance" | "always" | "constant";

export interface NetlistPort {
  name: string;
  direction: "input" | "output" | "inout";
  width: number;
}

export interface NodePin {
  name: string;       // pin label (e.g. "A", "B", "Y", "D", "Q")
  net: string;        // net name this pin connects to
  direction: "in" | "out";
}

export interface SchematicNode {
  id: string;
  kind: NodeKind;
  gate?: GateKind;
  label: string;       // display label (gate type or instance name)
  moduleName?: string;  // for instances: the module type
  pins: NodePin[];
  width?: number;       // bit width for bus operations
}

export interface Netlist {
  moduleName: string;
  ports: NetlistPort[];
  nodes: SchematicNode[];
  wires: { name: string; width: number }[];
}

// ── Operator → Gate mapping ─────────────────────────────────────────

const BINARY_OP_GATE: Record<string, GateKind> = {
  "&": "AND", "|": "OR", "^": "XOR",
  "~&": "NAND", "~|": "NOR", "~^": "XNOR", "^~": "XNOR",
};

const BUILTIN_GATES = ["and", "or", "not", "xor", "nand", "nor", "xnor", "buf", "notif0", "notif1", "bufif0", "bufif1"];

// ── Helper: strip comments ──────────────────────────────────────────

function stripComments(src: string): string {
  // Remove // comments
  let result = src.replace(/\/\/.*$/gm, "");
  // Remove /* ... */ comments
  result = result.replace(/\/\*[\s\S]*?\*\//g, "");
  return result;
}

// ── Helper: unique ID generator ─────────────────────────────────────

let _idCounter = 0;
function uid(prefix: string): string {
  return `${prefix}_${++_idCounter}`;
}

// ── Expression parser (recursive descent for assign expressions) ────

interface ExprResult {
  net: string;           // the net name carrying this expression's result
  nodes: SchematicNode[]; // any gate nodes created
}

function parseExpression(
  expr: string,
  nodes: SchematicNode[],
  declaredWires: Map<string, number>,
): ExprResult {
  expr = expr.trim();

  // Remove outer parentheses
  while (expr.startsWith("(") && findMatchingParen(expr, 0) === expr.length - 1) {
    expr = expr.slice(1, -1).trim();
  }

  // Ternary: cond ? a : b → MUX
  const ternaryIdx = findTernary(expr);
  if (ternaryIdx >= 0) {
    const condExpr = expr.slice(0, ternaryIdx).trim();
    const rest = expr.slice(ternaryIdx + 1);
    const colonIdx = findColon(rest);
    const trueExpr = rest.slice(0, colonIdx).trim();
    const falseExpr = rest.slice(colonIdx + 1).trim();

    const condR = parseExpression(condExpr, nodes, declaredWires);
    const trueR = parseExpression(trueExpr, nodes, declaredWires);
    const falseR = parseExpression(falseExpr, nodes, declaredWires);
    const outNet = uid("mux_out");

    nodes.push({
      id: uid("mux"),
      kind: "gate",
      gate: "MUX",
      label: "MUX",
      pins: [
        { name: "D0", net: falseR.net, direction: "in" },
        { name: "D1", net: trueR.net, direction: "in" },
        { name: "S", net: condR.net, direction: "in" },
        { name: "Y", net: outNet, direction: "out" },
      ],
    });
    return { net: outNet, nodes };
  }

  // Binary operators (lowest precedence first): |, ^, &
  for (const [op, gate] of [
    ["|", "OR"], ["^", "XOR"], ["&", "AND"],
  ] as [string, GateKind][]) {
    const idx = findBinaryOp(expr, op);
    if (idx >= 0) {
      const leftExpr = expr.slice(0, idx).trim();
      const rightExpr = expr.slice(idx + op.length).trim();
      const leftR = parseExpression(leftExpr, nodes, declaredWires);
      const rightR = parseExpression(rightExpr, nodes, declaredWires);
      const outNet = uid(`${gate.toLowerCase()}_out`);

      nodes.push({
        id: uid(gate.toLowerCase()),
        kind: "gate",
        gate,
        label: gate,
        pins: [
          { name: "A", net: leftR.net, direction: "in" },
          { name: "B", net: rightR.net, direction: "in" },
          { name: "Y", net: outNet, direction: "out" },
        ],
      });
      return { net: outNet, nodes };
    }
  }

  // Unary NOT: ~expr
  if (expr.startsWith("~")) {
    const inner = parseExpression(expr.slice(1), nodes, declaredWires);
    const outNet = uid("not_out");
    nodes.push({
      id: uid("not"),
      kind: "gate",
      gate: "NOT",
      label: "NOT",
      pins: [
        { name: "A", net: inner.net, direction: "in" },
        { name: "Y", net: outNet, direction: "out" },
      ],
    });
    return { net: outNet, nodes };
  }

  // Unary reduction: &a, |a, ^a
  if (expr.startsWith("&") || expr.startsWith("|") || expr.startsWith("^")) {
    const op = expr[0];
    const inner = parseExpression(expr.slice(1), nodes, declaredWires);
    const gate: GateKind = op === "&" ? "REDUCE_AND" : op === "|" ? "REDUCE_OR" : "REDUCE_XOR";
    const outNet = uid("red_out");
    nodes.push({
      id: uid("reduce"),
      kind: "gate",
      gate,
      label: `${gate}`,
      pins: [
        { name: "A", net: inner.net, direction: "in" },
        { name: "Y", net: outNet, direction: "out" },
      ],
    });
    return { net: outNet, nodes };
  }

  // Constant: number literal (e.g., 1'b0, 4'hF, 0, 1)
  if (/^\d+'[bBhHdDoO][\da-fA-F_xXzZ]+$/.test(expr) || /^\d+$/.test(expr)) {
    const constNet = uid("const");
    nodes.push({
      id: constNet,
      kind: "constant",
      label: expr,
      pins: [{ name: "Y", net: constNet, direction: "out" }],
    });
    return { net: constNet, nodes };
  }

  // Bit select: name[idx] or name[hi:lo]
  const bitSelMatch = expr.match(/^(\w+)\[(.+)\]$/);
  if (bitSelMatch) {
    return { net: expr.replace(/\s/g, ""), nodes };
  }

  // Concatenation: {a, b, c}
  if (expr.startsWith("{") && expr.endsWith("}")) {
    // Treat as a single bus net for simplicity
    return { net: expr, nodes };
  }

  // Simple identifier (wire/port name)
  return { net: expr.trim(), nodes };
}

// ── Find helpers for expression parsing ─────────────────────────────

function findMatchingParen(s: string, start: number): number {
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") { depth--; if (depth === 0) return i; }
  }
  return -1;
}

function findBinaryOp(expr: string, op: string): number {
  let depth = 0;
  // Search right-to-left for left-associativity
  for (let i = expr.length - 1; i >= 1; i--) {
    if (expr[i] === ")") depth++;
    else if (expr[i] === "(") depth--;
    else if (depth === 0 && expr[i] === op[0]) {
      // Make sure it's not a unary op (check previous char)
      const prev = expr[i - 1];
      if (prev && /[a-zA-Z0-9_)\]]/.test(prev)) {
        // Multi-char ops
        if (op.length > 1) {
          if (expr.slice(i, i + op.length) === op) return i;
        } else {
          // Single char — make sure it's not inside ~& ~| ~^
          if (i > 0 && expr[i - 1] === "~") continue;
          return i;
        }
      }
    }
  }
  return -1;
}

function findTernary(expr: string): number {
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === "(") depth++;
    else if (expr[i] === ")") depth--;
    else if (depth === 0 && expr[i] === "?") return i;
  }
  return -1;
}

function findColon(expr: string): number {
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === "(" || expr[i] === "{") depth++;
    else if (expr[i] === ")" || expr[i] === "}") depth--;
    else if (depth === 0 && expr[i] === ":") return i;
  }
  return expr.length;
}

// ── Main parser ─────────────────────────────────────────────────────

export function parseVerilog(source: string): Netlist {
  _idCounter = 0;
  const clean = stripComments(source);

  // Extract first module
  const moduleMatch = clean.match(new RegExp("module\\s+(\\w+)\\s*(?:#\\s*\\([^)]*\\)\\s*)?\\(([^;]*?)\\)\\s*;", "s"));
  if (!moduleMatch) {
    return { moduleName: "unknown", ports: [], nodes: [], wires: [] };
  }

  const moduleName = moduleMatch[1];
  const portBlock = moduleMatch[2];

  // Get module body (everything between module...endmodule)
  const bodyStart = clean.indexOf(";", clean.indexOf(moduleMatch[0])) + 1;
  const bodyEnd = clean.indexOf("endmodule", bodyStart);
  const body = bodyEnd > bodyStart ? clean.slice(bodyStart, bodyEnd) : "";

  // ── Parse ports ───────────────────────────────────────────────────
  const ports: NetlistPort[] = [];
  const portRe = /\b(input|output|inout)\s+(?:reg\s+|wire\s+)?(?:\[(\d+):(\d+)\]\s+)?(\w+)/g;
  let pm;
  while ((pm = portRe.exec(portBlock)) !== null) {
    const direction = pm[1] as "input" | "output" | "inout";
    const hi = pm[2] !== undefined ? parseInt(pm[2], 10) : 0;
    const lo = pm[3] !== undefined ? parseInt(pm[3], 10) : 0;
    const width = pm[2] !== undefined ? Math.abs(hi - lo) + 1 : 1;
    ports.push({ name: pm[4], direction, width });
  }

  // Also parse port declarations in body (non-ANSI style)
  const bodyPortRe = /\b(input|output|inout)\s+(?:reg\s+|wire\s+)?(?:\[(\d+):(\d+)\]\s+)?(\w+)\s*;/g;
  while ((pm = bodyPortRe.exec(body)) !== null) {
    const name = pm[4];
    if (!ports.find((p) => p.name === name)) {
      const direction = pm[1] as "input" | "output" | "inout";
      const hi = pm[2] !== undefined ? parseInt(pm[2], 10) : 0;
      const lo = pm[3] !== undefined ? parseInt(pm[3], 10) : 0;
      const width = pm[2] !== undefined ? Math.abs(hi - lo) + 1 : 1;
      ports.push({ name, direction, width });
    }
  }

  // ── Parse wire/reg declarations ───────────────────────────────────
  const declaredWires = new Map<string, number>();
  for (const p of ports) declaredWires.set(p.name, p.width);

  const wireRe = /\b(?:wire|reg)\s+(?:\[(\d+):(\d+)\]\s+)?(\w+)\s*;/g;
  let wm;
  while ((wm = wireRe.exec(body)) !== null) {
    const hi = wm[1] !== undefined ? parseInt(wm[1], 10) : 0;
    const lo = wm[2] !== undefined ? parseInt(wm[2], 10) : 0;
    const width = wm[1] !== undefined ? Math.abs(hi - lo) + 1 : 1;
    declaredWires.set(wm[3], width);
  }

  const nodes: SchematicNode[] = [];

  // ── Parse assign statements ───────────────────────────────────────
  const assignRe = /\bassign\s+(\S+?)\s*=\s*(.+?)\s*;/g;
  let am;
  while ((am = assignRe.exec(body)) !== null) {
    const target = am[1].trim();
    const expr = am[2].trim();
    const result = parseExpression(expr, [], declaredWires);

    // If expression created gate nodes, add them and connect output to target
    if (result.nodes.length > 0) {
      for (const n of result.nodes) nodes.push(n);
      // Connect the final node's output to the target net
      const lastNode = result.nodes[result.nodes.length - 1];
      const outPin = lastNode.pins.find((p) => p.direction === "out");
      if (outPin) outPin.net = target;
    } else {
      // Direct assignment (wire aliasing) — create a BUF
      nodes.push({
        id: uid("buf"),
        kind: "gate",
        gate: "BUF",
        label: "BUF",
        pins: [
          { name: "A", net: result.net, direction: "in" },
          { name: "Y", net: target, direction: "out" },
        ],
      });
    }
  }

  // ── Parse gate primitives ─────────────────────────────────────────
  const gateRe = new RegExp(
    `\\b(${BUILTIN_GATES.join("|")})\\s+(?:\\w+\\s*)?\\(([^)]+)\\)\\s*;`,
    "g"
  );
  let gm;
  while ((gm = gateRe.exec(body)) !== null) {
    const gateType = gm[1].toUpperCase() as GateKind;
    const args = gm[2].split(",").map((s) => s.trim());

    if (gateType === "NOT" || gateType === "BUF") {
      // not(y, a) or buf(y, a)
      const pins: NodePin[] = [
        { name: "A", net: args[1] || "", direction: "in" },
        { name: "Y", net: args[0] || "", direction: "out" },
      ];
      nodes.push({ id: uid(gateType.toLowerCase()), kind: "gate", gate: gateType, label: gateType, pins });
    } else {
      // and(y, a, b, ...) — first arg is output, rest are inputs
      const outNet = args[0] || "";
      const pins: NodePin[] = args.slice(1).map((net, i) => ({
        name: String.fromCharCode(65 + i), // A, B, C, ...
        net,
        direction: "in" as const,
      }));
      pins.push({ name: "Y", net: outNet, direction: "out" });
      nodes.push({ id: uid(gateType.toLowerCase()), kind: "gate", gate: gateType, label: gateType, pins });
    }
  }

  // ── Parse module instances ────────────────────────────────────────
  // Match: module_name [#(...)] instance_name ( .port(net), ... );
  const instRe = /\b(\w+)\s+(?:#\s*\([^)]*\)\s+)?(\w+)\s*\(\s*((?:\.\w+\s*\([^)]*\)\s*,?\s*)+)\)\s*;/g;
  let im;
  while ((im = instRe.exec(body)) !== null) {
    const modName = im[1];
    const instName = im[2];

    // Skip if it's a known keyword or gate primitive
    if (["module", "assign", "always", "initial", "wire", "reg", "input", "output", "inout",
         "parameter", "localparam", "genvar", "generate", "endgenerate",
         ...BUILTIN_GATES].includes(modName)) continue;

    const portConns = im[3];
    const connRe = /\.(\w+)\s*\(([^)]*)\)/g;
    const pins: NodePin[] = [];
    let cm;
    while ((cm = connRe.exec(portConns)) !== null) {
      const pinName = cm[1];
      const netName = cm[2].trim();
      // Guess direction: if the net is an output port of the parent, it's likely an output
      const parentPort = ports.find((p) => p.name === netName);
      const dir = parentPort?.direction === "output" ? "out" : "in";
      pins.push({ name: pinName, net: netName, direction: dir as "in" | "out" });
    }

    // Ensure at least one output pin
    if (!pins.some((p) => p.direction === "out") && pins.length > 0) {
      pins[pins.length - 1].direction = "out";
    }

    nodes.push({
      id: uid("inst"),
      kind: "instance",
      label: instName,
      moduleName: modName,
      pins,
    });
  }

  // ── Parse always blocks ───────────────────────────────────────────
  const alwaysRe = /\balways\s*@\s*\(([^)]*)\)\s*begin([\s\S]*?)end/g;
  let al;
  while ((al = alwaysRe.exec(body)) !== null) {
    const sensitivity = al[1].trim();
    const blockBody = al[2];

    const isClocked = /posedge|negedge/.test(sensitivity);
    const label = isClocked ? "FF / REG" : "COMB";

    // Extract assigned signals (outputs) from the block
    const assignedSignals = new Set<string>();
    const blockAssignRe = /(\w+)\s*<=?\s*/g;
    let ba;
    while ((ba = blockAssignRe.exec(blockBody)) !== null) {
      if (!["if", "else", "case", "begin", "end", "for", "while"].includes(ba[1])) {
        assignedSignals.add(ba[1]);
      }
    }

    // Extract read signals (inputs)
    const readSignals = new Set<string>();
    const sensSignals = sensitivity.replace(/posedge|negedge/g, "").split(/[,\s]+/).filter(Boolean);
    for (const s of sensSignals) readSignals.add(s);

    // Parse referenced identifiers in expressions
    const identRe = /\b([a-zA-Z_]\w*)\b/g;
    let ir;
    while ((ir = identRe.exec(blockBody)) !== null) {
      const name = ir[1];
      if (!assignedSignals.has(name) && declaredWires.has(name) &&
          !["if", "else", "case", "begin", "end", "for", "while", "reg", "wire", "integer"].includes(name)) {
        readSignals.add(name);
      }
    }

    const pins: NodePin[] = [];
    for (const sig of readSignals) {
      pins.push({ name: sig, net: sig, direction: "in" });
    }
    for (const sig of assignedSignals) {
      pins.push({ name: sig, net: sig, direction: "out" });
    }

    if (pins.length > 0) {
      nodes.push({
        id: uid("always"),
        kind: "always",
        label,
        pins,
      });
    }
  }

  // Also handle single-statement always blocks (no begin/end)
  const alwaysSingleRe = /\balways\s*@\s*\(([^)]*)\)\s+(?!begin)(\w+)\s*<=?\s*([^;]+);/g;
  while ((al = alwaysSingleRe.exec(body)) !== null) {
    const sensitivity = al[1].trim();
    const target = al[2];
    const expr = al[3].trim();
    const isClocked = /posedge|negedge/.test(sensitivity);

    const readSignals = new Set<string>();
    const identRe = /\b([a-zA-Z_]\w*)\b/g;
    let ir;
    while ((ir = identRe.exec(expr)) !== null) {
      if (declaredWires.has(ir[1])) readSignals.add(ir[1]);
    }
    const sensSignals = sensitivity.replace(/posedge|negedge/g, "").split(/[,\s]+/).filter(Boolean);
    for (const s of sensSignals) if (declaredWires.has(s)) readSignals.add(s);

    const pins: NodePin[] = [];
    for (const sig of readSignals) pins.push({ name: sig, net: sig, direction: "in" });
    pins.push({ name: target, net: target, direction: "out" });

    nodes.push({
      id: uid("always"),
      kind: "always",
      label: isClocked ? "FF / REG" : "COMB",
      pins,
    });
  }

  const wires = Array.from(declaredWires.entries()).map(([name, width]) => ({ name, width }));

  return { moduleName, ports, nodes, wires };
}
