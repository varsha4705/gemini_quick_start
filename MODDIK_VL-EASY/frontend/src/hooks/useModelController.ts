"use client";

import { useCallback } from "react";
import { useSimulationSession } from "./useSimulationSession";

// ── Basys3 Button Label → Signal Mapping ────────────────────────────

const BUTTON_SIGNAL_MAP: Record<string, string> = {
  BTNU: "btnU",
  BTNC: "btnC",
  BTND: "btnD",
  BTNL: "btnL",
  BTNR: "btnR",
  RESET: "btnReset",
};

// ── Hook ────────────────────────────────────────────────────────────

export function useModelController() {
  const { status, boardState, logs, start, sendInput, stop } =
    useSimulationSession();

  /**
   * Handle button press on the 3D board.
   * Maps Basys3 button labels to simulation signals.
   */
  const handleButtonPress = useCallback(
    (label: string) => {
      const signal = BUTTON_SIGNAL_MAP[label];
      if (signal) {
        sendInput(signal, 1); // Press = 1 (active high)
      }
    },
    [sendInput]
  );

  /**
   * Handle button release on the 3D board.
   */
  const handleButtonRelease = useCallback(
    (label: string) => {
      const signal = BUTTON_SIGNAL_MAP[label];
      if (signal) {
        sendInput(signal, 0); // Release = 0
      }
    },
    [sendInput]
  );

  /**
   * Toggle a switch on the Basys3 board.
   * Reads current state and flips it.
   */
  const handleSwitchToggle = useCallback(
    (index: number) => {
      const currentVal = boardState.sw[index] ?? 0;
      sendInput(`sw[${index}]`, currentVal ? 0 : 1);
    },
    [sendInput, boardState.sw]
  );

  /**
   * Program the board = start an interactive simulation session.
   */
  const programBoard = useCallback(
    (sources: { name: string; content: string }[], topModule: string) => {
      start(sources, topModule);
    },
    [start]
  );

  return {
    simStatus: status,
    boardState,
    simLogs: logs,
    programBoard,
    stopSimulation: stop,
    handleButtonPress,
    handleButtonRelease,
    handleSwitchToggle,
  };
}
