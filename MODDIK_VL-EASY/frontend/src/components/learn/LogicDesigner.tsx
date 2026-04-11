"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, RotateCcw, Zap } from "lucide-react";
import NeonButton from "@/components/ui/NeonButton";

type GateType = "AND" | "OR" | "NOT" | "XOR" | "NAND" | "NOR" | "XNOR" | "MUX";

interface PlacedGate {
  id: string;
  type: GateType;
  x: number;
  y: number;
}

const gateLibrary: { type: GateType; symbol: string; color: string }[] = [
  { type: "AND", symbol: "&", color: "border-blue-400 bg-blue-50 text-blue-700" },
  { type: "OR", symbol: "≥1", color: "border-violet-400 bg-violet-50 text-violet-700" },
  { type: "NOT", symbol: "1", color: "border-rose-400 bg-rose-50 text-rose-700" },
  { type: "XOR", symbol: "=1", color: "border-emerald-400 bg-emerald-50 text-emerald-700" },
  { type: "NAND", symbol: "&̄", color: "border-orange-400 bg-orange-50 text-orange-700" },
  { type: "NOR", symbol: "≥̄1", color: "border-amber-400 bg-amber-50 text-amber-700" },
  { type: "XNOR", symbol: "=̄1", color: "border-pink-400 bg-pink-50 text-pink-700" },
  { type: "MUX", symbol: "MX", color: "border-sky-400 bg-sky-50 text-sky-700" },
];

export default function LogicDesigner() {
  const [placedGates, setPlacedGates] = useState<PlacedGate[]>([
    { id: "1", type: "AND", x: 200, y: 80 },
    { id: "2", type: "XOR", x: 200, y: 200 },
    { id: "3", type: "OR", x: 400, y: 140 },
  ]);
  const [selectedGate, setSelectedGate] = useState<GateType | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const addGate = (type: GateType) => {
    const newGate: PlacedGate = {
      id: Date.now().toString(),
      type,
      x: 150 + Math.random() * 200,
      y: 80 + Math.random() * 200,
    };
    setPlacedGates([...placedGates, newGate]);
  };

  const removeGate = (id: string) => {
    setPlacedGates(placedGates.filter(g => g.id !== id));
  };

  const getGateStyle = (type: GateType) => {
    return gateLibrary.find(g => g.type === type) || gateLibrary[0];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Logic Gate Canvas</h3>
          <p className="text-[11px] text-gray-500">Drag gates from the library to design your circuit</p>
        </div>
        <NeonButton variant="secondary" size="sm" onClick={() => setPlacedGates([])}>
          <span className="flex items-center gap-1.5">
            <RotateCcw className="w-3 h-3" />
            Clear
          </span>
        </NeonButton>
      </div>

      <div className="flex gap-4">
        {/* Gate Library */}
        <div className="w-24 flex-shrink-0 bg-white rounded-xl border border-gray-200 shadow-sm p-2 space-y-2">
          <p className="text-[9px] text-gray-500 uppercase tracking-widest text-center mb-1">Gates</p>
          {gateLibrary.map((gate) => (
            <motion.button
              key={gate.type}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => addGate(gate.type)}
              className={`w-full py-2 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-all ${gate.color} hover:shadow-sm`}
            >
              <div className="text-sm">{gate.symbol}</div>
              <div className="text-[8px] opacity-70">{gate.type}</div>
            </motion.button>
          ))}
        </div>

        {/* Canvas */}
        <div className="flex-1 h-[400px] rounded-xl bg-gray-50 border border-gray-200 shadow-sm relative overflow-hidden">
          {/* Grid pattern */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: "radial-gradient(circle, rgba(156,163,175,0.3) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          {/* Input pins */}
          <div className="absolute left-4 top-1/2 -translate-y-1/2 space-y-8">
            {["A", "B", "Cin"].map((label, i) => (
              <div key={label} className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 border border-blue-300 flex items-center justify-center">
                  <span className="text-[9px] font-bold text-primary">{label}</span>
                </div>
                <div className="w-8 h-[1px] bg-blue-300" />
              </div>
            ))}
          </div>

          {/* Output pins */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 space-y-8">
            {["Sum", "Cout"].map((label) => (
              <div key={label} className="flex items-center gap-2">
                <div className="w-8 h-[1px] bg-violet-300" />
                <div className="w-8 h-6 rounded-md bg-violet-50 border border-violet-300 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-accent">{label}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Placed Gates */}
          {placedGates.map((gate) => {
            const style = getGateStyle(gate.type);
            return (
              <motion.div
                key={gate.id}
                drag
                dragMomentum={false}
                onDragStart={() => setDragging(gate.id)}
                onDragEnd={() => setDragging(null)}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute cursor-grab active:cursor-grabbing"
                style={{ left: gate.x, top: gate.y }}
              >
                <div className={`relative w-16 h-12 rounded-lg border-2 flex flex-col items-center justify-center ${style.color} ${dragging === gate.id ? "shadow-md" : "shadow-sm"}`}>
                  <span className="text-sm font-bold">{style.symbol}</span>
                  <span className="text-[7px] opacity-70">{gate.type}</span>
                  {/* Input ports */}
                  <div className="absolute -left-1.5 top-2 w-2 h-2 rounded-full bg-gray-200 border border-gray-400" />
                  <div className="absolute -left-1.5 bottom-2 w-2 h-2 rounded-full bg-gray-200 border border-gray-400" />
                  {/* Output port */}
                  <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-gray-200 border border-gray-400" />
                  {/* Delete */}
                  <button
                    onClick={(e) => { e.stopPropagation(); removeGate(gate.id); }}
                    className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-red-500 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5 text-white" />
                  </button>
                </div>
              </motion.div>
            );
          })}

          {/* Empty state */}
          {placedGates.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Plus className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Click gates from the library to add them</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Simulate button */}
      <div className="flex justify-end">
        <NeonButton variant="primary">
          <span className="flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Simulate Circuit
          </span>
        </NeonButton>
      </div>
    </div>
  );
}
