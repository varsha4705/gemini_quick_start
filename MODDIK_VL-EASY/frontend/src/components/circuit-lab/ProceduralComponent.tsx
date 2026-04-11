"use client";

import { useRef, useState, useMemo } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import type { ComponentDef, GeometryPart } from "@/types/circuitLab";
import PmodSevenSeg from "./pmod-renderers/PmodSevenSeg";
import PmodButtons from "./pmod-renderers/PmodButtons";
import PmodSwitches from "./pmod-renderers/PmodSwitches";
import PmodLEDs from "./pmod-renderers/PmodLEDs";
import PmodKeypad from "./pmod-renderers/PmodKeypad";
import PmodOLED from "./pmod-renderers/PmodOLED";

interface ProceduralComponentProps {
  def: ComponentDef;
  instanceId: string;
  position: [number, number, number];
  rotation: number;
  isSelected: boolean;
  isGhost: boolean;
  onSelect: () => void;
  onPinClick: (pinId: string, worldPos: [number, number, number]) => void;
  interactiveState?: {
    switchStates?: boolean[];
    buttonStates?: boolean[];
    ledStates?: boolean[];
    segmentStates?: boolean[];
    digitActive?: boolean[];
    keyStates?: boolean[];
  };
  onInteraction?: (action: { type: string; index?: number }) => void;
}

// IDs that have specialized Pmod renderers
const PMOD_RENDERER_IDS = new Set([
  "pmod-ssd", "pmod-btn", "pmod-swt", "pmod-8ld", "pmod-kypd", "pmod-oledrgb",
]);

// ── Enhanced LED Sphere Renderer ─────────────────────────────────────

function RealisticLED({ part }: { part: GeometryPart }) {
  const isOn = !!part.emissive && part.emissive !== "#000000";
  const color = part.color;
  const emissiveColor = part.emissive ?? "#000000";
  const radius = part.size[0];

  return (
    <group position={part.position}>
      {/* Housing ring — dark base */}
      <mesh position={[0, -radius * 0.3, 0]}>
        <cylinderGeometry args={[radius * 1.2, radius * 1.3, radius * 0.3, 16]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.1} />
      </mesh>

      {/* LED dome — translucent */}
      <mesh>
        <sphereGeometry args={[radius, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={isOn ? color : "#2a1510"}
          emissive={isOn ? emissiveColor : "#000000"}
          emissiveIntensity={isOn ? 3.0 : 0}
          transparent
          opacity={isOn ? 0.95 : 0.4}
          roughness={isOn ? 0.1 : 0.4}
          metalness={0.0}
        />
      </mesh>

      {/* Inner bright core when ON */}
      {isOn && (
        <mesh position={[0, radius * 0.3, 0]}>
          <sphereGeometry args={[radius * 0.4, 12, 12]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive={emissiveColor}
            emissiveIntensity={5.0}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}

      {/* Soft outer glow halo */}
      {isOn && (
        <mesh>
          <sphereGeometry args={[radius * 2.2, 12, 12]} />
          <meshStandardMaterial
            color={emissiveColor}
            emissive={emissiveColor}
            emissiveIntensity={0.8}
            transparent
            opacity={0.12}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Point light bleed */}
      {isOn && (
        <pointLight
          color={emissiveColor}
          intensity={0.5}
          distance={5}
          decay={2}
          position={[0, radius, 0]}
        />
      )}
    </group>
  );
}

// ── Realistic Part Renderer ──────────────────────────────────────────

function PartMesh({ part }: { part: GeometryPart }) {
  // Header row — render individual pin columns instead of a single box
  if (part.type === "header-row") {
    const pinCount = Math.max(1, Math.round(part.size[0] / 1.0));
    const spacing = part.size[0] / pinCount;
    const pinRadius = spacing * 0.2;
    const pinHeight = part.size[1];
    return (
      <group position={part.position}>
        {/* Housing block */}
        <mesh position={[0, pinHeight * 0.3, 0]}>
          <boxGeometry args={[part.size[0], pinHeight * 0.6, part.size[2]]} />
          <meshStandardMaterial
            color="#1a1a1a"
            roughness={0.7}
            metalness={0.05}
          />
        </mesh>
        {/* Individual metal pins sticking out */}
        {Array.from({ length: pinCount }).map((_, i) => (
          <mesh
            key={i}
            position={[
              -part.size[0] / 2 + spacing * (i + 0.5),
              -pinHeight * 0.2,
              0,
            ]}
          >
            <cylinderGeometry args={[pinRadius, pinRadius, pinHeight * 0.8, 6]} />
            <meshStandardMaterial
              color="#c4a852"
              roughness={0.15}
              metalness={0.95}
            />
          </mesh>
        ))}
      </group>
    );
  }

  // IC chip — dark epoxy body with a notch marking
  if (part.type === "ic-chip") {
    return (
      <group position={part.position}>
        <mesh>
          <boxGeometry args={part.size} />
          <meshStandardMaterial
            color="#111111"
            roughness={0.35}
            metalness={0.05}
          />
        </mesh>
        {/* Notch/dot marking on IC */}
        <mesh position={[-part.size[0] / 2 + 0.3, part.size[1] / 2 + 0.01, -part.size[2] / 2 + 0.3]}>
          <cylinderGeometry args={[0.15, 0.15, 0.02, 8]} />
          <meshStandardMaterial color="#888888" roughness={0.3} metalness={0.1} />
        </mesh>
        {/* Tiny gull-wing leads on sides */}
        {Array.from({ length: Math.max(2, Math.round(part.size[2] / 0.6)) }).map((_, i) => {
          const z = -part.size[2] / 2 + (i + 0.5) * (part.size[2] / Math.max(2, Math.round(part.size[2] / 0.6)));
          return (
            <group key={i}>
              <mesh position={[-part.size[0] / 2 - 0.12, -part.size[1] * 0.3, z]}>
                <boxGeometry args={[0.25, 0.05, 0.2]} />
                <meshStandardMaterial color="#c0c0c0" roughness={0.2} metalness={0.9} />
              </mesh>
              <mesh position={[part.size[0] / 2 + 0.12, -part.size[1] * 0.3, z]}>
                <boxGeometry args={[0.25, 0.05, 0.2]} />
                <meshStandardMaterial color="#c0c0c0" roughness={0.2} metalness={0.9} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  // Capacitor — rounded ceramic look
  if (part.type === "capacitor") {
    return (
      <group position={part.position}>
        <mesh>
          <boxGeometry args={part.size} />
          <meshStandardMaterial
            color={part.color}
            roughness={0.45}
            metalness={0.08}
          />
        </mesh>
        {/* Metal end caps */}
        <mesh position={[-part.size[0] / 2 + 0.05, 0, 0]}>
          <boxGeometry args={[0.12, part.size[1], part.size[2]]} />
          <meshStandardMaterial color="#c0c0c0" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[part.size[0] / 2 - 0.05, 0, 0]}>
          <boxGeometry args={[0.12, part.size[1], part.size[2]]} />
          <meshStandardMaterial color="#c0c0c0" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>
    );
  }

  // Cylinder (for LEDs, capacitors, etc.)
  if (part.type === "cylinder") {
    return (
      <mesh position={part.position}>
        <cylinderGeometry args={[part.size[0], part.size[0], part.size[1], 20]} />
        <meshStandardMaterial
          color={part.color}
          roughness={part.roughness ?? 0.3}
          metalness={part.metalness ?? 0.0}
          emissive={part.emissive ?? "#000000"}
          emissiveIntensity={part.emissive ? 0.5 : 0}
          transparent={!!part.emissive}
          opacity={part.emissive ? 0.85 : 1}
        />
      </mesh>
    );
  }

  // Sphere — enhanced with realistic LED rendering when emissive
  if (part.type === "sphere") {
    if (part.emissive) {
      return <RealisticLED part={part} />;
    }
    return (
      <mesh position={part.position}>
        <sphereGeometry args={[part.size[0], 16, 16]} />
        <meshStandardMaterial
          color={part.color}
          roughness={part.roughness ?? 0.3}
          metalness={part.metalness ?? 0.0}
        />
      </mesh>
    );
  }

  // Default box
  return (
    <mesh position={part.position}>
      <boxGeometry args={part.size} />
      <meshStandardMaterial
        color={part.color}
        roughness={part.roughness ?? 0.6}
        metalness={part.metalness ?? 0.08}
        emissive={part.emissive ?? "#000000"}
        emissiveIntensity={part.emissive ? 0.5 : 0}
      />
    </mesh>
  );
}

// ── Main Component ───────────────────────────────────────────────────

export default function ProceduralComponent({
  def,
  instanceId,
  position,
  rotation,
  isSelected,
  isGhost,
  onSelect,
  onPinClick,
  interactiveState,
  onInteraction,
}: ProceduralComponentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);
  const { width, height, depth } = def.geometry;
  const bodyMat = def.geometry.bodyMaterial;

  // Material properties based on body type
  const bodyProps = useMemo(() => {
    switch (bodyMat) {
      case "plastic": return { roughness: 0.5, metalness: 0.0 };
      case "ceramic": return { roughness: 0.45, metalness: 0.08 };
      case "metal": return { roughness: 0.25, metalness: 0.85 };
      default: return { roughness: 0.75, metalness: 0.08 }; // pcb
    }
  }, [bodyMat]);

  // Pin positions relative to component body
  const pinPositions = useMemo(() => {
    const positions: Record<string, [number, number, number]> = {};
    const hw = width / 2;
    const hd = depth / 2;

    for (const pin of def.pins) {
      let x = 0, y = 0, z = 0;
      switch (pin.side) {
        case "top":
          x = -hw + pin.offset * width;
          y = height;
          z = 0;
          break;
        case "bottom":
          x = -hw + pin.offset * width;
          y = -0.5;
          z = 0;
          break;
        case "left":
          x = -hw - 0.5;
          y = height / 2;
          z = -hd + pin.offset * depth;
          break;
        case "right":
          x = hw + 0.5;
          y = height / 2;
          z = -hd + pin.offset * depth;
          break;
      }
      positions[pin.id] = [x, y, z];
    }
    return positions;
  }, [def.pins, width, height, depth]);

  const getPinWorldPos = (pinId: string): [number, number, number] => {
    const local = pinPositions[pinId];
    if (!local) return position;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const rx = local[0] * cos - local[2] * sin;
    const rz = local[0] * sin + local[2] * cos;
    return [
      position[0] + rx,
      position[1] + local[1],
      position[2] + rz,
    ];
  };

  const opacity = isGhost ? 0.4 : 1;

  // For basic components (LEDs, resistors, etc.) the parts define the full
  // shape, so we skip the generic body box. For PCB-based modules (pmods)
  // the body box acts as the PCB substrate.
  const hasDetailedParts = def.category === "basic" && def.geometry.parts.length > 0;

  // Check if this def has a specialized Pmod renderer
  const hasPmodRenderer = PMOD_RENDERER_IDS.has(def.id);

  // Render specialized Pmod detail parts
  const renderPmodDetail = () => {
    const props = {
      pcbWidth: width,
      pcbHeight: height,
      pcbDepth: depth,
      interactiveState,
      onInteraction,
    };

    switch (def.id) {
      case "pmod-ssd": return <PmodSevenSeg {...props} />;
      case "pmod-btn": return <PmodButtons {...props} />;
      case "pmod-swt": return <PmodSwitches {...props} />;
      case "pmod-8ld": return <PmodLEDs {...props} />;
      case "pmod-kypd": return <PmodKeypad {...props} />;
      case "pmod-oledrgb": return <PmodOLED {...props} />;
      default: return null;
    }
  };

  return (
    <group
      ref={groupRef}
      position={[position[0], position[1] + height / 2, position[2]]}
      rotation={[0, rotation, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (!isGhost) onSelect();
      }}
      onPointerOver={() => {
        if (!isGhost) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Main body box — shown for PCB modules, hidden for basic components
          that have their own detailed geometry parts */}
      {!hasDetailedParts && (
        <mesh>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial
            color={def.geometry.bodyColor}
            roughness={bodyProps.roughness}
            metalness={bodyProps.metalness}
            transparent={isGhost}
            opacity={opacity}
          />
        </mesh>
      )}

      {/* Selection highlight — subtle wireframe */}
      {isSelected && (
        <mesh>
          <boxGeometry args={[width + 0.2, height + 0.2, depth + 0.2]} />
          <meshBasicMaterial
            color="#00aaff"
            wireframe
            transparent
            opacity={0.5}
          />
        </mesh>
      )}

      {/* Detail parts — specialized Pmod renderers replace generic parts */}
      {hasPmodRenderer ? (
        <>
          {/* Always render header-row parts for the connector */}
          {def.geometry.parts
            .filter((p) => p.type === "header-row")
            .map((part, i) => (
              <PartMesh key={`hdr-${i}`} part={part} />
            ))}
          {/* Specialized Pmod renderer for detail parts */}
          {renderPmodDetail()}
        </>
      ) : (
        def.geometry.parts.map((part, i) => (
          <PartMesh key={i} part={part} />
        ))
      )}

      {/* Pins — rendered as small metal cylinders, not glowing spheres */}
      {!isGhost &&
        def.pins.map((pin) => {
          const pos = pinPositions[pin.id];
          if (!pos) return null;
          const isHovered = hoveredPin === pin.id;

          // Different pin visuals by type
          const isPower = pin.electricalType === "power";
          const isGround = pin.electricalType === "ground";
          const pinColor = isPower ? "#cc2222" : isGround ? "#333333" : "#c4a852";
          const pinRadius = isHovered ? 0.28 : 0.18;
          const pinHeight = 0.6;

          return (
            <group key={pin.id} position={pos}>
              {/* Pin body — small vertical cylinder like a real header pin */}
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onPinClick(pin.id, getPinWorldPos(pin.id));
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHoveredPin(pin.id);
                  document.body.style.cursor = "crosshair";
                }}
                onPointerOut={() => {
                  setHoveredPin(null);
                  document.body.style.cursor = "auto";
                }}
              >
                <cylinderGeometry args={[pinRadius, pinRadius, pinHeight, 8]} />
                <meshStandardMaterial
                  color={isHovered ? "#66ddff" : pinColor}
                  roughness={0.15}
                  metalness={0.92}
                  emissive={isHovered ? "#335577" : "#000000"}
                  emissiveIntensity={isHovered ? 0.3 : 0}
                />
              </mesh>

              {/* Pin label tooltip on hover */}
              {isHovered && (
                <Html center distanceFactor={20} style={{ pointerEvents: "none" }}>
                  <div className="px-1.5 py-0.5 bg-gray-900/90 border border-gray-600 rounded text-[9px] text-gray-200 whitespace-nowrap font-mono shadow-lg">
                    {pin.label}
                    {pin.voltage ? ` ${pin.voltage}V` : ""}
                    {isPower && " VCC"}
                    {isGround && " GND"}
                  </div>
                </Html>
              )}
            </group>
          );
        })}

      {/* Component label — only when selected or hovered */}
      {!isGhost && isSelected && (
        <Html center distanceFactor={30} position={[0, height / 2 + 1.2, 0]} style={{ pointerEvents: "none" }}>
          <div className="px-2 py-0.5 bg-gray-900/80 border border-gray-600 rounded text-[10px] text-gray-200 whitespace-nowrap font-medium shadow-lg">
            {def.name}
          </div>
        </Html>
      )}
    </group>
  );
}
