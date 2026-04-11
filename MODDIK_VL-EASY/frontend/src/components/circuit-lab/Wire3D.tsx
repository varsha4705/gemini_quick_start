"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { WireStatus } from "@/types/circuitLab";

interface Wire3DProps {
  path: [number, number, number][];
  color: string;
  status: WireStatus;
  isSelected: boolean;
  onClick: () => void;
}

export default function Wire3D({ path, color, status, isSelected, onClick }: Wire3DProps) {
  const { geometry, displayColor } = useMemo(() => {
    const points = path.map((p) => new THREE.Vector3(...p));
    const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.15);
    // Thicker wire — 0.15 radius looks like real jumper wire insulation
    const geometry = new THREE.TubeGeometry(curve, 48, 0.15, 10, false);

    const displayColor =
      status === "error"
        ? "#cc2222"
        : status === "warning"
          ? "#cc8800"
          : color;

    return { geometry, displayColor };
  }, [path, color, status]);

  return (
    <group>
      {/* Wire insulation — matte plastic look */}
      <mesh
        geometry={geometry}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <meshStandardMaterial
          color={displayColor}
          roughness={0.6}
          metalness={0.05}
          emissive={isSelected ? displayColor : status === "error" ? "#440000" : "#000000"}
          emissiveIntensity={isSelected ? 0.2 : status === "error" ? 0.15 : 0}
        />
      </mesh>
    </group>
  );
}
