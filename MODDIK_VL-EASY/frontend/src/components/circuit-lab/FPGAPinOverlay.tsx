"use client";

import { useState } from "react";
import { Html } from "@react-three/drei";
import type { FPGAPinDef } from "@/types/circuitLab";

interface FPGAPinOverlayProps {
  pins: FPGAPinDef[];
  activePins: string[];
  onPinClick: (pin: FPGAPinDef) => void;
}

export default function FPGAPinOverlay({ pins, activePins, onPinClick }: FPGAPinOverlayProps) {
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);

  return (
    <group>
      {pins.map((pin) => {
        const isActive = activePins.includes(pin.id);
        const isHovered = hoveredPin === pin.id;
        const isPower = pin.electricalType === "power";
        const isGround = pin.electricalType === "ground";

        // Realistic colors: gold for signal, red-tinted for power, dark for ground
        const baseColor = isPower ? "#cc2222" : isGround ? "#444444" : "#c4a852";
        const activeColor = "#44cc66"; // connected = green-tinted gold
        const hoverColor = "#88ccff";

        const color = isActive ? activeColor : isHovered ? hoverColor : baseColor;
        const pinRadius = isHovered ? 0.35 : 0.25;
        const pinHeight = isHovered ? 1.2 : 0.9;

        return (
          <group key={pin.id} position={pin.worldPosition}>
            {/* Pin body — tall thin cylinder like a real header pin */}
            <mesh
              position={[0, pinHeight / 2, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onPinClick(pin);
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
              <cylinderGeometry args={[pinRadius, pinRadius, pinHeight, 6]} />
              <meshStandardMaterial
                color={color}
                roughness={0.15}
                metalness={0.92}
                emissive={isHovered || isActive ? color : "#000000"}
                emissiveIntensity={isHovered ? 0.25 : isActive ? 0.15 : 0}
              />
            </mesh>

            {/* Small plastic housing base around pin */}
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[0.6, 0.3, 0.6]} />
              <meshStandardMaterial
                color="#1a1a1a"
                roughness={0.7}
                metalness={0.05}
              />
            </mesh>

            {/* Label on hover */}
            {isHovered && (
              <Html center distanceFactor={18} position={[0, pinHeight + 0.8, 0]} style={{ pointerEvents: "none" }}>
                <div className="px-1.5 py-0.5 bg-gray-900/90 border border-gray-600 rounded text-[9px] text-gray-200 whitespace-nowrap font-mono shadow-lg">
                  {pin.id}
                  {isPower && ` (${pin.voltage ?? 3.3}V)`}
                  {isGround && " (GND)"}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
