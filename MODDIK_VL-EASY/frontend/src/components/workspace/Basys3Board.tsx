"use client";

import { useRef, useState, useMemo, useCallback } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { splitGeometry, getPieceInfo, type PieceInfo } from "@/utils/splitGeometry";
import { SevenSegmentOverlay } from "./SevenSegment";

// ── Basys3 board layout constants ───────────────────────────────────

const SWITCH_X_POSITIONS = [
    -49.56, -42.96, -36.36, -29.76, -23.16, -16.56, -9.96, -3.36,
    3.24, 9.84, 16.44, 23.04, 29.64, 36.24, 42.84, 49.44,
];

const BUTTON_POSITIONS: [number, number, string][] = [
    [29.04, 12.56, "BTNU"],
    [29.04, 5.56, "BTNC"],
    [29.04, -1.44, "BTND"],
    [20.54, 5.56, "BTNL"],
    [37.54, 5.56, "BTNR"],
    [46.54, -29.94, "RESET"],
];

// LEDs sit directly above the switches on the real Basys3
const LED_Y = 2.2;
const LED_Z = 18.5;

// ── Spatial helpers ─────────────────────────────────────────────────

function findClosestSwitchIndex(x: number): number {
    let best = 0, bestDist = Infinity;
    for (let i = 0; i < SWITCH_X_POSITIONS.length; i++) {
        const d = Math.abs(x - SWITCH_X_POSITIONS[i]);
        if (d < bestDist) { bestDist = d; best = i; }
    }
    return bestDist < 3.5 ? best : -1;
}

function isInSwitchArea(center: THREE.Vector3): boolean {
    return center.z > 22 && center.z < 33 && center.y > -1 && findClosestSwitchIndex(center.x) >= 0;
}

function findClosestButton(cx: number, cz: number): number {
    let best = -1, bestDist = Infinity;
    for (let i = 0; i < BUTTON_POSITIONS.length; i++) {
        const [bx, bz] = BUTTON_POSITIONS[i];
        const d = Math.hypot(cx - bx, cz - bz);
        if (d < bestDist) { bestDist = d; best = i; }
    }
    return bestDist < 4 ? best : -1;
}

// ── Classification ──────────────────────────────────────────────────

interface PieceData extends PieceInfo {
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    type: string;
    nodeName: string;
}

function isSwitchMovable(info: PieceInfo, nodeName: string): boolean {
    const { size, center, verts } = info;
    if (nodeName === "Node3" && verts === 41 && Math.abs(size.y - 6.7) < 1 && Math.abs(center.z - 28.16) < 2) return true;
    if (nodeName === "Node11" && isInSwitchArea(center) && size.x < 5 && center.y > 1) return true;
    if (nodeName === "Node5" && isInSwitchArea(center) && center.y > 7 && size.x < 5) return true;
    if (nodeName === "Node5" && isInSwitchArea(center) && verts < 20 && size.x < 4 && center.y > 5) return true;
    return false;
}

function isButtonPart(info: PieceInfo, nodeName: string): boolean {
    const { size, center } = info;
    const btnIdx = findClosestButton(center.x, center.z);
    if (btnIdx < 0) return false;
    if (nodeName === "Node8" && center.y > 1 && center.y < 5 && size.x < 6) return true;
    if (nodeName === "Node13" && center.y > 3 && center.y < 4 && size.x < 6) return true;
    if (nodeName === "Node16" && size.x < 6 && size.z < 6) return true;
    if (nodeName === "Node22" && center.y > 3 && size.x < 4) return true;
    return false;
}

function classifyPiece(info: PieceInfo, nodeName: string): string {
    const { size, center, verts } = info;
    if (isSwitchMovable(info, nodeName)) return "switch_movable";
    if (nodeName === "Node3" && verts === 123 && Math.abs(size.z - 11.5) < 1 && Math.abs(center.z - 26.76) < 2) return "switch_body";
    if (isButtonPart(info, nodeName)) return "button_part";
    if (nodeName === "Node3" && verts >= 350 && verts <= 370 && size.x > 30 && size.y < 1) return "seven_seg_face";
    if (center.x > -44 && center.x < -12 && center.y > 6.0 && center.y < 7.0 && center.z > 4 && center.z < 14 && size.y < 0.5) {
        return "seven_seg_graphic";
    }
    return "other";
}

function sortByX<T extends { center: THREE.Vector3 }>(arr: T[]): T[] {
    return [...arr].sort((a, b) => a.center.x - b.center.x);
}

// ── Realistic Basys3 Materials ──────────────────────────────────────

// PCB — Basys3 solder-mask green with slight sheen
const pcbMaterial = new THREE.MeshStandardMaterial({
    color: "#1b5e30",
    roughness: 0.75,
    metalness: 0.08,
});

// Copper traces — exposed copper pads / ground plane
const copperMaterial = new THREE.MeshStandardMaterial({
    color: "#b87333",
    roughness: 0.25,
    metalness: 0.9,
});

// Silkscreen — the white labels/markings on a PCB
const silkscreenMaterial = new THREE.MeshStandardMaterial({
    color: "#d0d0d0",
    roughness: 0.6,
    metalness: 0.0,
});

// IC/Chip plastic — dark gray/black epoxy (FPGA, ICs)
const chipMaterial = new THREE.MeshStandardMaterial({
    color: "#111111",
    roughness: 0.35,
    metalness: 0.05,
});

// Connector metal pins — gold plating
const pinMaterial = new THREE.MeshStandardMaterial({
    color: "#c4a852",
    roughness: 0.2,
    metalness: 0.92,
});

// USB / power connector — brushed silver/tin
const connectorMaterial = new THREE.MeshStandardMaterial({
    color: "#a8a8b0",
    roughness: 0.3,
    metalness: 0.85,
});

// Crystal oscillator — metallic can
const crystalMaterial = new THREE.MeshStandardMaterial({
    color: "#c0c0c0",
    roughness: 0.2,
    metalness: 0.95,
});

// Capacitor / passive components — tan ceramic
const capacitorMaterial = new THREE.MeshStandardMaterial({
    color: "#c8a870",
    roughness: 0.6,
    metalness: 0.05,
});

// 7-seg display background — pitch black
const darkDisplayMat = new THREE.MeshStandardMaterial({
    color: "#050505",
    roughness: 0.95,
    metalness: 0,
});

// Switch base — dark plastic housing
const switchBaseMaterial = new THREE.MeshStandardMaterial({
    color: "#222222",
    roughness: 0.5,
    metalness: 0.08,
});

// Button base — dark gray tactile-switch plastic
const buttonBaseMaterial = new THREE.MeshStandardMaterial({
    color: "#2d2d2d",
    roughness: 0.4,
    metalness: 0.05,
});

/**
 * Pick a realistic material for unclassified "other" pieces
 * based on their spatial location and geometry.
 */
function getRealisticMaterial(piece: PieceData): THREE.Material {
    const { center, size, verts } = piece;

    // Large flat pieces near the bottom → PCB board
    if (size.x > 40 && size.z > 20 && center.y < 1) return pcbMaterial;

    // Tall narrow metal-looking connectors at board edges (USB, PMOD, VGA)
    if ((center.z < -25 || center.z > 30) && size.y > 5 && size.x < 15) return connectorMaterial;
    if ((center.x < -50 || center.x > 50) && size.y > 3) return connectorMaterial;

    // Medium connectors (headers, PMODs) — gold pin look
    if (size.y > 2 && size.y < 6 && (center.z < -20 || center.z > 25) && size.x < 10) return pinMaterial;

    // Crystal oscillator — small metallic can near center
    if (verts < 30 && size.x < 4 && size.z < 4 && size.y > 0.5 && size.y < 3 && center.y > 0.5 && center.y < 4) return crystalMaterial;

    // Tiny SMD components → capacitors/resistors
    if (verts < 20 && size.x < 3 && size.z < 3 && size.y < 2 && center.y > 0 && center.y < 3) return capacitorMaterial;

    // IC/Chip — larger components in center area, raised off board
    if (verts >= 20 && verts < 200 && size.y > 1 && size.y < 8 && Math.abs(center.x) < 40 && center.z > -20 && center.z < 20) {
        return chipMaterial;
    }

    // Large central IC (the FPGA itself) — biggest chip on board
    if (size.x > 12 && size.z > 12 && size.y > 1 && size.y < 5 && center.y > 0.5) return chipMaterial;

    // Flat thin pieces sitting on top of PCB → silkscreen / copper
    if (size.y < 0.3 && center.y > 0.3 && center.y < 1.5) {
        // Larger flat areas are likely copper planes/pads
        if (size.x > 5 || size.z > 5) return copperMaterial;
        return silkscreenMaterial;
    }

    // Default: use original model material
    return piece.material;
}

// ── LED Overlay Component ───────────────────────────────────────────

/**
 * Realistic LED overlay — 16 individual LEDs above the switch bank.
 * Uses dome-shaped geometry, strong emissive glow, and per-LED
 * point lights that bleed color onto the PCB surface.
 */
function LEDOverlay({ leds }: { leds: boolean[] }) {
    return (
        <group>
            {SWITCH_X_POSITIONS.map((x, i) => {
                const isOn = leds[i] || false;
                return (
                    <group key={i} position={[x, LED_Y, LED_Z]}>
                        {/* LED housing — dark base ring */}
                        <mesh position={[0, -0.15, 0]}>
                            <cylinderGeometry args={[1.4, 1.5, 0.3, 20]} />
                            <meshStandardMaterial
                                color="#1a1a1a"
                                roughness={0.5}
                                metalness={0.1}
                            />
                        </mesh>

                        {/* LED dome — translucent epoxy lens */}
                        <mesh>
                            <sphereGeometry args={[1.15, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                            <meshStandardMaterial
                                color={isOn ? "#ff3322" : "#2a1510"}
                                emissive={isOn ? "#ff2200" : "#000000"}
                                emissiveIntensity={isOn ? 3.0 : 0}
                                transparent
                                opacity={isOn ? 0.95 : 0.4}
                                roughness={isOn ? 0.1 : 0.4}
                                metalness={0.0}
                            />
                        </mesh>

                        {/* Inner bright core when ON */}
                        {isOn && (
                            <mesh position={[0, 0.2, 0]}>
                                <sphereGeometry args={[0.6, 12, 12]} />
                                <meshStandardMaterial
                                    color="#ffffff"
                                    emissive="#ff4444"
                                    emissiveIntensity={5.0}
                                    transparent
                                    opacity={0.9}
                                />
                            </mesh>
                        )}

                        {/* Soft outer glow halo */}
                        {isOn && (
                            <mesh>
                                <sphereGeometry args={[2.5, 12, 12]} />
                                <meshStandardMaterial
                                    color="#ff2200"
                                    emissive="#ff2200"
                                    emissiveIntensity={0.8}
                                    transparent
                                    opacity={0.12}
                                    depthWrite={false}
                                />
                            </mesh>
                        )}

                        {/* Point light — bleeds red onto the PCB surface */}
                        {isOn && (
                            <pointLight
                                color="#ff2200"
                                intensity={0.8}
                                distance={8}
                                decay={2}
                                position={[0, 1.5, 0]}
                            />
                        )}
                    </group>
                );
            })}
        </group>
    );
}

// ── Props ───────────────────────────────────────────────────────────

interface Basys3BoardProps {
    switches: boolean[];
    leds: boolean[];
    /** 4 digit segment arrays from VirtualFPGADriver */
    digits: boolean[][];
    /** 4 anode active flags from driver (includes persistence) */
    digitActive: boolean[];
    onToggleSwitch: (index: number) => void;
    onPushButton: (label: string) => void;
    /** When true, disables switch/button click handlers (for circuit lab) */
    readOnly?: boolean;
}

// ── Component ───────────────────────────────────────────────────────

export default function Basys3Board({
    switches,
    leds,
    digits,
    digitActive,
    onToggleSwitch,
    onPushButton,
    readOnly = false,
}: Basys3BoardProps) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { nodes } = useGLTF("/Basys3.glb") as any;
    const groupRef = useRef<THREE.Group>(null);
    const [pressedBtn, setPressedBtn] = useState<string | null>(null);

    const { pieces, switchBodies, switchMovables, buttonParts, sevenSegFace } = useMemo(() => {
        const allPieces: PieceData[] = [];
        const switchBodies: PieceData[] = [];
        const switchMovables: PieceData[] = [];
        const buttonParts: PieceData[] = [];
        let sevenSegFace: PieceData | null = null;

        const nodeEntries = Object.entries(nodes).filter(
            ([, n]) => (n as THREE.Mesh).isMesh
        ) as [string, THREE.Mesh][];

        for (const [nodeName, mesh] of nodeEntries) {
            const subGeos = splitGeometry(mesh.geometry);
            for (const subGeo of subGeos) {
                const info = getPieceInfo(subGeo);
                const type = classifyPiece(info, nodeName);
                const piece: PieceData = { geometry: subGeo, material: mesh.material as THREE.Material, type, ...info, nodeName };
                allPieces.push(piece);

                if (type === "switch_body") switchBodies.push(piece);
                else if (type === "switch_movable") switchMovables.push(piece);
                else if (type === "button_part") buttonParts.push(piece);
                else if (type === "seven_seg_face" && !sevenSegFace) sevenSegFace = piece;
            }
        }

        return {
            pieces: allPieces,
            switchBodies: sortByX(switchBodies),
            switchMovables,
            buttonParts,
            sevenSegFace,
        };
    }, [nodes]);

    const movableToIndex = useMemo(() => {
        const map = new Map<PieceData, number>();
        switchMovables.forEach((piece) => {
            const idx = findClosestSwitchIndex(piece.center.x);
            if (idx >= 0) map.set(piece, idx);
        });
        return map;
    }, [switchMovables]);

    const buttonPartToInfo = useMemo(() => {
        const map = new Map<PieceData, { idx: number; label: string }>();
        buttonParts.forEach((piece) => {
            const idx = findClosestButton(piece.center.x, piece.center.z);
            if (idx >= 0) {
                map.set(piece, { idx, label: BUTTON_POSITIONS[idx][2] });
            }
        });
        return map;
    }, [buttonParts]);

    const handleButtonClick = useCallback((label: string) => {
        if (readOnly) return;
        onPushButton(label);
        setPressedBtn(label);
        setTimeout(() => setPressedBtn(null), 200);
    }, [onPushButton, readOnly]);

    return (
        <group ref={groupRef} dispose={null}>
            {/* Static pieces — with realistic materials */}
            {pieces.map((piece, i) => {
                if (["switch_body", "switch_movable", "button_part"].includes(piece.type)) return null;
                if (piece.type === "seven_seg_face" || piece.type === "seven_seg_graphic") {
                    return <mesh key={i} geometry={piece.geometry} material={darkDisplayMat} />;
                }
                return <mesh key={i} geometry={piece.geometry} material={getRealisticMaterial(piece)} />;
            })}

            {/* Switch bodies */}
            {switchBodies.map((piece, i) => {
                const isOn = switches[i] || false;
                return (
                    <mesh
                        key={`sb-${i}`}
                        geometry={piece.geometry}
                        onClick={(e) => { e.stopPropagation(); if (!readOnly) onToggleSwitch(i); }}
                        onPointerOver={(e) => { e.stopPropagation(); if (!readOnly) document.body.style.cursor = "pointer"; }}
                        onPointerOut={(e) => { e.stopPropagation(); document.body.style.cursor = "auto"; }}
                    >
                        <meshStandardMaterial
                            color={isOn ? "#1a4a2a" : "#2a2a2a"}
                            emissive={isOn ? "#00cc44" : "#000000"}
                            emissiveIntensity={isOn ? 0.2 : 0}
                            roughness={0.5}
                            metalness={0.1}
                        />
                    </mesh>
                );
            })}

            {/* Switch movable parts — slide toggle */}
            {switchMovables.map((piece, i) => {
                const swIdx = movableToIndex.get(piece) ?? -1;
                if (swIdx < 0) return <mesh key={`sm-${i}`} geometry={piece.geometry} material={switchBaseMaterial} />;
                const isOn = switches[swIdx] || false;
                return (
                    <mesh
                        key={`sm-${i}`}
                        geometry={piece.geometry}
                        position={[0, 0, isOn ? -3.5 : 0]}
                        onClick={(e) => { e.stopPropagation(); if (!readOnly) onToggleSwitch(swIdx); }}
                        onPointerOver={(e) => { e.stopPropagation(); if (!readOnly) document.body.style.cursor = "pointer"; }}
                        onPointerOut={(e) => { e.stopPropagation(); document.body.style.cursor = "auto"; }}
                    >
                        <meshStandardMaterial
                            color={isOn ? "#e8e8e8" : "#aaaaaa"}
                            emissive={isOn ? "#00ff44" : "#000000"}
                            emissiveIntensity={isOn ? 0.15 : 0}
                            roughness={0.3}
                            metalness={0.6}
                        />
                    </mesh>
                );
            })}

            {/* Button parts — push down on click */}
            {buttonParts.map((piece, i) => {
                const info = buttonPartToInfo.get(piece);
                if (!info) return <mesh key={`bp-${i}`} geometry={piece.geometry} material={buttonBaseMaterial} />;
                const { label } = info;
                const isPressed = pressedBtn === label;
                return (
                    <mesh
                        key={`bp-${i}`}
                        geometry={piece.geometry}
                        position={[0, isPressed ? -0.5 : 0, 0]}
                        onClick={(e) => { e.stopPropagation(); handleButtonClick(label); }}
                        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
                        onPointerOut={(e) => { e.stopPropagation(); document.body.style.cursor = "auto"; }}
                    >
                        <meshStandardMaterial
                            color={isPressed ? "#555555" : "#3a3a3a"}
                            emissive={isPressed ? "#ffaa00" : "#000000"}
                            emissiveIntensity={isPressed ? 0.4 : 0}
                            roughness={0.4}
                            metalness={0.1}
                        />
                    </mesh>
                );
            })}

            {/* LED indicators — procedural overlay */}
            <LEDOverlay leds={leds} />

            {/* 7-segment display — procedural overlay from driver */}
            {sevenSegFace && (
                <SevenSegmentOverlay
                    displayCenter={sevenSegFace.center}
                    displaySize={sevenSegFace.size}
                    digits={digits}
                    digitActive={digitActive}
                />
            )}
        </group>
    );
}

useGLTF.preload("/Basys3.glb");
