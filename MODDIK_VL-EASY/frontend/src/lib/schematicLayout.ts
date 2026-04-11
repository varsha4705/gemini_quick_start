/**
 * Schematic Layout Engine — Industry-Grade
 *
 * Sugiyama-style layered layout with:
 * 1. Dependency graph → topological column assignment
 * 2. Cumulative Y positioning based on actual node heights (no overlaps)
 * 3. Wire channel allocation between columns (Manhattan routing)
 * 4. Generous spacing matching Vivado/Quartus aesthetics
 */

import type { Netlist, SchematicNode, NodePin } from "./verilogParser";

// ── Layout configuration ────────────────────────────────────────────

const COL_WIDTH = 280;          // horizontal distance between columns
const WIRE_CHANNEL_W = 60;      // extra horizontal space for wire channels
const ROW_GAP = 40;             // vertical gap between nodes in same column
const PORT_COL_MARGIN = 140;    // margin for input/output port columns
const GATE_W = 100;             // gate symbol width
const GATE_H = 60;              // gate symbol height
const INSTANCE_PIN_H = 32;      // height per pin row for instances
const INSTANCE_MIN_H = 70;      // minimum instance height
const INSTANCE_MIN_W = 130;     // minimum instance width
const ALWAYS_MIN_H = 80;        // minimum always-block height
const ALWAYS_MIN_W = 130;       // minimum always-block width
const CONST_W = 70;             // constant node width
const CONST_H = 36;             // constant node height
const PADDING = 80;             // canvas padding
const PORT_SPACING = 70;        // vertical spacing between ports

// ── Positioned types ────────────────────────────────────────────────

export interface PositionedPort {
  name: string;
  direction: "input" | "output" | "inout";
  width: number;
  x: number;
  y: number;
}

export interface PositionedNode {
  node: SchematicNode;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WireSegment {
  x1: number; y1: number;
  x2: number; y2: number;
}

export interface PositionedWire {
  fromNet: string;
  segments: WireSegment[];
  isBus: boolean;
  width: number;
}

export interface SchematicLayout {
  ports: PositionedPort[];
  nodes: PositionedNode[];
  wires: PositionedWire[];
  canvasWidth: number;
  canvasHeight: number;
}

// ── Build adjacency from netlist ────────────────────────────────────

interface NetDriver {
  type: "port" | "node";
  id: string;
  pinName: string;
}

function buildNetMap(netlist: Netlist) {
  const drivers = new Map<string, NetDriver>();
  const consumers = new Map<string, NetDriver[]>();

  for (const p of netlist.ports) {
    if (p.direction === "input" || p.direction === "inout") {
      drivers.set(p.name, { type: "port", id: p.name, pinName: p.name });
    }
  }

  for (const p of netlist.ports) {
    if (p.direction === "output" || p.direction === "inout") {
      if (!consumers.has(p.name)) consumers.set(p.name, []);
      consumers.get(p.name)!.push({ type: "port", id: p.name, pinName: p.name });
    }
  }

  for (const node of netlist.nodes) {
    for (const pin of node.pins) {
      if (pin.direction === "out") {
        drivers.set(pin.net, { type: "node", id: node.id, pinName: pin.name });
      } else {
        if (!consumers.has(pin.net)) consumers.set(pin.net, []);
        consumers.get(pin.net)!.push({ type: "node", id: node.id, pinName: pin.name });
      }
    }
  }

  return { drivers, consumers };
}

// ── Topological sort → column assignment ────────────────────────────

function assignColumns(netlist: Netlist): Map<string, number> {
  const { drivers } = buildNetMap(netlist);
  const colMap = new Map<string, number>();

  for (const p of netlist.ports) {
    if (p.direction === "input" || p.direction === "inout") {
      colMap.set(`port:${p.name}`, 0);
    }
  }

  const nodeDepth = new Map<string, number>();

  // Iteratively resolve depths
  let iterations = 0;
  const maxIterations = netlist.nodes.length * 3 + 1;
  let changed = true;
  while (changed && iterations < maxIterations) {
    changed = false;
    for (const node of netlist.nodes) {
      if (nodeDepth.has(node.id)) continue;
      const inputPins = node.pins.filter((p) => p.direction === "in");
      let maxDepth = 0;
      let allResolved = true;

      for (const pin of inputPins) {
        const driver = drivers.get(pin.net);
        if (driver?.type === "port") {
          maxDepth = Math.max(maxDepth, 1);
        } else if (driver?.type === "node") {
          if (nodeDepth.has(driver.id)) {
            maxDepth = Math.max(maxDepth, nodeDepth.get(driver.id)! + 1);
          } else {
            allResolved = false;
          }
        }
      }

      if (allResolved || inputPins.length === 0) {
        nodeDepth.set(node.id, maxDepth || 1);
        changed = true;
      }
    }
    iterations++;
  }

  // Assign remaining unresolved nodes (cycles)
  const maxCol = Math.max(1, ...Array.from(nodeDepth.values()));
  for (const node of netlist.nodes) {
    if (!nodeDepth.has(node.id)) {
      nodeDepth.set(node.id, Math.ceil(maxCol / 2));
    }
  }

  for (const [id, depth] of nodeDepth) {
    colMap.set(`node:${id}`, depth);
  }

  const outputCol = maxCol + 1;
  for (const p of netlist.ports) {
    if (p.direction === "output") {
      colMap.set(`port:${p.name}`, outputCol);
    }
  }

  return colMap;
}

// ── Compute node dimensions ─────────────────────────────────────────

function computeNodeSize(node: SchematicNode): { w: number; h: number } {
  if (node.kind === "gate") {
    return { w: GATE_W, h: GATE_H };
  }
  if (node.kind === "constant") {
    return { w: CONST_W, h: CONST_H };
  }
  if (node.kind === "instance") {
    const pinCount = Math.max(
      node.pins.filter((p) => p.direction === "in").length,
      node.pins.filter((p) => p.direction === "out").length,
    );
    const h = Math.max(INSTANCE_MIN_H, pinCount * INSTANCE_PIN_H + 30);
    const labelLen = Math.max(node.label.length, node.moduleName?.length ?? 0);
    const w = Math.max(INSTANCE_MIN_W, labelLen * 8 + 50);
    return { w, h };
  }
  if (node.kind === "always") {
    const pinCount = node.pins.length;
    const h = Math.max(ALWAYS_MIN_H, pinCount * INSTANCE_PIN_H + 30);
    const w = Math.max(ALWAYS_MIN_W, node.label.length * 9 + 50);
    return { w, h };
  }
  return { w: GATE_W, h: GATE_H };
}

// ── Compute layout ──────────────────────────────────────────────────

export function computeLayout(netlist: Netlist): SchematicLayout {
  if (netlist.nodes.length === 0 && netlist.ports.length === 0) {
    return { ports: [], nodes: [], wires: [], canvasWidth: 400, canvasHeight: 200 };
  }

  const colMap = assignColumns(netlist);

  // Group nodes by column
  const columnNodes = new Map<number, SchematicNode[]>();
  for (const node of netlist.nodes) {
    const col = colMap.get(`node:${node.id}`) ?? 1;
    if (!columnNodes.has(col)) columnNodes.set(col, []);
    columnNodes.get(col)!.push(node);
  }

  const maxCol = Math.max(0, ...Array.from(colMap.values()));

  // ── Position ports ────────────────────────────────────────────────
  const positionedPorts: PositionedPort[] = [];
  const portPositions = new Map<string, { x: number; y: number }>();

  const inputPorts = netlist.ports.filter((p) => p.direction === "input" || p.direction === "inout");
  const outputPorts = netlist.ports.filter((p) => p.direction === "output");

  inputPorts.forEach((p, i) => {
    const x = PADDING;
    const y = PADDING + i * PORT_SPACING + PORT_SPACING / 2;
    positionedPorts.push({ ...p, x, y });
    portPositions.set(p.name, { x: x + 50, y });
  });

  const outputX = PADDING + PORT_COL_MARGIN + (maxCol) * (COL_WIDTH + WIRE_CHANNEL_W) + PORT_COL_MARGIN;
  outputPorts.forEach((p, i) => {
    const x = outputX;
    const y = PADDING + i * PORT_SPACING + PORT_SPACING / 2;
    positionedPorts.push({ ...p, x, y });
    portPositions.set(p.name, { x: x - 10, y });
  });

  // ── Position nodes with cumulative Y (no overlap) ─────────────────
  const positionedNodes: PositionedNode[] = [];
  const nodePositions = new Map<string, { x: number; y: number; w: number; h: number }>();

  // For each column, stack nodes vertically with gaps
  for (const [col, nodes] of columnNodes) {
    const x = PADDING + PORT_COL_MARGIN + (col - 1) * (COL_WIDTH + WIRE_CHANNEL_W);
    let curY = PADDING;

    for (const node of nodes) {
      const { w, h } = computeNodeSize(node);
      positionedNodes.push({ node, x, y: curY, w, h });
      nodePositions.set(node.id, { x, y: curY, w, h });
      curY += h + ROW_GAP;
    }
  }

  // ── Center ports vertically to match connected nodes ──────────────
  // Recalculate port Y positions to center them relative to connected nodes
  const inputTotalH = inputPorts.length * PORT_SPACING;
  const outputTotalH = outputPorts.length * PORT_SPACING;
  let maxNodeY = 0;
  for (const n of positionedNodes) {
    maxNodeY = Math.max(maxNodeY, n.y + n.h);
  }
  const nodesCenterY = (PADDING + maxNodeY) / 2;

  // Re-center input ports
  const inputStartY = Math.max(PADDING, nodesCenterY - inputTotalH / 2);
  inputPorts.forEach((p, i) => {
    const y = inputStartY + i * PORT_SPACING + PORT_SPACING / 2;
    const pp = positionedPorts.find((pp) => pp.name === p.name && (pp.direction === "input" || pp.direction === "inout"));
    if (pp) {
      pp.y = y;
      portPositions.set(p.name, { x: pp.x + 50, y });
    }
  });

  // Re-center output ports
  const outputStartY = Math.max(PADDING, nodesCenterY - outputTotalH / 2);
  outputPorts.forEach((p, i) => {
    const y = outputStartY + i * PORT_SPACING + PORT_SPACING / 2;
    const pp = positionedPorts.find((pp) => pp.name === p.name && pp.direction === "output");
    if (pp) {
      pp.y = y;
      portPositions.set(p.name, { x: pp.x - 10, y });
    }
  });

  // ── Route wires ───────────────────────────────────────────────────
  const positionedWires: PositionedWire[] = [];
  const { drivers } = buildNetMap(netlist);
  const wireWidths = new Map(netlist.wires.map((w) => [w.name, w.width]));

  // Track wire channels per column gap for offset routing
  const channelCounters = new Map<number, number>();

  function getChannel(fromCol: number, toCol: number): number {
    // Use the gap between fromCol and toCol
    const gapCol = Math.min(fromCol, toCol);
    const count = channelCounters.get(gapCol) ?? 0;
    channelCounters.set(gapCol, count + 1);
    return count;
  }

  function getPinPos(nodeId: string, pin: NodePin, isInput: boolean): { x: number; y: number } | null {
    const pos = nodePositions.get(nodeId);
    if (!pos) return null;

    const node = netlist.nodes.find((n) => n.id === nodeId);
    if (!node) return null;

    const sameDirPins = node.pins.filter((p) => p.direction === (isInput ? "in" : "out"));
    const idx = sameDirPins.indexOf(pin);
    const count = sameDirPins.length;
    const spacing = pos.h / (count + 1);

    return {
      x: isInput ? pos.x : pos.x + pos.w,
      y: pos.y + spacing * (idx + 1),
    };
  }

  const processedNets = new Set<string>();

  for (const node of netlist.nodes) {
    for (const pin of node.pins) {
      if (pin.direction === "in" && !processedNets.has(pin.net)) {
        processedNets.add(pin.net);
        const driver = drivers.get(pin.net);
        if (!driver) continue;

        let fromPos: { x: number; y: number } | null = null;
        let fromCol = 0;

        if (driver.type === "port") {
          fromPos = portPositions.get(driver.id) ?? null;
          fromCol = 0;
        } else {
          const driverNode = netlist.nodes.find((n) => n.id === driver.id);
          const driverPin = driverNode?.pins.find((p) => p.direction === "out" && p.net === pin.net);
          if (driverNode && driverPin) {
            fromPos = getPinPos(driver.id, driverPin, false);
            fromCol = colMap.get(`node:${driver.id}`) ?? 1;
          }
        }

        if (!fromPos) continue;

        // Find all consumers of this net
        const consumerPins: { pos: { x: number; y: number }; col: number }[] = [];

        for (const cNode of netlist.nodes) {
          for (const cPin of cNode.pins) {
            if (cPin.direction === "in" && cPin.net === pin.net) {
              const pos = getPinPos(cNode.id, cPin, true);
              const col = colMap.get(`node:${cNode.id}`) ?? 1;
              if (pos) consumerPins.push({ pos, col });
            }
          }
        }

        for (const p of outputPorts) {
          if (p.name === pin.net) {
            const pos = portPositions.get(p.name);
            if (pos) consumerPins.push({ pos, col: colMap.get(`port:${p.name}`) ?? maxCol + 1 });
          }
        }

        const netWidth = wireWidths.get(pin.net) ?? 1;

        for (const consumer of consumerPins) {
          const toPos = consumer.pos;
          const segments: WireSegment[] = [];

          if (Math.abs(fromPos.y - toPos.y) < 2 && fromPos.x < toPos.x) {
            // Straight horizontal
            segments.push({ x1: fromPos.x, y1: fromPos.y, x2: toPos.x, y2: toPos.y });
          } else {
            // Manhattan routing with channel offset
            const channelIdx = getChannel(fromCol, consumer.col);
            const channelOffset = channelIdx * 12;

            // Route: horizontal out → vertical → horizontal in
            const midX = fromPos.x + (toPos.x - fromPos.x) * 0.5 + channelOffset;

            segments.push({ x1: fromPos.x, y1: fromPos.y, x2: midX, y2: fromPos.y });
            segments.push({ x1: midX, y1: fromPos.y, x2: midX, y2: toPos.y });
            segments.push({ x1: midX, y1: toPos.y, x2: toPos.x, y2: toPos.y });
          }

          positionedWires.push({
            fromNet: pin.net,
            segments,
            isBus: netWidth > 1,
            width: netWidth,
          });
        }
      }
    }
  }

  // Route output ports driven directly by input ports (passthrough)
  for (const outPort of outputPorts) {
    const driver = drivers.get(outPort.name);
    if (driver?.type === "port") {
      const fromPos = portPositions.get(driver.id);
      const toPos = portPositions.get(outPort.name);
      if (fromPos && toPos) {
        const midX = (fromPos.x + toPos.x) / 2;
        positionedWires.push({
          fromNet: outPort.name,
          segments: [
            { x1: fromPos.x, y1: fromPos.y, x2: midX, y2: fromPos.y },
            { x1: midX, y1: fromPos.y, x2: midX, y2: toPos.y },
            { x1: midX, y1: toPos.y, x2: toPos.x, y2: toPos.y },
          ],
          isBus: (wireWidths.get(outPort.name) ?? 1) > 1,
          width: wireWidths.get(outPort.name) ?? 1,
        });
      }
    }
  }

  // ── Canvas size ───────────────────────────────────────────────────
  let maxX = 0, maxY = 0;
  for (const p of positionedPorts) {
    maxX = Math.max(maxX, p.x + 80);
    maxY = Math.max(maxY, p.y + 40);
  }
  for (const n of positionedNodes) {
    maxX = Math.max(maxX, n.x + n.w + 60);
    maxY = Math.max(maxY, n.y + n.h + 60);
  }

  return {
    ports: positionedPorts,
    nodes: positionedNodes,
    wires: positionedWires,
    canvasWidth: maxX + PADDING,
    canvasHeight: maxY + PADDING,
  };
}
