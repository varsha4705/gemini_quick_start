"use client";

import { useCallback } from "react";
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

const SWITCH_COUNT = 4;
const HOUSING_W = 0.6;
const HOUSING_H = 0.4;
const HOUSING_D = 1.2;
const KNOB_W = 0.4;
const KNOB_H = 0.25;
const KNOB_D = 0.5;
const SLIDE_OFFSET = 0.4;

const ON_COLOR = new THREE.Color("#00ff44");

export default function PmodSwitches({
  pcbWidth,
  pcbHeight,
  pcbDepth,
  interactiveState,
  onInteraction,
}: PmodRendererProps) {
  const yBase = pcbHeight / 2;
  const switchStates = interactiveState?.switchStates ?? [];

  const spacing = pcbWidth / (SWITCH_COUNT + 1);

  const handleClick = useCallback(
    (index: number) => {
      onInteraction?.({ type: "switch", index });
    },
    [onInteraction]
  );

  return (
    <group position={[0, yBase, 0]}>
      {Array.from({ length: SWITCH_COUNT }, (_, i) => {
        const isOn = switchStates[i] ?? false;
        const xPos = -pcbWidth / 2 + spacing * (i + 1);
        const knobZ = isOn ? -SLIDE_OFFSET : SLIDE_OFFSET;

        return (
          <group
            key={i}
            position={[xPos, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              handleClick(i);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "auto";
            }}
          >
            {/* Dark rectangular housing */}
            <mesh position={[0, HOUSING_H / 2, 0]}>
              <boxGeometry args={[HOUSING_W, HOUSING_H, HOUSING_D]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.08} />
            </mesh>

            {/* White slider knob */}
            <mesh position={[0, HOUSING_H + KNOB_H / 2, knobZ]}>
              <boxGeometry args={[KNOB_W, KNOB_H, KNOB_D]} />
              <meshStandardMaterial
                color={isOn ? "#e8e8e8" : "#cccccc"}
                emissive={isOn ? ON_COLOR : new THREE.Color("#000000")}
                emissiveIntensity={isOn ? 0.6 : 0}
                roughness={0.3}
                metalness={0.4}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
