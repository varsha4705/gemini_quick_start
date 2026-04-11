"use client";

import { useCallback } from "react";
import { Html } from "@react-three/drei";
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

const ROWS = 4;
const COLS = 4;
const KEY_LABELS: string[][] = [
  ["1", "2", "3", "A"],
  ["4", "5", "6", "B"],
  ["7", "8", "9", "C"],
  ["0", "F", "E", "D"],
];

const KEY_SIZE = 0.7;
const KEY_HEIGHT = 0.3;
const KEY_GAP = 0.15;
const PRESS_DEPTH = 0.15;

const PRESSED_EMISSIVE = new THREE.Color("#ffaa00");

export default function PmodKeypad({
  pcbWidth,
  pcbHeight,
  pcbDepth,
  interactiveState,
  onInteraction,
}: PmodRendererProps) {
  const yBase = pcbHeight / 2;
  const keyStates = interactiveState?.keyStates ?? [];

  const gridW = COLS * KEY_SIZE + (COLS - 1) * KEY_GAP;
  const gridD = ROWS * KEY_SIZE + (ROWS - 1) * KEY_GAP;
  const startX = -gridW / 2 + KEY_SIZE / 2;
  const startZ = -gridD / 2 + KEY_SIZE / 2;

  const handleClick = useCallback(
    (row: number, col: number) => {
      onInteraction?.({ type: "key", index: row * 4 + col });
    },
    [onInteraction]
  );

  return (
    <group position={[0, yBase, 0]}>
      {/* Base plate under keys */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[gridW + 0.4, 0.1, gridD + 0.4]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.6} metalness={0.05} />
      </mesh>

      {/* Key grid */}
      {Array.from({ length: ROWS }, (_, row) =>
        Array.from({ length: COLS }, (_, col) => {
          const keyIdx = row * 4 + col;
          const isPressed = keyStates[keyIdx] ?? false;
          const xPos = startX + col * (KEY_SIZE + KEY_GAP);
          const zPos = startZ + row * (KEY_SIZE + KEY_GAP);
          const capY = 0.1 + KEY_HEIGHT / 2 - (isPressed ? PRESS_DEPTH : 0);
          const label = KEY_LABELS[row][col];

          return (
            <group
              key={keyIdx}
              position={[xPos, 0, zPos]}
              onClick={(e) => {
                e.stopPropagation();
                handleClick(row, col);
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
              {/* Dark key base */}
              <mesh position={[0, 0.1 + 0.05, 0]}>
                <boxGeometry args={[KEY_SIZE, 0.1, KEY_SIZE]} />
                <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.05} />
              </mesh>

              {/* Lighter key cap */}
              <mesh position={[0, capY, 0]}>
                <boxGeometry args={[KEY_SIZE * 0.85, KEY_HEIGHT, KEY_SIZE * 0.85]} />
                <meshStandardMaterial
                  color={isPressed ? "#555555" : "#3a3a3a"}
                  emissive={isPressed ? PRESSED_EMISSIVE : new THREE.Color("#000000")}
                  emissiveIntensity={isPressed ? 0.6 : 0}
                  roughness={0.4}
                  metalness={0.08}
                />
              </mesh>

              {/* Label via Html */}
              <Html
                position={[0, 0.1 + KEY_HEIGHT + 0.01, 0]}
                center
                distanceFactor={8}
                style={{ pointerEvents: "none" }}
              >
                <span
                  style={{
                    color: "#cccccc",
                    fontSize: "12px",
                    fontFamily: "monospace",
                    fontWeight: "bold",
                    userSelect: "none",
                  }}
                >
                  {label}
                </span>
              </Html>
            </group>
          );
        })
      )}
    </group>
  );
}
