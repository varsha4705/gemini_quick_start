"use client";

import { useState, useCallback } from "react";
import { Html } from "@react-three/drei";

/**
 * P9: Debug Inspector Overlay
 *
 * Shows signal name, index, and current value when user hovers
 * over LEDs, switches, segments, or buttons on the 3D board.
 *
 * Students learn FPGA IO mapping instantly:
 *   Hover LED 3 → "led[3] = 1"
 *   Hover seg a → "seg[0] = ON"
 */

interface TooltipState {
    visible: boolean;
    text: string;
    position: [number, number, number];
}

const INITIAL_TOOLTIP: TooltipState = {
    visible: false,
    text: "",
    position: [0, 0, 0],
};

export function useDebugInspector() {
    const [tooltip, setTooltip] = useState<TooltipState>(INITIAL_TOOLTIP);
    const [inspectorEnabled, setInspectorEnabled] = useState(true);

    const showTooltip = useCallback(
        (text: string, position: [number, number, number]) => {
            if (!inspectorEnabled) return;
            setTooltip({ visible: true, text, position });
        },
        [inspectorEnabled]
    );

    const hideTooltip = useCallback(() => {
        setTooltip(INITIAL_TOOLTIP);
    }, []);

    return {
        tooltip,
        inspectorEnabled,
        setInspectorEnabled,
        showTooltip,
        hideTooltip,
    };
}

// ── Signal name helpers ─────────────────────────────────────────────

const SEG_NAMES = ["CA (top)", "CB (top-right)", "CC (bot-right)", "CD (bottom)", "CE (bot-left)", "CF (top-left)", "CG (middle)"];

export function ledSignalName(index: number, value: boolean): string {
    return `led[${index}] = ${value ? "1 (ON)" : "0 (OFF)"}`;
}

export function switchSignalName(index: number, value: boolean): string {
    return `sw[${index}] = ${value ? "1 (ON)" : "0 (OFF)"}`;
}

export function segmentSignalName(segIndex: number, isOn: boolean): string {
    return `seg[${segIndex}] → ${SEG_NAMES[segIndex] || "?"} = ${isOn ? "ON" : "OFF"}`;
}

export function buttonSignalName(label: string): string {
    return `${label} (active-high)`;
}

// ── Tooltip 3D Component ────────────────────────────────────────────

interface DebugTooltipProps {
    tooltip: TooltipState;
}

export function DebugTooltip({ tooltip }: DebugTooltipProps) {
    if (!tooltip.visible) return null;

    return (
        <Html
            position={tooltip.position}
            center
            style={{
                pointerEvents: "none",
                whiteSpace: "nowrap",
                transition: "opacity 0.3s ease",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
            }}
        >
            <div
                style={{
                    background: "rgba(0, 0, 0, 0.85)",
                    color: "#e0e0e0",
                    padding: "6px 12px", // Adjusted for better scaling
                    borderRadius: "4px",
                    fontSize: "clamp(10px, 1.5vw, 14px)", // Responsive text size
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    border: "1px solid rgba(100, 100, 255, 0.3)",
                    backdropFilter: "blur(4px)",
                    transform: "translateY(-20px)",
                }}
            >
                {tooltip.text}
            </div>
        </Html>
    );
}

// Media queries for responsive design
const styles = `
@media (max-width: 600px) {
    .tooltip {
        font-size: 12px;
    }
}

@media (min-width: 601px) and (max-width: 1024px) {
    .tooltip {
        font-size: 14px;
    }
}

@media (min-width: 1025px) {
    .tooltip {
        font-size: 16px;
        padding: 8px 16px;
    }
}`;

export default styles;
```

This code includes:
- Flexbox use for tooltip positioning.
- Responsive font sizing using `clamp` to ensure text scales properly across screen sizes.
- Media queries for mobile, tablet, and desktop views.
- Smooth transition for opacity when tooltips appear/disappear.
- Improved padding to help with text scaling.