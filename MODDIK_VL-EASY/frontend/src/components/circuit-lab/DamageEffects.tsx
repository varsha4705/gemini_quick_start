"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// ── Spark Effect (Short Circuit / Power Overload) ────────────────────

const SPARK_COUNT = 40;

export function SparkEffect({ position }: { position: [number, number, number] }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(SPARK_COUNT * 3);
    const velocities = new Float32Array(SPARK_COUNT * 3);
    for (let i = 0; i < SPARK_COUNT; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      velocities[i * 3] = (Math.random() - 0.5) * 8;
      velocities[i * 3 + 1] = Math.random() * 6 + 2;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    return { positions, velocities };
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const posArr = pointsRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < SPARK_COUNT; i++) {
      posArr[i * 3] += velocities[i * 3] * delta;
      posArr[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      posArr[i * 3 + 2] += velocities[i * 3 + 2] * delta;
      // Gravity
      velocities[i * 3 + 1] -= 15 * delta;
      // Reset if fallen below ground
      if (posArr[i * 3 + 1] < -1) {
        posArr[i * 3] = 0;
        posArr[i * 3 + 1] = 0;
        posArr[i * 3 + 2] = 0;
        velocities[i * 3] = (Math.random() - 0.5) * 8;
        velocities[i * 3 + 1] = Math.random() * 6 + 2;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 8;
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} position={position}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#ffcc00"
        size={0.2}
        transparent
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ── Smoke Effect (Burning Component) ─────────────────────────────────

const SMOKE_COUNT = 20;

export function SmokeEffect({ position }: { position: [number, number, number] }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, ages } = useMemo(() => {
    const positions = new Float32Array(SMOKE_COUNT * 3);
    const ages = new Float32Array(SMOKE_COUNT);
    for (let i = 0; i < SMOKE_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2;
      positions[i * 3 + 1] = Math.random() * 3;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
      ages[i] = Math.random() * 3;
    }
    return { positions, ages };
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const posArr = pointsRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      ages[i] += delta;
      posArr[i * 3 + 1] += 1.5 * delta; // Rise
      posArr[i * 3] += (Math.random() - 0.5) * 0.5 * delta; // Drift
      // Reset if too old
      if (ages[i] > 3) {
        posArr[i * 3] = (Math.random() - 0.5) * 2;
        posArr[i * 3 + 1] = 0;
        posArr[i * 3 + 2] = (Math.random() - 0.5) * 2;
        ages[i] = 0;
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} position={position}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#444444"
        size={0.8}
        transparent
        opacity={0.3}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// ── Overheat Glow (Voltage Mismatch / Reversed Polarity) ────────────

export function OverheatGlow({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.5 + Math.sin(clock.elapsedTime * 4) * 0.3;
    mat.opacity = 0.25 + Math.sin(clock.elapsedTime * 4) * 0.1;
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[3, 16, 16]} />
      <meshStandardMaterial
        color="#ff0000"
        emissive="#ff2200"
        emissiveIntensity={0.5}
        transparent
        opacity={0.25}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
