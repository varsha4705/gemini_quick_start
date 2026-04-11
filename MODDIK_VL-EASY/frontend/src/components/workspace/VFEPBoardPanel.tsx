"use client";

import { Suspense, useCallback, useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import Basys3Board from "./Basys3Board";
import VGAMonitor from "./VGAMonitor";
import type { BoardRenderState } from "@/lib/VirtualFPGADriver";
import type { ProviderMode, PlaybackState } from "@/hooks/useSignalProvider";

// ── Props ───────────────────────────────────────────────────────────

interface VFEPBoardPanelProps {
  /** Clean render state from VirtualFPGADriver */
  renderState: BoardRenderState;
  /** Educational digit hints from driver */
  digitHints: (string | null)[];
  /** Active provider mode */
  mode: ProviderMode;
  /** VCD playback state */
  playback: PlaybackState;
  /** Speed multiplier */
  speed: number;
  /** Total timeline time (VCD mode) */
  totalTime: number;
  /** Epoch ms when VPI simulation started */
  startedAt: number | null;
  /** Max session duration in seconds */
  maxDuration: number;
  /** Whether VGA output is detected in the design */
  hasVga: boolean;
  /** Latest VGA frame (base64 RGB565), null if none */
  vgaFrame: string | null;

  // Controls
  onProgramBoard: () => void;
  onStopSimulation: () => void;
  onButtonPress: (label: string) => void;
  onSwitchToggle: (index: number) => void;

  // Playback controls (VCD mode)
  onPlay: () => void;
  onPause: () => void;
  onSeek: (time: number) => void;
  onSetSpeed: (speed: number) => void;
}

// ── Component ───────────────────────────────────────────────────────

export default function VFEPBoardPanel({
  renderState,
  digitHints,
  mode,
  playback,
  speed,
  totalTime,
  startedAt,
  maxDuration,
  hasVga,
  vgaFrame,
  onProgramBoard,
  onStopSimulation,
  onButtonPress,
  onSwitchToggle,
  onPlay,
  onPause,
  onSeek,
  onSetSpeed,
}: VFEPBoardPanelProps) {
  // Defensive: safe defaults if renderState is not ready yet
  const rs = renderState ?? {
    leds: new Array(16).fill(false),
    switches: new Array(16).fill(false),
    digits: Array.from({ length: 4 }, () => new Array(7).fill(false)),
    digitActive: new Array(4).fill(false),
    digitHint: new Array(4).fill(null),
    time: 0,
    clockRunning: false,
  };
  const hints = digitHints ?? new Array(4).fill(null);

  const [localSwitches, setLocalSwitches] = useState<boolean[]>(
    new Array(16).fill(false)
  );

  // ── Elapsed timer for VPI live sessions ────────────────────────
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startedAt || mode !== "vpi-live") {
      setElapsed(0);
      return;
    }
    setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt, mode]);

  const elapsedMin = Math.floor(elapsed / 60);
  const elapsedSec = elapsed % 60;
  const elapsedStr = `${elapsedMin}:${elapsedSec.toString().padStart(2, "0")}`;
  const remaining = maxDuration - elapsed;
  const timeWarning = remaining <= 60 && remaining > 0;
  const timeCritical = remaining <= 15 && remaining > 0;

  const handleToggleSwitch = useCallback(
    (index: number) => {
      setLocalSwitches((prev) => {
        const next = [...prev];
        next[index] = !next[index];
        return next;
      });
      onSwitchToggle(index);
    },
    [onSwitchToggle]
  );

  // Mode labels
  const modeLabel = {
    idle: "Ready",
    "vcd-playback":
      playback === "playing"
        ? "Playing"
        : playback === "paused"
        ? "Paused"
        : "Playback",
    "vpi-live": startedAt ? `Running ${elapsedStr}` : "Live FPGA",
  }[mode];

  const modeColor = {
    idle: "text-gray-400",
    "vcd-playback": "text-blue-400",
    "vpi-live": "text-green-400",
  }[mode];

  const dotColor = {
    idle: "bg-gray-500",
    "vcd-playback":
      playback === "playing"
        ? "bg-blue-500 animate-pulse"
        : "bg-blue-500",
    "vpi-live": "bg-green-500 animate-pulse",
  }[mode];

  // Use renderState.switches if VPI is providing data, otherwise local
  const displaySwitches = mode === "vpi-live" ? rs.switches : localSwitches;

  // Digit hint display
  const hintStr = hints.filter(Boolean).join("");

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700 bg-gray-900">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${dotColor}`} />
          <span className="text-[11px] font-semibold text-white">
            VFEP Digital Twin
          </span>
          <span className={`text-[9px] ${modeColor}`}>• {modeLabel}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {mode === "vpi-live" ? (
            <button
              onClick={onStopSimulation}
              className="flex items-center gap-1 px-3 py-1.5 rounded text-[11px] font-semibold bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 transition-colors cursor-pointer"
            >
              <span className="w-2.5 h-2.5 bg-red-400 rounded-sm" />
              Stop
            </button>
          ) : (
            <button
              onClick={onProgramBoard}
              className="px-2.5 py-1 rounded text-[10px] font-medium bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors cursor-pointer"
            >
              Program Board
            </button>
          )}
        </div>
      </div>

      {/* Warning banner when approaching session limit */}
      {mode === "vpi-live" && timeWarning && (
        <div
          className={`px-3 py-1 text-[10px] font-medium text-center ${
            timeCritical
              ? "bg-red-500/20 text-red-300"
              : "bg-yellow-500/15 text-yellow-300"
          }`}
        >
          Auto-stop in {remaining}s — click Stop to save state, or it will
          restart
        </div>
      )}

      {/* 3D Canvas */}
      <div className="flex-1 bg-[#0a0a1a] min-h-[250px] md:min-h-[400px] overflow-hidden">
        <Canvas
          camera={{ position: [0, 55, 160], fov: 60 }}
          className="w-full h-full"
        >
          {/* Ambient fill — warm natural */}
          <ambientLight intensity={0.3} />
          <hemisphereLight args={["#b0c4de", "#2d4a28", 0.4]} />

          {/* Key light — warm, slightly above-right */}
          <directionalLight
            position={[15, 20, 10]}
            intensity={1.2}
            color="#fff5e6"
          />
          {/* Fill light — cool, from the left */}
          <directionalLight
            position={[-10, 8, -5]}
            intensity={0.4}
            color="#cce0ff"
          />
          {/* Rim/back light — subtle edge highlight */}
          <directionalLight
            position={[0, 5, -15]}
            intensity={0.25}
            color="#ffffff"
          />

          <Suspense fallback={null}>
            <Basys3Board
              switches={displaySwitches}
              leds={rs.leds}
              digits={rs.digits}
              digitActive={rs.digitActive}
              onToggleSwitch={handleToggleSwitch}
              onPushButton={onButtonPress}
            />

            {/* VGA Monitor — positioned behind the FPGA board */}
            <VGAMonitor
              vgaFrame={vgaFrame}
              hasVga={hasVga}
              boardPosition={[0, 0, 0]}
            />

            <ContactShadows
              position={[0, -2, 0]}
              opacity={0.4}
              scale={80}
              blur={2}
            />
            <Environment preset="studio" />
          </Suspense>

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.1}
            minDistance={5}
            maxDistance={350}
            target={[0, 5, -60]}
          />
        </Canvas>
      </div>

      {/* VCD Playback Controls */}
      {mode === "vcd-playback" && (
        <div className="px-3 py-1.5 border-t border-gray-700 bg-gray-900">
          <div className="flex items-center gap-2 mb-1">
            <input
              type="range"
              min={0}
              max={totalTime}
              value={rs.time}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="flex-1 h-1 accent-blue-500 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {playback === "playing" ? (
                <button
                  onClick={onPause}
                  className="px-2 py-0.5 rounded text-[9px] font-medium bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 cursor-pointer transition duration-300"
                >
                  ⏸ Pause
                </button>
              ) : (
                <button
                  onClick={onPlay}
                  className="px-2 py-0.5 rounded text-[9px] font-medium bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 cursor-pointer transition duration-300"
                >
                  ▶ Play
                </button>
              )}
              {[1, 2, 5, 10].map((s) => (
                <button
                  key={s}
                  onClick={() => onSetSpeed(s)}
                  className={`px-1.5 py-0.5 rounded text-[8px] font-medium cursor-pointer transition duration-300 ${
                    speed === s
                      ? "bg-blue-500/30 text-blue-300"
                      : "text-gray-500 hover:bg-gray-800"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
            <span className="text-[8px] text-gray-500">
              {Math.floor(rs.time)} / {totalTime}
            </span>
          </div>
        </div>
      )}

      {/* Footer — IO Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-gray-700 bg-gray-900">
        <div className="flex items-center gap-3">
          <span className="text-[9px] text-gray-500">
            Basys3 (Artix-7) • {Math.floor(rs.time)}ns
            {mode === "vpi-live" && startedAt ? ` • Wall: ${elapsedStr}` : ""}
            {hasVga ? " • VGA 640×480" : ""}
          </span>
          {hintStr && (
            <span className="text-[8px] text-gray-600 italic">seg→{hintStr}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5">
            {rs.leds.slice(0, 16).map((on, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full ${
                  on
                    ? "bg-green-400 shadow-[0_0_4px_#4ade80]"
                    : "bg-gray-700"
                }`}
                title={`LED${i}`}
              />
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}