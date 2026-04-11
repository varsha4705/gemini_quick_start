"use client";

import { useMemo } from "react";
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

// Segment definitions relative to digit center.
// Each segment: [x, y, z, width, height, depth, rotationZ]
// Horizontal segments are wider on X, vertical on Z.
const SEGMENT_DEFS: [number, number, number, number, number, number][] = [
  // seg-a: top horizontal
  [0, 0.01, -0.7, 0.6, 0.06, 0.12],
  // seg-b: top-right vertical
  [0.3, 0.01, -0.35, 0.12, 0.06, 0.6],
  // seg-c: bottom-right vertical
  [0.3, 0.01, 0.35, 0.12, 0.06, 0.6],
  // seg-d: bottom horizontal
  [0, 0.01, 0.7, 0.6, 0.06, 0.12],
  // seg-e: bottom-left vertical
  [-0.3, 0.01, 0.35, 0.12, 0.06, 0.6],
  // seg-f: top-left vertical
  [-0.3, 0.01, -0.35, 0.12, 0.06, 0.6],
  // seg-g: middle horizontal
  [0, 0.01, 0, 0.6, 0.06, 0.12],
];

const SEG_ON_COLOR = new THREE.Color("#ff2200");
const SEG_OFF_COLOR = new THREE.Color("#1a0500");

export default function PmodSevenSeg({
  pcbWidth,
  pcbHeight,
  pcbDepth,
  interactiveState,
}: PmodRendererProps) {
  const yBase = pcbHeight / 2;
  const segmentStates = interactiveState?.segmentStates ?? [];
  const digitActive = interactiveState?.digitActive ?? [true, true];

  // Housing dimensions
  const housingW = pcbWidth * 0.8;
  const housingH = 0.6;
  const housingD = pcbDepth * 0.6;

  const digits = useMemo(() => {
    // Two digits side by side
    const digitSpacing = housingW * 0.28;
    return [
      { xOffset: -digitSpacing, digitIdx: 0 },
      { xOffset: digitSpacing, digitIdx: 1 },
    ];
  }, [housingW]);

  return (
    <group position={[0, yBase, 0]}>
      {/* Black housing box */}
      <mesh position={[0, housingH / 2, 0]}>
        <boxGeometry args={[housingW, housingH, housingD]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.8} metalness={0.05} />
      </mesh>

      {/* Digits */}
      {digits.map(({ xOffset, digitIdx }) => {
        const active = digitActive[digitIdx] ?? false;
        return (
          <group key={digitIdx} position={[xOffset, housingH, 0]}>
            {SEGMENT_DEFS.map((seg, segIdx) => {
              const [sx, sy, sz, sw, sh, sd] = seg;
              // segmentStates maps: 7 segments per digit
              const stateIdx = digitIdx * 7 + segIdx;
              const isOn = active && (segmentStates[stateIdx] ?? false);
              return (
                <mesh key={segIdx} position={[sx, sy, sz]}>
                  <boxGeometry args={[sw, sh, sd]} />
                  <meshStandardMaterial
                    color={isOn ? SEG_ON_COLOR : SEG_OFF_COLOR}
                    emissive={isOn ? SEG_ON_COLOR : SEG_OFF_COLOR}
                    emissiveIntensity={isOn ? 4.0 : 0.1}
                    roughness={0.3}
                    metalness={0}
                  />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
