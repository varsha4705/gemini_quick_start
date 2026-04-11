"use client";

import { Suspense, useCallback, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import Basys3Board from "@/components/workspace/Basys3Board";
import GridFloor from "./GridFloor";
import ProceduralComponent from "./ProceduralComponent";
import FPGAPinOverlay from "./FPGAPinOverlay";
import Wire3D from "./Wire3D";
import DamageManager from "./DamageManager";
import type {
  CircuitLabState,
  CircuitLabAction,
  ComponentDef,
  PinRef,
} from "@/types/circuitLab";
import { BASYS3_PMOD_PINS } from "@/lib/circuitLab/fpgaPinMap";

interface CircuitLabCanvasProps {
  state: CircuitLabState;
  dispatch: React.Dispatch<CircuitLabAction>;
  registry: ComponentDef[];
  mouseWorldPos: React.MutableRefObject<[number, number, number]>;
}

// Helper: check if a snap position overlaps any existing component
function isPositionOccupied(
  snapPos: [number, number, number],
  components: CircuitLabState["components"],
  registry: ComponentDef[],
): boolean {
  for (const comp of components) {
    const def = registry.find((r) => r.id === comp.defId);
    if (!def) continue;
    const hw = def.geometry.width / 2 + 0.5;
    const hd = def.geometry.depth / 2 + 0.5;
    if (
      Math.abs(snapPos[0] - comp.position[0]) < hw * 2 &&
      Math.abs(snapPos[2] - comp.position[2]) < hd * 2
    ) {
      return true;
    }
  }
  return false;
}

export default function CircuitLabCanvas({
  state,
  dispatch,
  registry,
  mouseWorldPos,
}: CircuitLabCanvasProps) {
  // Track connected FPGA pins
  const connectedFpgaPins = useMemo(() => {
    const pins = new Set<string>();
    for (const w of state.wires) {
      if (w.fromPin.instanceId === "basys3") pins.add(w.fromPin.pinId);
      if (w.toPin.instanceId === "basys3") pins.add(w.toPin.pinId);
    }
    return Array.from(pins);
  }, [state.wires]);

  // Handle pin click (start or finish wire)
  const handlePinClick = useCallback(
    (pinRef: PinRef, worldPos: [number, number, number]) => {
      if (state.wireInProgress) {
        // Don't connect a pin to itself
        if (
          state.wireInProgress.fromPin.instanceId === pinRef.instanceId &&
          state.wireInProgress.fromPin.pinId === pinRef.pinId
        )
          return;
        dispatch({ type: "FINISH_WIRE", toPin: pinRef, toPos: worldPos });
      } else {
        dispatch({ type: "START_WIRE", fromPin: pinRef, fromPos: worldPos });
      }
    },
    [state.wireInProgress, dispatch],
  );

  // Click on grid plane to place component or cancel wire
  const handleGridClick = useCallback(
    (e: THREE.Event & { point: THREE.Vector3 }) => {
      if (state.tool === "place" && state.ghostComponent) {
        const snapped: [number, number, number] = [
          Math.round(e.point.x / 2) * 2,
          0,
          Math.round(e.point.z / 2) * 2,
        ];
        // Check if position is occupied
        if (isPositionOccupied(snapped, state.components, registry)) {
          return; // Don't place on occupied cell
        }
        dispatch({ type: "PLACE_COMPONENT", defId: state.ghostComponent, position: snapped });
      } else if (state.tool === "select") {
        dispatch({ type: "SELECT", id: null });
      }
    },
    [state.tool, state.ghostComponent, state.components, registry, dispatch],
  );

  // Track mouse for ghost component
  const handleGridPointerMove = useCallback(
    (e: THREE.Event & { point: THREE.Vector3 }) => {
      mouseWorldPos.current = [
        Math.round(e.point.x / 2) * 2,
        0,
        Math.round(e.point.z / 2) * 2,
      ];
    },
    [mouseWorldPos],
  );

  // Ghost component (follows mouse)
  const ghostDef = state.ghostComponent
    ? registry.find((r) => r.id === state.ghostComponent)
    : null;

  return (
    <Canvas
      camera={{ position: [0, 50, 80], fov: 45 }}
      style={{ width: "100%", height: "100%" }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <Suspense fallback={null}>
        {/* Lighting — neutral white workbench style */}
        <ambientLight intensity={0.35} />
        <hemisphereLight color="#e8e8f0" groundColor="#2a2a2a" intensity={0.5} />
        <directionalLight position={[15, 25, 10]} intensity={1.0} color="#ffffff" />
        <directionalLight position={[-10, 15, -8]} intensity={0.4} color="#dde4f0" />
        <directionalLight position={[0, 8, -15]} intensity={0.2} color="#f0f0f0" />

        {/* Grid Floor */}
        <GridFloor />

        {/* Clickable ground plane for placement */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.02, 0]}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onClick={handleGridClick as any}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onPointerMove={handleGridPointerMove as any}
          visible={false}
        >
          <planeGeometry args={[300, 300]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>

        {/* Basys3 Board — interactive, wired to state */}
        <Basys3Board
          switches={state.boardState.switches}
          leds={state.boardState.leds}
          digits={state.boardState.digits}
          digitActive={state.boardState.digitActive}
          onToggleSwitch={(i) => dispatch({ type: "TOGGLE_BOARD_SWITCH", index: i })}
          onPushButton={(label) => dispatch({ type: "PUSH_BOARD_BUTTON", label })}
        />

        {/* FPGA Pin Overlay */}
        <FPGAPinOverlay
          pins={BASYS3_PMOD_PINS}
          activePins={connectedFpgaPins}
          onPinClick={(pin) =>
            handlePinClick(
              { instanceId: "basys3", pinId: pin.id },
              pin.worldPosition,
            )
          }
        />

        {/* Placed Components — with interactive state */}
        {state.components.map((comp) => {
          const def = registry.find((r) => r.id === comp.defId);
          if (!def) return null;
          const compState = state.componentStates[comp.instanceId];
          return (
            <ProceduralComponent
              key={comp.instanceId}
              def={def}
              instanceId={comp.instanceId}
              position={comp.position}
              rotation={comp.rotation}
              isSelected={state.selectedId === comp.instanceId}
              isGhost={false}
              onSelect={() => dispatch({ type: "SELECT", id: comp.instanceId })}
              onPinClick={(pinId, worldPos) =>
                handlePinClick(
                  { instanceId: comp.instanceId, pinId },
                  worldPos,
                )
              }
              interactiveState={compState}
              onInteraction={(action) => {
                if (action.type === "switch" && action.index != null) {
                  dispatch({ type: "TOGGLE_COMPONENT_SWITCH", instanceId: comp.instanceId, switchIndex: action.index });
                } else if (action.type === "button" && action.index != null) {
                  dispatch({ type: "PUSH_COMPONENT_BUTTON", instanceId: comp.instanceId, buttonIndex: action.index });
                } else if (action.type === "key" && action.index != null) {
                  dispatch({ type: "PRESS_KEYPAD_KEY", instanceId: comp.instanceId, keyIndex: action.index });
                }
              }}
            />
          );
        })}

        {/* Ghost Component (placement preview) */}
        {ghostDef && (
          <GhostComponent
            def={ghostDef}
            mouseRef={mouseWorldPos}
            components={state.components}
            registry={registry}
          />
        )}

        {/* Grid highlight for placement */}
        {state.tool === "place" && state.ghostComponent && (
          <GridHighlight
            mouseRef={mouseWorldPos}
            components={state.components}
            registry={registry}
          />
        )}

        {/* Wires */}
        {state.wires.map((wire) => (
          <Wire3D
            key={wire.id}
            path={wire.path}
            color={wire.color}
            status={wire.status}
            isSelected={state.selectedId === wire.id}
            onClick={() => dispatch({ type: "SELECT", id: wire.id })}
          />
        ))}

        {/* Damage Effects */}
        <DamageManager damages={state.damages} />

        {/* Environment & Shadows */}
        <ContactShadows position={[0, -0.01, 0]} opacity={0.3} scale={60} blur={2} />
        <Environment preset="studio" />
        <OrbitControls
          enableDamping
          dampingFactor={0.1}
          minDistance={10}
          maxDistance={250}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Suspense>
    </Canvas>
  );
}

// ── Grid Highlight ──────────────────────────────────────────────────

function GridHighlight({
  mouseRef,
  components,
  registry,
}: {
  mouseRef: React.MutableRefObject<[number, number, number]>;
  components: CircuitLabState["components"];
  registry: ComponentDef[];
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    if (!meshRef.current || !matRef.current) return;
    const [x, , z] = mouseRef.current;
    meshRef.current.position.set(x, 0.02, z);
    const occupied = isPositionOccupied([x, 0, z], components, registry);
    matRef.current.color.set(occupied ? "#ff3333" : "#33ff66");
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial
        ref={matRef}
        color="#33ff66"
        transparent
        opacity={0.25}
        depthWrite={false}
      />
    </mesh>
  );
}

// ── Ghost Component (follows mouse with pulse) ─────────────────────

const NOOP = () => {};

function GhostComponent({
  def,
  mouseRef,
  components,
  registry,
}: {
  def: ComponentDef;
  mouseRef: React.MutableRefObject<[number, number, number]>;
  components: CircuitLabState["components"];
  registry: ComponentDef[];
}) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(1);

  useFrame((_, delta) => {
    if (groupRef.current) {
      const [x, y, z] = mouseRef.current;
      groupRef.current.position.set(x, y + def.geometry.height / 2, z);

      // Pulse opacity effect (scale oscillation 1.0 - 1.06)
      const t = performance.now() * 0.003;
      const pulse = 1.0 + Math.sin(t) * 0.03;
      scaleRef.current = pulse;
      groupRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group ref={groupRef}>
      <ProceduralComponent
        def={def}
        instanceId="ghost"
        position={[0, 0, 0]}
        rotation={0}
        isSelected={false}
        isGhost={true}
        onSelect={NOOP}
        onPinClick={NOOP}
      />
    </group>
  );
}
