"use client";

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

export default function PmodOLED({
  pcbWidth,
  pcbHeight,
  pcbDepth,
}: PmodRendererProps) {
  const yBase = pcbHeight / 2;

  const bezelW = pcbWidth * 0.85;
  const bezelH = 0.5;
  const bezelD = pcbDepth * 0.7;

  const screenW = bezelW * 0.75;
  const screenD = bezelD * 0.7;
  const screenRecess = 0.05;

  return (
    <group position={[0, yBase, 0]}>
      {/* Black plastic bezel frame */}
      <mesh position={[0, bezelH / 2, 0]}>
        <boxGeometry args={[bezelW, bezelH, bezelD]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.7} metalness={0.05} />
      </mesh>

      {/* Recessed screen area */}
      <mesh position={[0, bezelH - screenRecess, 0]}>
        <boxGeometry args={[screenW, 0.02, screenD]} />
        <meshStandardMaterial
          color="#111133"
          emissive="#111133"
          emissiveIntensity={0.5}
          roughness={0.1}
          metalness={0.0}
        />
      </mesh>
    </group>
  );
}
