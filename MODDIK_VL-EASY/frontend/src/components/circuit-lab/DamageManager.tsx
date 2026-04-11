"use client";

import { SparkEffect, SmokeEffect, OverheatGlow } from "./DamageEffects";
import type { DamageEvent } from "@/types/circuitLab";

interface DamageManagerProps {
  damages: DamageEvent[];
}

export default function DamageManager({ damages }: DamageManagerProps) {
  return (
    <group>
      {damages.map((d) => {
        switch (d.type) {
          case "short-circuit":
          case "power-overload":
            return <SparkEffect key={d.wireId} position={d.position} />;
          case "voltage-mismatch":
          case "reversed-polarity":
            return <OverheatGlow key={d.wireId} position={d.position} />;
          case "signal-contention":
            return <SmokeEffect key={d.wireId} position={d.position} />;
          default:
            return null;
        }
      })}
    </group>
  );
}
