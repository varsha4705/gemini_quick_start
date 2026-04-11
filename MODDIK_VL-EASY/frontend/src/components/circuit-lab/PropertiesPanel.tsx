"use client";

import { useMemo } from "react";
import {
  Info,
  Trash2,
  RotateCw,
  Cable,
  AlertCircle,
  AlertTriangle,
  Zap,
  CircuitBoard,
} from "lucide-react";
import type {
  CircuitLabState,
  CircuitLabAction,
  ComponentDef,
} from "@/types/circuitLab";

interface PropertiesPanelProps {
  state: CircuitLabState;
  registry: ComponentDef[];
  dispatch: React.Dispatch<CircuitLabAction>;
}

export default function PropertiesPanel({ state, registry, dispatch }: PropertiesPanelProps) {
  const selectedComp = useMemo(() => {
    if (!state.selectedId) return null;
    const comp = state.components.find((c) => c.instanceId === state.selectedId);
    if (!comp) return null;
    const def = registry.find((r) => r.id === comp.defId);
    return def ? { comp, def } : null;
  }, [state.selectedId, state.components, registry]);

  const selectedWire = useMemo(() => {
    if (!state.selectedId) return null;
    return state.wires.find((w) => w.id === state.selectedId) ?? null;
  }, [state.selectedId, state.wires]);

  // Pin connection status for selected component
  const pinConnections = useMemo(() => {
    if (!selectedComp) return {};
    const conns: Record<string, boolean> = {};
    for (const pin of selectedComp.def.pins) {
      conns[pin.id] = state.wires.some(
        (w) =>
          (w.fromPin.instanceId === selectedComp.comp.instanceId &&
            w.fromPin.pinId === pin.id) ||
          (w.toPin.instanceId === selectedComp.comp.instanceId &&
            w.toPin.pinId === pin.id),
      );
    }
    return conns;
  }, [selectedComp, state.wires]);

  // Power budget
  const powerUsage = useMemo(() => {
    let total = 0;
    for (const comp of state.components) {
      const def = registry.find((d) => d.id === comp.defId);
      if (def?.maxCurrent_mA) {
        const hasWire = state.wires.some(
          (w) =>
            w.fromPin.instanceId === comp.instanceId ||
            w.toPin.instanceId === comp.instanceId,
        );
        if (hasWire) total += def.maxCurrent_mA;
      }
    }
    return total;
  }, [state.components, state.wires, registry]);

  const powerPercent = Math.min((powerUsage / 500) * 100, 100);
  const powerColor =
    powerPercent > 90 ? "bg-red-500" : powerPercent > 60 ? "bg-yellow-500" : "bg-emerald-500";

  return (
    <div className="absolute top-16 right-3 w-64 z-20 max-h-[calc(100vh-100px)] overflow-y-auto">
      <div className="bg-gray-900/90 backdrop-blur-sm border border-gray-700 rounded-xl overflow-hidden">
        {/* Header */}
        <div className="p-3 border-b border-gray-700/50 flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-400" />
          <span className="text-white text-[12px] font-bold">Properties</span>
        </div>

        <div className="p-3 space-y-3">
          {/* Selected Component */}
          {selectedComp && (
            <>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <CircuitBoard className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-white text-[12px] font-bold">{selectedComp.def.name}</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() =>
                        dispatch({ type: "ROTATE_COMPONENT", instanceId: selectedComp.comp.instanceId })
                      }
                      className="p-1 rounded hover:bg-gray-700 text-gray-400 hover:text-white cursor-pointer"
                      title="Rotate (R)"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        dispatch({ type: "DELETE_COMPONENT", instanceId: selectedComp.comp.instanceId })
                      }
                      className="p-1 rounded hover:bg-red-900/50 text-gray-400 hover:text-red-400 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[9px] text-gray-500 mb-2">{selectedComp.def.description}</p>

                {/* Specs */}
                <div className="flex gap-2 mb-2">
                  {selectedComp.def.maxCurrent_mA && (
                    <span className="text-[8px] px-1.5 py-0.5 bg-gray-800 rounded text-yellow-400">
                      {selectedComp.def.maxCurrent_mA}mA
                    </span>
                  )}
                  {selectedComp.def.voltageRange && (
                    <span className="text-[8px] px-1.5 py-0.5 bg-gray-800 rounded text-blue-400">
                      {selectedComp.def.voltageRange.min}-{selectedComp.def.voltageRange.max}V
                    </span>
                  )}
                </div>
              </div>

              {/* Pin List */}
              <div>
                <div className="text-[9px] text-gray-500 uppercase tracking-wider mb-1.5">Pins</div>
                <div className="space-y-0.5">
                  {selectedComp.def.pins.map((pin) => (
                    <div
                      key={pin.id}
                      className="flex items-center justify-between px-2 py-1 bg-gray-800/50 rounded text-[10px]"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            pin.electricalType === "power"
                              ? "bg-red-400"
                              : pin.electricalType === "ground"
                                ? "bg-gray-400"
                                : "bg-yellow-400"
                          }`}
                        />
                        <span className="text-white font-mono">{pin.label}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-gray-500 text-[8px]">{pin.direction}</span>
                        {pinConnections[pin.id] ? (
                          <Cable className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <span className="text-[8px] text-gray-600">---</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Selected Wire */}
          {selectedWire && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Cable className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-white text-[12px] font-bold">Wire</span>
                </div>
                <button
                  onClick={() => dispatch({ type: "DELETE_WIRE", wireId: selectedWire.id })}
                  className="p-1 rounded hover:bg-red-900/50 text-gray-400 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1 text-[10px]">
                <div className="px-2 py-1 bg-gray-800/50 rounded">
                  <span className="text-gray-500">From: </span>
                  <span className="text-white font-mono">
                    {selectedWire.fromPin.instanceId === "basys3"
                      ? selectedWire.fromPin.pinId
                      : `${selectedWire.fromPin.instanceId}.${selectedWire.fromPin.pinId}`}
                  </span>
                </div>
                <div className="px-2 py-1 bg-gray-800/50 rounded">
                  <span className="text-gray-500">To: </span>
                  <span className="text-white font-mono">
                    {selectedWire.toPin.instanceId === "basys3"
                      ? selectedWire.toPin.pinId
                      : `${selectedWire.toPin.instanceId}.${selectedWire.toPin.pinId}`}
                  </span>
                </div>
                <div className="px-2 py-1 bg-gray-800/50 rounded flex items-center gap-1.5">
                  <span className="text-gray-500">Status: </span>
                  {selectedWire.status === "error" ? (
                    <span className="text-red-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Error
                    </span>
                  ) : selectedWire.status === "warning" ? (
                    <span className="text-yellow-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Warning
                    </span>
                  ) : (
                    <span className="text-emerald-400">Valid</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* No selection */}
          {!selectedComp && !selectedWire && (
            <div className="text-center py-4">
              <CircuitBoard className="w-6 h-6 text-gray-600 mx-auto mb-2" />
              <p className="text-[11px] text-gray-500">Select a component or wire</p>
              <p className="text-[9px] text-gray-600 mt-1">
                Search and place components from the left panel
              </p>
            </div>
          )}

          {/* Power Budget */}
          <div className="pt-2 border-t border-gray-700/50">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Zap className="w-3 h-3 text-yellow-400" />
              <span className="text-[9px] text-gray-500 uppercase tracking-wider">Power Budget</span>
            </div>
            <div className="flex items-center gap-2 mb-1">
              <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${powerColor} transition-all duration-300`}
                  style={{ width: `${Math.min(powerPercent, 100)}%` }}
                />
              </div>
              <span className="text-[10px] text-gray-400 font-mono w-16 text-right">
                {powerUsage}/{500}mA
              </span>
            </div>
            {powerUsage > 500 && (
              <div className="flex items-center gap-1 text-[9px] text-red-400">
                <AlertCircle className="w-3 h-3" />
                Exceeds USB power limit!
              </div>
            )}
          </div>

          {/* Errors summary */}
          {state.damages.length > 0 && (
            <div className="pt-2 border-t border-gray-700/50">
              <div className="text-[9px] text-gray-500 uppercase tracking-wider mb-1.5">
                Issues ({state.damages.length})
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {state.damages.map((d) => (
                  <div
                    key={d.wireId}
                    className={`px-2 py-1.5 rounded text-[9px] ${
                      d.severity === "critical"
                        ? "bg-red-900/30 border border-red-800/50 text-red-300"
                        : "bg-yellow-900/30 border border-yellow-800/50 text-yellow-300"
                    }`}
                  >
                    <div className="font-medium">{d.title}</div>
                    <div className="text-gray-400 mt-0.5">{d.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
