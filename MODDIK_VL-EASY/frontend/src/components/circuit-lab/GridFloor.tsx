"use client";

import { Grid } from "@react-three/drei";

export default function GridFloor() {
  return (
    <Grid
      args={[300, 300]}
      cellSize={2}
      cellThickness={0.4}
      cellColor="#3a3a3a"
      sectionSize={10}
      sectionThickness={1}
      sectionColor="#555555"
      fadeDistance={120}
      fadeStrength={1.5}
      position={[0, -0.01, 0]}
      infiniteGrid
    />
  );
}
