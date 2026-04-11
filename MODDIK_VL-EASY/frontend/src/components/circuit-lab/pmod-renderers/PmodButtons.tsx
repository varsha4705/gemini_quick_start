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

const BUTTON_COUNT = 4;
const HOUSING_RADIUS = 0.5;
const HOUSING_HEIGHT = 0.4;
const CAP_RADIUS = 0.35;
const CAP_HEIGHT = 0.2;
const PRESS_DEPTH = 0.3;

const PRESSED_COLOR = new THREE.Color("#ff8800");

export default function PmodButtons({
  pcbWidth,
  pcbHeight,
  pcbDepth,
  interactiveState,
  onInteraction,
}: PmodRendererProps) {
  const yBase = pcbHeight / 2;
  const buttonStates = interactiveState?.buttonStates ?? [];

  const spacing = pcbWidth / (BUTTON_COUNT + 1);

  const handleClick = useCallback(
    (index: number) => {
      onInteraction?.({ type: "button", index });
    },
    [onInteraction]
  );

  return (
    <group position={[0, yBase, 0]}>
      {Array.from({ length: BUTTON_COUNT }, (_, i) => {
        const isPressed = buttonStates[i] ?? false;
        const xPos = -pcbWidth / 2 + spacing * (i + 1);
        const capY = HOUSING_HEIGHT + CAP_HEIGHT / 2 - (isPressed ? PRESS_DEPTH : 0);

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
            {/* Dark cylindrical housing */}
            <mesh position={[0, HOUSING_HEIGHT / 2, 0]}>
              <cylinderGeometry args={[HOUSING_RADIUS, HOUSING_RADIUS, HOUSING_HEIGHT, 20]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.08} />
            </mesh>

            {/* Lighter cap on top */}
            <mesh position={[0, capY, 0]}>
              <cylinderGeometry args={[CAP_RADIUS, CAP_RADIUS, CAP_HEIGHT, 20]} />
              <meshStandardMaterial
                color={isPressed ? "#666666" : "#444444"}
                emissive={isPressed ? PRESSED_COLOR : new THREE.Color("#000000")}
                emissiveIntensity={isPressed ? 1.5 : 0}
                roughness={0.35}
                metalness={0.1}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
