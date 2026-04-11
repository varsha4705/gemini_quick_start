"use client";

import { useMemo } from "react";
import * as THREE from "three";

// ── Segment geometry ──────────────────────────────────────────────

function getSegmentTransforms(digitW: number, digitH: number) {
    const hLen = digitW * 0.6;
    const vLen = digitH * 0.35;
    const thick = digitW * 0.12;

    return [
        { pos: [0, 0, -digitH * 0.42] as [number, number, number], size: [hLen, thick, thick] as [number, number, number] },
        { pos: [digitW * 0.28, 0, -digitH * 0.22] as [number, number, number], size: [thick, thick, vLen] as [number, number, number] },
        { pos: [digitW * 0.28, 0, digitH * 0.22] as [number, number, number], size: [thick, thick, vLen] as [number, number, number] },
        { pos: [0, 0, digitH * 0.42] as [number, number, number], size: [hLen, thick, thick] as [number, number, number] },
        { pos: [-digitW * 0.28, 0, digitH * 0.22] as [number, number, number], size: [thick, thick, vLen] as [number, number, number] },
        { pos: [-digitW * 0.28, 0, -digitH * 0.22] as [number, number, number], size: [thick, thick, vLen] as [number, number, number] },
        { pos: [0, 0, 0] as [number, number, number], size: [hLen, thick, thick] as [number, number, number] },
    ];
}

function DigitRenderer({
    x, y, z, digitW, digitH, segments, active,
}: {
    x: number; y: number; z: number;
    digitW: number; digitH: number;
    segments: boolean[];
    active: boolean;
}) {
    const transforms = useMemo(() => getSegmentTransforms(digitW, digitH), [digitW, digitH]);

    return (
        <group position={[x, y, z]}>
            {transforms.map((seg, i) => {
                const isOn = active && segments[i];
                return (
                    <mesh key={i} position={seg.pos}>
                        <boxGeometry args={seg.size} />
                        <meshStandardMaterial
                            color={isOn ? "#ff2200" : "#1a0500"}
                            emissive={isOn ? "#ff2200" : "#000000"}
                            emissiveIntensity={isOn ? 1.5 : 0}
                            transparent={!isOn}
                            opacity={isOn ? 1 : 0.15}
                        />
                    </mesh>
                );
            })}
        </group>
    );
}

// ── Props ───────────────────────────────────────────────────────────

interface SevenSegmentOverlayProps {
    displayCenter: THREE.Vector3;
    displaySize: THREE.Vector3;
    digits: boolean[][];
    digitActive: boolean[];
}

export function SevenSegmentOverlay({ displayCenter, displaySize, digits, digitActive }: SevenSegmentOverlayProps) {
    const cx = displayCenter.x;
    const cy = displayCenter.y + 0.5;
    const cz = displayCenter.z;
    const totalW = displaySize.x;
    const totalH = displaySize.z;

    const digitW = totalW / 5.5;
    const digitH = totalH * 0.85;
    const spacing = totalW / 4.4;

    const digitPositions = [
        cx - spacing * 1.5,
        cx - spacing * 0.5,
        cx + spacing * 0.5,
        cx + spacing * 1.5,
    ];

    return (
        <group>
            {digitPositions.map((dx, i) => (
                <DigitRenderer
                    key={i}
                    x={dx}
                    y={cy}
                    z={cz}
                    digitW={digitW}
                    digitH={digitH}
                    segments={digits[3 - i] ?? new Array(7).fill(false)}
                    active={digitActive[3 - i] ?? false}
                />
            ))}
        </group>
    );
}

// Responsive Styles (optional if you want to add CSS directly)

const styles = {
    container: {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        transition: 'all 0.3s ease',
    }
};

// Example of Media Queries (if needed, write and use these styles in a style file or tag)

@media (max-width: 768px) {
    .container {
        flexDirection: 'column',
    }
}

@media (min-width: 769px) and (max-width: 1024px) {
    .container {
        flexDirection: 'row',
    }
}

@media (min-width: 1025px) {
    .container {
        flexDirection: 'row',
    }
}