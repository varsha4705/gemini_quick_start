"use client";

import { useReducer, useRef, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { circuitLabReducer, initialCircuitLabState } from "@/lib/circuitLab/circuitLabReducer";
import { COMPONENT_REGISTRY } from "@/lib/circuitLab/componentRegistry";
import { validateCircuit } from "@/lib/circuitLab/connectionValidator";
import SearchPanel from "@/components/circuit-lab/SearchPanel";
import Toolbar from "@/components/circuit-lab/Toolbar";
import PropertiesPanel from "@/components/circuit-lab/PropertiesPanel";
import DamageToast from "@/components/circuit-lab/DamageToast";

const CircuitLabCanvas = dynamic(
  () => import("@/components/circuit-lab/CircuitLabCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center bg-[#0a0a1a] text-gray-500">
        Loading Circuit Lab…
      </div>
    ),
  },
);

export default function CircuitLabPage() {
  const [state, dispatch] = useReducer(circuitLabReducer, initialCircuitLabState);
  const mouseWorldPos = useRef<[number, number, number]>([0, 0, 0]);

  // Run validation whenever wires or components change
  // Use JSON key to avoid infinite loop (SET_DAMAGES updates wire statuses)
  const validationKey = JSON.stringify(
    state.components.map((c) => c.instanceId + c.defId).concat(
      state.wires.map((w) => w.id + w.fromPin.instanceId + w.fromPin.pinId + w.toPin.instanceId + w.toPin.pinId),
    ),
  );
  useEffect(() => {
    const damages = validateCircuit(state.components, state.wires, COMPONENT_REGISTRY);
    dispatch({ type: "SET_DAMAGES", damages });
    dispatch({ type: "DERIVE_SIGNALS" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validationKey]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (state.wireInProgress) {
          dispatch({ type: "CANCEL_WIRE" });
        } else if (state.ghostComponent) {
          dispatch({ type: "SET_GHOST", defId: null });
        } else {
          dispatch({ type: "SELECT", id: null });
        }
      }
      if (e.key === "r" || e.key === "R") {
        if (state.selectedId && state.components.find((c) => c.instanceId === state.selectedId)) {
          dispatch({ type: "ROTATE_COMPONENT", instanceId: state.selectedId });
        }
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (state.selectedId) {
          const isComp = state.components.find((c) => c.instanceId === state.selectedId);
          if (isComp) {
            dispatch({ type: "DELETE_COMPONENT", instanceId: state.selectedId });
          } else {
            dispatch({ type: "DELETE_WIRE", wireId: state.selectedId });
          }
        }
      }
      if (e.key === "w" || e.key === "W") {
        if (!e.ctrlKey && !e.metaKey) dispatch({ type: "SET_TOOL", tool: "wire" });
      }
      if (e.key === "v" || e.key === "V") {
        if (!e.ctrlKey && !e.metaKey) dispatch({ type: "SET_TOOL", tool: "select" });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [state.selectedId, state.wireInProgress, state.ghostComponent, state.components]);

  const handleSelectComponent = useCallback(
    (defId: string) => {
      dispatch({ type: "SET_GHOST", defId });
    },
    [],
  );

  return (
    <div className="relative h-full w-full bg-[#0a0a1a]">
      {/* 3D Canvas */}
      <CircuitLabCanvas
        state={state}
        dispatch={dispatch}
        registry={COMPONENT_REGISTRY}
        mouseWorldPos={mouseWorldPos}
      />

      {/* Toolbar — top center */}
      <Toolbar
        tool={state.tool}
        onSetTool={(tool) => dispatch({ type: "SET_TOOL", tool })}
        componentCount={state.components.length}
        wireCount={state.wires.length}
        errorCount={state.damages.filter((d) => d.severity === "critical").length}
        warningCount={state.damages.filter((d) => d.severity === "warning").length}
      />

      {/* Search Panel — left */}
      <SearchPanel
        registry={COMPONENT_REGISTRY}
        onSelect={handleSelectComponent}
        activeGhost={state.ghostComponent}
      />

      {/* Properties Panel — right */}
      <PropertiesPanel
        state={state}
        registry={COMPONENT_REGISTRY}
        dispatch={dispatch}
      />

      {/* Damage Toasts */}
      <DamageToast damages={state.damages} />

      {/* Wire-in-progress hint */}
      {state.wireInProgress && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-blue-900/80 text-blue-200 text-xs rounded-lg backdrop-blur-sm">
          Click a pin to complete the wire • Press Escape to cancel
        </div>
      )}

      {/* Ghost placement hint */}
      {state.ghostComponent && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-violet-900/80 text-violet-200 text-xs rounded-lg backdrop-blur-sm">
          Click on the grid to place • Press Escape to cancel
        </div>
      )}
    </div>
  );
}
