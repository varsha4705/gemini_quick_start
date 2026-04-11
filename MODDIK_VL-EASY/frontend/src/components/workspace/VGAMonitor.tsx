"use client";

import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";

// ── VGA constants ────────────────────────────────────────────────────

const VGA_WIDTH = 640;
const VGA_HEIGHT = 480;

// ── Props ────────────────────────────────────────────────────────────

interface VGAMonitorProps {
    /** Base64-encoded RGB565 frame data from VPI bridge (null = no signal) */
    vgaFrame: string | null;
    /** Whether VGA signals are detected in the design */
    hasVga: boolean;
    /** Position of the FPGA board (for cable routing) */
    boardPosition?: [number, number, number];
}

// ── RGB565 decoder ───────────────────────────────────────────────────

function decodeBase64(b64: string): Uint8Array {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function rgb565ToImageData(
    data: Uint8Array,
    width: number,
    height: number,
    target: Uint8ClampedArray
): void {
    const pixelCount = Math.min(data.length / 2, width * height);
    for (let i = 0; i < pixelCount; i++) {
        const lo = data[i * 2];
        const hi = data[i * 2 + 1];
        const pixel = (lo << 8) | hi;

        const r5 = (pixel >> 11) & 0x1f;
        const g6 = (pixel >> 5) & 0x3f;
        const b5 = pixel & 0x1f;

        const idx = i * 4;
        target[idx] = (r5 << 3) | (r5 >> 2);
        target[idx + 1] = (g6 << 2) | (g6 >> 4);
        target[idx + 2] = (b5 << 3) | (b5 >> 2);
        target[idx + 3] = 255;
    }
}

// ── VGA Cable (3D wire from board VGA port to monitor) ───────────────

function VGACable({ start, end }: { start: [number, number, number]; end: [number, number, number] }) {
    const geometry = useMemo(() => {
        const s = new THREE.Vector3(...start);
        const e = new THREE.Vector3(...end);
        const mid1 = new THREE.Vector3(s.x, s.y + 3, s.z - 5);
        const mid2 = new THREE.Vector3((s.x + e.x) / 2, Math.max(s.y, e.y) + 6, (s.z + e.z) / 2);
        const mid3 = new THREE.Vector3(e.x, e.y + 4, e.z + 8);

        const curve = new THREE.CatmullRomCurve3([s, mid1, mid2, mid3, e], false, "catmullrom", 0.3);
        return new THREE.TubeGeometry(curve, 48, 0.25, 8, false);
    }, [start, end]);

    return (
        <group>
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    color="#1a3a6a"
                    roughness={0.6}
                    metalness={0.05}
                />
            </mesh>
        </group>
    );
}

// ── No Signal Screen ─────────────────────────────────────────────────

function createNoSignalPattern(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = "#0a0a14";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#333355";
    ctx.font = "bold 1.5vw monospace"; // Responsive font size
    ctx.textAlign = "center";
    ctx.fillText("No VGA Signal", w / 2, h / 2 - 20);

    ctx.fillStyle = "#555577";
    ctx.font = "1vw monospace"; // Responsive font size
    ctx.fillText("Connect VGA output from your design", w / 2, h / 2 + 15);
    ctx.fillText("(hsync, vsync, vgaRed, vgaGreen, vgaBlue)", w / 2, h / 2 + 38);
}

// ── Main Component ───────────────────────────────────────────────────

export default function VGAMonitor({ vgaFrame, hasVga, boardPosition = [0, 0, 0] }: VGAMonitorProps) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { scene } = useGLTF("/desktop_monitor_with_input_ports.glb") as any;

    // Off-screen canvas for VGA display
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
    const textureRef = useRef<THREE.CanvasTexture | null>(null);
    const imageDataRef = useRef<ImageData | null>(null);
    // Ref to the screen mesh found inside the GLB model
    const screenMeshRef = useRef<THREE.Mesh | null>(null);

    // Initialize off-screen canvas + texture ONCE (synchronously via lazy ref)
    if (!canvasRef.current) {
        const canvas = document.createElement("canvas");
        canvas.width = VGA_WIDTH;
        canvas.height = VGA_HEIGHT;
        const ctx = canvas.getContext("2d")!;
        canvasRef.current = canvas;
        ctxRef.current = ctx;
        imageDataRef.current = ctx.createImageData(VGA_WIDTH, VGA_HEIGHT);

        createNoSignalPattern(ctx, VGA_WIDTH, VGA_HEIGHT);

        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.NearestFilter;
        texture.colorSpace = THREE.SRGBColorSpace;
        textureRef.current = texture;
    }

    // Clone monitor model and replace the screen material with our VGA canvas texture
    const monitorModel = useMemo(() => {
        const cloned = scene.clone();
        const vgaTexture = textureRef.current;

        // The GLB has meshes all named "display_3dArenaRaj_<material>_0"
        // We specifically target the one with material "screen": display_3dArenaRaj_screen_0
        cloned.traverse((child: THREE.Object3D) => {
            if (!(child as THREE.Mesh).isMesh) return;
            const mesh = child as THREE.Mesh;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            const meshName = (mesh.name || "").toLowerCase();
            const matName = (mat?.name || "").toLowerCase();

            // Match ONLY the screen mesh — material named "screen" or mesh name containing "_screen_"
            const isScreen = matName === "screen" || meshName.includes("_screen_");

            if (isScreen && vgaTexture) {
                mesh.material = new THREE.MeshBasicMaterial({
                    map: vgaTexture,
                    toneMapped: false,
                });
                screenMeshRef.current = mesh;
                console.log('[VGAMonitor] ✓ Replaced screen mesh: "' + mesh.name + '"');
            }
        });

        return cloned;
    }, [scene]);

    // Decode and render VGA frame when new data arrives
    const lastFrameRef = useRef<string | null>(null);
    useEffect(() => {
        if (!ctxRef.current || !imageDataRef.current || !textureRef.current) return;

        if (vgaFrame && vgaFrame !== lastFrameRef.current) {
            lastFrameRef.current = vgaFrame;
            try {
                const raw = decodeBase64(vgaFrame);
                rgb565ToImageData(raw, VGA_WIDTH, VGA_HEIGHT, imageDataRef.current.data);
                ctxRef.current.putImageData(imageDataRef.current, 0, 0);
                textureRef.current.needsUpdate = true;
            } catch {
                // Ignore decode errors
            }
        } else if (!vgaFrame && lastFrameRef.current !== null) {
            lastFrameRef.current = null;
            createNoSignalPattern(ctxRef.current, VGA_WIDTH, VGA_HEIGHT);
            textureRef.current.needsUpdate = true;
        }
    }, [vgaFrame]);

    // Keep texture updating in animation loop
    useFrame(() => {
        if (textureRef.current) {
            textureRef.current.needsUpdate = true;
        }
    });

    // Cleanup texture on unmount
    useEffect(() => {
        return () => {
            textureRef.current?.dispose();
        };
    }, []);

    // Monitor positioning — behind the FPGA board
    const monitorPos: [number, number, number] = [0, -6, -140];
    const monitorScale = window.innerWidth < 768 ? 10 : 14; // Responsive scaling

    // VGA cable endpoints
    const cableStart: [number, number, number] = [boardPosition[0] - 35, boardPosition[1] + 1, boardPosition[2] - 15];
    const cableEnd: [number, number, number] = [monitorPos[0], monitorPos[1] + 2, monitorPos[2] + 6];

    return (
        <group>
            {/* Monitor 3D model */}
            <primitive
                object={monitorModel}
                position={monitorPos}
                scale={[monitorScale, monitorScale, monitorScale]}
                rotation={[0, 0, 0]}
            />

            {/* Power LED on monitor */}
            <mesh position={[monitorPos[0] + 12, monitorPos[1] - 2, monitorPos[2] + 4]}>
                <sphereGeometry args={[0.2, 8, 8]} />
                <meshStandardMaterial
                    color={hasVga ? "#00ff44" : "#444444"}
                    emissive={hasVga ? "#00ff44" : "#000000"}
                    emissiveIntensity={hasVga ? 2 : 0}
                />
            </mesh>

            {/* VGA cable connecting board to monitor */}
            <VGACable start={cableStart} end={cableEnd} />
        </group>
    );
}

useGLTF.preload("/desktop_monitor_with_input_ports.glb");
