"use client";

import React, { useMemo, useState, useRef, useCallback } from "react";
import { parseVerilog } from "@/lib/verilogParser";
import { computeLayout } from "@/lib/schematicLayout";
import type { PositionedNode, PositionedPort, PositionedWire } from "@/lib/schematicLayout";
import type { GateKind } from "@/lib/verilogParser";

const C = {
  bg: "#0d1117",
  grid: "#161b22",
  gridDot: "#21262d",
  wire: "#2ea043",
  wireBus: "#2ea043",
  wireHighlight: "#56d364",
  gateFill: "#0d1f2d",
  gateStroke: "#238636",
  gateText: "#7ee787",
  instanceFill: "#0d1525",
  instanceStroke: "#388bfd",
  instanceHeader: "#1a2742",
  alwaysFill: "#1a0d22",
  alwaysStroke: "#bc8cff",
  constFill: "#1a1a0d",
  constStroke: "#d29922",
  portIn: "#2ea043",
  portOut: "#f0883e",
  portBg: "#161b22",
  text: "#c9d1d9",
  textDim: "#484f58",
  textMuted: "#6e7681",
  pinDot: "#2ea043",
  pinDotOut: "#f0883e",
  bubble: "#0d1117",
  junction: "#2ea043",
  boundary: "#21262d",
};

const breakpoints = {
  mobile: "(max-width: 600px)",
  tablet: "(max-width: 900px)",
};

function GateSymbol({ gate, x, y, w, h }: { gate: GateKind; x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const bodyL = x + 14;
  const bodyR = x + w - 14;
  const bodyT = y + 8;
  const bodyB = y + h - 8;
  const bodyW = bodyR - bodyL;
  const bodyH = bodyB - bodyT;

  switch (gate) {
    case "AND":
    case "NAND": {
      const hasBubble = gate === "NAND";
      return (
        <g>
          <path
            d={`M ${bodyL} ${bodyT} L ${cx - 2} ${bodyT} A ${bodyW / 2} ${bodyH / 2} 0 0 1 ${cx - 2} ${bodyB} L ${bodyL} ${bodyB} Z`}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5}
          />
          {hasBubble && (
            <circle cx={bodyR - 2} cy={cy} r={4.5} fill={C.bubble} stroke={C.gateStroke} strokeWidth={1.5} />
          )}
          <text x={cx - 6} y={cy + 4} fill={C.gateText} fontSize={10} fontFamily="'JetBrains Mono', monospace" fontWeight="600">&amp;</text>
        </g>
      );
    }

    case "OR":
    case "NOR": {
      const hasBubble = gate === "NOR";
      return (
        <g>
          <path
            d={`M ${bodyL} ${bodyT} Q ${cx} ${bodyT - 2} ${bodyR} ${cy} Q ${cx} ${bodyB + 2} ${bodyL} ${bodyB} Q ${bodyL + 12} ${cy} ${bodyL} ${bodyT} Z`}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5}
          />
          {hasBubble && (
            <circle cx={bodyR + 2} cy={cy} r={4.5} fill={C.bubble} stroke={C.gateStroke} strokeWidth={1.5} />
          )}
          <text x={cx - 8} y={cy + 4} fill={C.gateText} fontSize={9} fontFamily="'JetBrains Mono', monospace" fontWeight="600">{"\u22651"}</text>
        </g>
      );
    }

    case "XOR":
    case "XNOR": {
      const hasBubble = gate === "XNOR";
      return (
        <g>
          <path
            d={`M ${bodyL} ${bodyT} Q ${cx} ${bodyT - 2} ${bodyR} ${cy} Q ${cx} ${bodyB + 2} ${bodyL} ${bodyB} Q ${bodyL + 12} ${cy} ${bodyL} ${bodyT} Z`}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5}
          />
          <path
            d={`M ${bodyL - 5} ${bodyT} Q ${bodyL + 7} ${cy} ${bodyL - 5} ${bodyB}`}
            fill="none" stroke={C.gateStroke} strokeWidth={1.5}
          />
          {hasBubble && (
            <circle cx={bodyR + 2} cy={cy} r={4.5} fill={C.bubble} stroke={C.gateStroke} strokeWidth={1.5} />
          )}
          <text x={cx - 6} y={cy + 4} fill={C.gateText} fontSize={9} fontFamily="'JetBrains Mono', monospace" fontWeight="600">=1</text>
        </g>
      );
    }

    case "NOT": {
      return (
        <g>
          <path
            d={`M ${bodyL} ${bodyT} L ${bodyR - 8} ${cy} L ${bodyL} ${bodyB} Z`}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5}
          />
          <circle cx={bodyR - 4} cy={cy} r={4.5} fill={C.bubble} stroke={C.gateStroke} strokeWidth={1.5} />
          <text x={cx - 10} y={cy + 4} fill={C.gateText} fontSize={9} fontFamily="'JetBrains Mono', monospace" fontWeight="600">1</text>
        </g>
      );
    }

    case "BUF": {
      return (
        <g>
          <path
            d={`M ${bodyL} ${bodyT} L ${bodyR} ${cy} L ${bodyL} ${bodyB} Z`}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5}
          />
        </g>
      );
    }

    case "MUX": {
      return (
        <g>
          <path
            d={`M ${bodyL} ${bodyT - 2} L ${bodyR} ${bodyT + 10} L ${bodyR} ${bodyB - 10} L ${bodyL} ${bodyB + 2} Z`}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5}
          />
          <text x={cx - 8} y={cy + 4} fill={C.gateText} fontSize={9} fontFamily="'JetBrains Mono', monospace" fontWeight="600">MUX</text>
          <text x={cx - 2} y={bodyB - 2} fill={C.textDim} fontSize={7} fontFamily="'JetBrains Mono', monospace" textAnchor="middle">S</text>
        </g>
      );
    }

    case "REDUCE_AND":
    case "REDUCE_OR":
    case "REDUCE_XOR": {
      const sym = gate === "REDUCE_AND" ? "&" : gate === "REDUCE_OR" ? "|" : "^";
      return (
        <g>
          <rect x={bodyL} y={bodyT} width={bodyW} height={bodyH} rx={5}
            fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5} />
          <text x={cx} y={cy + 4} fill={C.gateText} fontSize={12} fontFamily="'JetBrains Mono', monospace"
            fontWeight="700" textAnchor="middle">{sym}</text>
        </g>
      );
    }

    default: {
      return (
        <rect x={bodyL} y={bodyT} width={bodyW} height={bodyH} rx={4}
          fill={C.gateFill} stroke={C.gateStroke} strokeWidth={1.5} />
      );
    }
  }
}

function PortPin({ port }: { port: PositionedPort }) {
  const isInput = port.direction === "input" || port.direction === "inout";
  const color = isInput ? C.portIn : C.portOut;

  if (isInput) {
    return (
      <g>
        <path
          d={`M ${port.x - 8} ${port.y - 8} L ${port.x + 12} ${port.y - 8} L ${port.x + 20} ${port.y} L ${port.x + 12} ${port.y + 8} L ${port.x - 8} ${port.y + 8} Z`}
          fill={C.portBg} stroke={color} strokeWidth={1.5}
        />
        <text
          x={port.x + 5}
          y={port.y + 4}
          fill={color}
          fontSize={`calc(8px + .25vw)`}
          fontFamily="'JetBrains Mono', monospace"
          fontWeight="700"
          textAnchor="middle"
        >
          {port.name}
        </text>
        {port.width > 1 && (
          <text
            x={port.x + 5}
            y={port.y + 18}
            fill={C.textMuted}
            fontSize={`calc(7px + .25vw)`}
            fontFamily="'JetBrains Mono', monospace"
            textAnchor="middle"
          >
            [{port.width - 1}:0]
          </text>
        )}
      </g>
    );
  }

  return (
    <g>
      <path
        d={`M ${port.x - 20} ${port.y} L ${port.x - 12} ${port.y - 8} L ${port.x + 8} ${port.y - 8} L ${port.x + 8} ${port.y + 8} L ${port.x - 12} ${port.y + 8} Z`}
        fill={C.portBg} stroke={color} strokeWidth={1.5}
      />
      <text
        x={port.x - 5}
        y={port.y + 4}
        fill={color}
        fontSize={`calc(8px + .25vw)`}
        fontFamily="'JetBrains Mono', monospace"
        fontWeight="700"
        textAnchor="middle"
      >
        {port.name}
      </text>
      {port.width > 1 && (
        <text
          x={port.x - 5}
          y={port.y + 18}
          fill={C.textMuted}
          fontSize={`calc(7px + .25vw)`}
          fontFamily="'JetBrains Mono', monospace"
          textAnchor="middle"
        >
          [{port.width - 1}:0]
        </text>
      )}
    </g>
  );
}

function NodeBox({ pn }: { pn: PositionedNode }) {
  const { node, x, y, w, h } = pn;

  const inPins = node.pins.filter((p) => p.direction === "in");
  const outPins = node.pins.filter((p) => p.direction === "out");

  return (
    <g>
      {node.kind === "gate" && node.gate ? (
        <GateSymbol gate={node.gate} x={x} y={y} w={w} h={h} />
      ) : node.kind === "instance" ? (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={4}
            fill={C.instanceFill} stroke={C.instanceStroke} strokeWidth={1.5} />
          <rect x={x} y={y} width={w} height={20} rx={4}
            fill={C.instanceHeader} stroke={C.instanceStroke} strokeWidth={1.5} />
          <rect x={x} y={y + 16} width={w} height={4}
            fill={C.instanceHeader} stroke="none" />
          <text x={x + w / 2} y={y + 14} fill={C.instanceStroke} fontSize={`calc(8px + .25vw)`}
            fontFamily="'JetBrains Mono', monospace" textAnchor="middle" fontWeight="700">
            {node.moduleName}
          </text>
          <text x={x + w / 2} y={y + h - 6} fill={C.textMuted} fontSize={`calc(7px + .25vw)`}
            fontFamily="'JetBrains Mono', monospace" textAnchor="middle">
            {node.label}
          </text>
        </g>
      ) : node.kind === "always" ? (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={4}
            fill={C.alwaysFill} stroke={C.alwaysStroke} strokeWidth={1.5}
            strokeDasharray="6,3" />
          <text x={x + w / 2} y={y + 14} fill={C.alwaysStroke} fontSize={`calc(7px + .25vw)`}
            fontFamily="'JetBrains Mono', monospace" textAnchor="middle" fontWeight="600"
            opacity={0.7}>PROCESS</text>
          <text x={x + w / 2} y={y + h / 2 + 4} fill={C.alwaysStroke} fontSize={11}
            fontFamily="'JetBrains Mono', monospace" textAnchor="middle" fontWeight="700">
            {node.label}
          </text>
        </g>
      ) : node.kind === "constant" ? (
        <g>
          <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx={3}
            fill={C.constFill} stroke={C.constStroke} strokeWidth={1.2} />
          <text x={x + w / 2} y={y + h / 2 + 4} fill={C.constStroke} fontSize={10}
            fontFamily="'JetBrains Mono', monospace" textAnchor="middle" fontWeight="700">
            {node.label}
          </text>
        </g>
      ) : null}

      {inPins.map((pin, i) => {
        const spacing = h / (inPins.length + 1);
        const py = y + spacing * (i + 1);
        return (
          <g key={`in-${i}`}>
            <line x1={x - 8} y1={py} x2={x} y2={py}
              stroke={C.wire} strokeWidth={1} />
            <circle cx={x} cy={py} r={3} fill={C.pinDot} />
            {node.kind !== "gate" && (
              <text x={x + 8} y={py + 3} fill={C.textDim} fontSize={`calc(7px + .25vw)`}
                fontFamily="'JetBrains Mono', monospace">{pin.name}</text>
            )}
          </g>
        );
      })}

      {outPins.map((pin, i) => {
        const spacing = h / (outPins.length + 1);
        const py = y + spacing * (i + 1);
        return (
          <g key={`out-${i}`}>
            <line x1={x + w} y1={py} x2={x + w + 8} y2={py}
              stroke={C.wire} strokeWidth={1} />
            <circle cx={x + w} cy={py} r={3} fill={C.pinDotOut} />
            {node.kind !== "gate" && (
              <text x={x + w - 8} y={py + 3} fill={C.textDim} fontSize={`calc(7px + .25vw)`}
                fontFamily="'JetBrains Mono', monospace" textAnchor="end">{pin.name}</text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Wire({ wire }: { wire: PositionedWire }) {
  return (
    <g>
      {wire.segments.map((seg, i) => (
        <line
          key={i}
          x1={seg.x1} y1={seg.y1}
          x2={seg.x2} y2={seg.y2}
          stroke={C.wire}
          strokeWidth={wire.isBus ? 2.5 : 1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {wire.segments.length > 1 && wire.segments.slice(1).map((seg, i) => (
        <circle
          key={`j-${i}`}
          cx={seg.x1}
          cy={seg.y1}
          r={wire.isBus ? 2 : 1.5}
          fill={C.junction}
        />
      ))}
      {wire.isBus && wire.segments.length > 0 && (() => {
        const seg = wire.segments[0];
        const mx = (seg.x1 + seg.x2) / 2;
        const my = (seg.y1 + seg.y2) / 2;
        return (
          <g>
            <line x1={mx - 5} y1={my - 6} x2={mx + 5} y2={my + 6}
              stroke={C.wire} strokeWidth={1.5} />
            <text x={mx + 8} y={my - 3} fill={C.textMuted} fontSize={8}
              fontFamily="'JetBrains Mono', monospace">{wire.width}</text>
          </g>
        );
      })()}
    </g>
  );
}

function DotGrid({ width, height }: { width: number; height: number }) {
  const dots: React.ReactElement[] = [];
  const step = 20;
  for (let x = 0; x < width; x += step) {
    for (let y = 0; y < height; y += step) {
      dots.push(
        <circle key={`${x}-${y}`} cx={x} cy={y} r={0.5} fill={C.gridDot} />
      );
    }
  }
  return <g>{dots}</g>;
}

interface SchematicViewerProps {
  sources: { name: string; content: string }[];
}

export default function SchematicViewer({ sources }: SchematicViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const layout = useMemo(() => {
    for (const src of sources) {
      if (!src.name.endsWith(".v") && !src.name.endsWith(".sv")) continue;
      const netlist = parseVerilog(src.content);
      if (netlist.ports.length > 0 || netlist.nodes.length > 0) {
        return { netlist, layout: computeLayout(netlist) };
      }
    }
    return null;
  }, [sources]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom((z) => Math.max(0.15, Math.min(6, z * factor)));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) {
      setDragging(true);
      dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    }
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (dragging) {
      setPan({
        x: dragStart.current.panX + (e.clientX - dragStart.current.x),
        y: dragStart.current.panY + (e.clientY - dragStart.current.y),
      });
    }
  }, [dragging]);

  const handleMouseUp = useCallback(() => setDragging(false), []);

  const handleFit = useCallback(() => {
    if (!layout || !svgRef.current) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const container = svgRef.current.parentElement;
    if (!container) return;
    const { width: cw, height: ch } = container.getBoundingClientRect();
    const lw = layout.layout.canvasWidth;
    const lh = layout.layout.canvasHeight;
    const fitZoom = Math.min(cw / lw, ch / lh) * 0.9;
    setZoom(Math.max(0.15, Math.min(3, fitZoom)));
    setPan({
      x: (cw - lw * fitZoom) / 2,
      y: (ch - lh * fitZoom) / 2,
    });
  }, [layout]);

  if (!layout) {
    return (
      <div className="flex items-center justify-center h-full" style={{ background: C.bg }}>
        <div className="text-center">
          <svg className="mx-auto mb-3" width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="#484f58" strokeWidth={1.5}>
            <rect x={3} y={3} width={7} height={7} rx={1} />
            <rect x={14} y={3} width={7} height={7} rx={1} />
            <rect x={8} y={14} width={8} height={7} rx={1} />
            <line x1={6.5} y1={10} x2={6.5} y2={14} />
            <line x1={17.5} y1={10} x2={17.5} y2={14} />
            <line x1={6.5} y1={14} x2={12} y2={14} />
            <line x1={17.5} y1={14} x2={12} y2={14} />
          </svg>
          <p className="text-sm" style={{ color: C.textDim }}>No schematic data</p>
          <p className="text-[10px] mt-1" style={{ color: C.textMuted }}>Write a Verilog module to see the RTL schematic</p>
        </div>
      </div>
    );
  }

  const { netlist, layout: lyt } = layout;

  return (
    <div
      className="relative h-full overflow-hidden select-none"
      style={{ background: C.bg, cursor: dragging ? "grabbing" : "grab" }}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div
        className="absolute top-2 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded"
        style={{ background: "rgba(13,17,23,0.92)", border: "1px solid #21262d", backdropFilter: "blur(8px)" }}
      >
        <span className="text-[9px] font-mono font-semibold tracking-wider" style={{ color: C.textMuted }}>MODULE</span>
        <span className="text-[11px] font-mono font-bold" style={{ color: C.gateText }}>
          {netlist.moduleName}
        </span>
        <span className="text-[9px] font-mono ml-2" style={{ color: C.textMuted }}>
          {netlist.ports.filter((p) => p.direction === "input").length}in &middot; {netlist.ports.filter((p) => p.direction === "output").length}out &middot; {netlist.nodes.length} cells
        </span>
      </div>

      <div
        className="absolute bottom-3 right-3 z-10 flex items-center gap-1 px-2 py-1 rounded"
        style={{ background: "rgba(13,17,23,0.92)", border: "1px solid #21262d", backdropFilter: "blur(8px)" }}
      >
        <button
          onClick={() => setZoom((z) => Math.max(0.15, z * 0.8))}
          className="w-6 h-6 flex items-center justify-center transition-colors cursor-pointer rounded hover:bg-white/5"
          style={{ color: C.textDim }}
        >
          <span className="text-sm font-bold">{"\u2212"}</span>
        </button>
        <span className="text-[9px] font-mono w-10 text-center" style={{ color: C.textMuted }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(6, z * 1.2))}
          className="w-6 h-6 flex items-center justify-center transition-colors cursor-pointer rounded hover:bg-white/5"
          style={{ color: C.textDim }}
        >
          <span className="text-sm font-bold">+</span>
        </button>
        <div className="w-px h-4 mx-1" style={{ background: "#21262d" }} />
        <button
          onClick={handleFit}
          className="px-2 h-6 flex items-center text-[9px] font-mono transition-colors cursor-pointer rounded hover:bg-white/5"
          style={{ color: C.textMuted }}
        >
          FIT
        </button>
      </div>

      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        style={{ overflow: "visible", transition: "all 0.3s ease" }}
      >
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          <DotGrid width={lyt.canvasWidth} height={lyt.canvasHeight} />

          <rect
            x={30} y={20}
            width={lyt.canvasWidth - 60}
            height={lyt.canvasHeight - 40}
            rx={6}
            fill="none"
            stroke={C.boundary}
            strokeWidth={1.5}
            strokeDasharray="10,5"
          />

          {lyt.wires.map((w, i) => (
            <Wire key={i} wire={w} />
          ))}

          {lyt.nodes.map((pn) => (
            <g
              key={pn.node.id}
              onMouseEnter={(e) => {
                const label = pn.node.kind === "gate"
                  ? `${pn.node.gate} gate`
                  : pn.node.kind === "instance"
                  ? `${pn.node.moduleName} (${pn.node.label})`
                  : pn.node.kind === "always"
                  ? `Process: ${pn.node.label}`
                  : pn.node.label;
                setTooltip({ x: e.clientX, y: e.clientY, text: label });
              }}
              onMouseLeave={() => setTooltip(null)}
            >
              <NodeBox pn={pn} />
            </g>
          ))}

          {lyt.ports.map((p) => (
            <PortPin key={`${p.direction}-${p.name}`} port={p} />
          ))}
        </g>
      </svg>

      {tooltip && (
        <div
          className="fixed z-50 px-2.5 py-1.5 rounded text-[10px] font-mono pointer-events-none shadow-lg"
          style={{
            left: tooltip.x + 14,
            top: tooltip.y - 10,
            background: "rgba(13,17,23,0.95)",
            border: "1px solid #30363d",
            color: C.text,
          }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}

const styles = `
  @media ${breakpoints.mobile} {
    text {
      font-size: calc(6px + 0.25vw);
    }
    
    .w-6, .h-6 {
      width: 30px;
      height: 30px;
    }
 
    .px-2 {
      padding-left: 8px;
      padding-right: 8px;
    }
  }

  @media ${breakpoints.tablet} {
    text {
      font-size: calc(7px + 0.25vw);
    }
  }
`;

export { SchematicViewer, styles };