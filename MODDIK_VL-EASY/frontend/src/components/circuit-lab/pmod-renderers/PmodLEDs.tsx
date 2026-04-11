"use client";

import * as THREE from "three";

interface PmodRendererProps {
  pcbWidth: number;
  pcbHeight: number;
  pcbDepth: number;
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

const LED_COUNT = 8;
const LEDS_PER_ROW = 4;
const HOUSING_RADIUS = 0.35;
const HOUSING_HEIGHT = 0.15;
const DOME_RADIUS = 0.3;
const CORE_RADIUS = 0.15;
const GLOW_RADIUS = 0.7;

const LED_ON_COLOR = new THREE.Color("#00ff44");
const LED_DIM_COLOR = new THREE.Color("#0a2210");

export default function PmodLEDs({
  pcbWidth,
  pcbHeight,
  pcbDepth,
  interactiveState,
}: PmodRendererProps) {
  const yBase = pcbHeight / 2;
  const ledStates = interactiveState?.ledStates ?? [];

  const colSpacing = pcbWidth / (LEDS_PER_ROW + 1);
  const rowSpacing = pcbDepth * 0.25;

  return (
    <group position={[0, yBase, 0]}>
      {Array.from({ length: LED_COUNT }, (_, i) => {
        const row = Math.floor(i / LEDS_PER_ROW);
        const col = i % LEDS_PER_ROW;
        const isOn = ledStates[i] ?? false;

        const xPos = -pcbWidth / 2 + colSpacing * (col + 1);
        const zPos = row === 0 ? -rowSpacing : rowSpacing;

        return (
          <group key={i} position={[xPos, 0, zPos]}>
            {/* Housing ring - dark cylinder below */}
            <mesh position={[0, HOUSING_HEIGHT / 2, 0]}>
              <cylinderGeometry
                args={[HOUSING_RADIUS, HOUSING_RADIUS + 0.05, HOUSING_HEIGHT, 20]}
              />
              <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.1} />
            </mesh>

            {/* Dome - half-sphere */}
            <mesh position={[0, HOUSING_HEIGHT, 0]}>
              <sphereGeometry
                args={[DOME_RADIUS, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]}
              />
              <meshStandardMaterial
                color={isOn ? "#22ff66" : LED_DIM_COLOR}
                emissive={isOn ? LED_ON_COLOR : new THREE.Color("#000000")}
                emissiveIntensity={isOn ? 3.0 : 0}
                transparent
                opacity={isOn ? 0.95 : 0.4}
                roughness={isOn ? 0.1 : 0.4}
                metalness={0}
              />
            </mesh>

            {/* Inner bright core when ON */}
            {isOn && (
              <mesh position={[0, HOUSING_HEIGHT + 0.1, 0]}>
                <sphereGeometry args={[CORE_RADIUS, 12, 12]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive="#44ff88"
                  emissiveIntensity={5.0}
                  transparent
                  opacity={0.9}
                />
              </mesh>
            )}

            {/* Outer glow halo */}
            {isOn && (
              <mesh position={[0, HOUSING_HEIGHT, 0]}>
                <sphereGeometry args={[GLOW_RADIUS, 12, 12]} />
                <meshStandardMaterial
                  color="#00ff44"
                  emissive="#00ff44"
                  emissiveIntensity={0.8}
                  transparent
                  opacity={0.12}
                  depthWrite={false}
                />
              </mesh>
            )}

            {/* Point light for bleed effect */}
            {isOn && (
              <pointLight
                color="#00ff44"
                intensity={0.6}
                distance={4}
                decay={2}
                position={[0, HOUSING_HEIGHT + 0.5, 0]}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
