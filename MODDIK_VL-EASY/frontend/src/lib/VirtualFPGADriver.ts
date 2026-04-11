/**
 * Virtual FPGA Driver Layer
 *
 * Sits between raw signal providers and the 3D board renderer.
 * ALL hardware logic lives here — the board becomes a pure renderer.
 *
 *   SignalProvider (raw)
 *         ↓
 *   VirtualFPGADriver
 *     ├─ active-low inversion
 *     ├─ 7-seg multiplex persistence
 *     ├─ undefined/X/Z → deterministic OFF
 *     ├─ clock normalization
 *     └─ input latency model
 *         ↓
 *   BoardRenderState (clean)
 *         ↓
 *   Basys3Board (pure renderer)
 */

// ── Types ───────────────────────────────────────────────────────────

/**
 * Raw signals from the signal provider — unprocessed FPGA pin voltages.
 * May contain X/Z, undefined, or active-low values.
 */
export interface RawSignalState {
    led: number[];      // raw led[15:0]
    sw: number[];       // raw sw[15:0]
    btn: number[];      // raw btn[5:0]
    seg: number;        // raw seg[6:0] (potentially active-low)
    an: number;         // raw an[3:0] (active-low on Basys3)
    time: number;       // simulation time
}

/**
 * Clean render state — consumed by the 3D board.
 * All logic resolved, all inversions applied, persistence cached.
 * Board components do ZERO logic — just render these values.
 */
export interface BoardRenderState {
    /** 16 LEDs: true = glowing, false = dark */
    leds: boolean[];
    /** 16 switches: true = ON position */
    switches: boolean[];
    /** 4 digits of 7-seg display, each is 7 booleans [a,b,c,d,e,f,g] */
    digits: boolean[][];
    /** 4 anode active states (true = digit visible) */
    digitActive: boolean[];
    /** Optional decoded digit hint per position (educational) */
    digitHint: (string | null)[];
    /** Simulation time in ns */
    time: number;
    /** Simulation is ticking */
    clockRunning: boolean;
}

// ── Constants ───────────────────────────────────────────────────────

const NUM_LEDS = 16;
const NUM_SWITCHES = 16;
const NUM_DIGITS = 4;
const NUM_SEGMENTS = 7;

/** Persistence window in ms — how long a digit stays visible after its anode deactivates */
const PERSISTENCE_WINDOW_MS = 4;

/** Digit decode table: segment pattern → digit character */
const SEG_PATTERN_TO_DIGIT: Record<number, string> = {
    0b1111110: "0",
    0b0110000: "1",
    0b1101101: "2",
    0b1111001: "3",
    0b0110011: "4",
    0b1011011: "5",
    0b1011111: "6",
    0b1110000: "7",
    0b1111111: "8",
    0b1111011: "9",
    0b1110111: "A",
    0b0011111: "b",
    0b1001110: "C",
    0b0111101: "d",
    0b1001111: "E",
    0b1000111: "F",
};

// ── Driver Class ────────────────────────────────────────────────────

export class VirtualFPGADriver {
    // Persistent digit cache — survives multiplex cycling
    private digitCache: boolean[][] = Array.from({ length: NUM_DIGITS }, () =>
        new Array(NUM_SEGMENTS).fill(false)
    );
    private digitTimestamps: number[] = new Array(NUM_DIGITS).fill(0);
    private digitHintCache: (string | null)[] = new Array(NUM_DIGITS).fill(null);

    // Last known good state for X/Z recovery
    private lastLeds: boolean[] = new Array(NUM_LEDS).fill(false);
    private lastSwitches: boolean[] = new Array(NUM_SWITCHES).fill(false);

    // Clock state
    private clockRunning = false;
    private lastUpdateTime = 0;

    /**
     * Process raw FPGA signals → clean render state.
     * This is the ONLY entry point. Called every frame.
     */
    update(raw: RawSignalState, wallClockMs: number): BoardRenderState {
        this.lastUpdateTime = wallClockMs;
        this.clockRunning = raw.time > 0;

        return {
            leds: this.processLeds(raw.led),
            switches: this.processSwitches(raw.sw),
            digits: this.processSevenSeg(raw.seg, raw.an, wallClockMs),
            digitActive: this.getDigitActive(wallClockMs),
            digitHint: [...this.digitHintCache],
            time: raw.time,
            clockRunning: this.clockRunning,
        };
    }

    /** Reset all state — call on provider switch */
    reset(): void {
        this.digitCache = Array.from({ length: NUM_DIGITS }, () =>
            new Array(NUM_SEGMENTS).fill(false)
        );
        this.digitTimestamps = new Array(NUM_DIGITS).fill(0);
        this.digitHintCache = new Array(NUM_DIGITS).fill(null);
        this.lastLeds = new Array(NUM_LEDS).fill(false);
        this.lastSwitches = new Array(NUM_SWITCHES).fill(false);
        this.clockRunning = false;
        this.lastUpdateTime = 0;
    }

    // ── LED Processing ──────────────────────────────────────────────

    private processLeds(raw: number[]): boolean[] {
        const result = new Array(NUM_LEDS).fill(false);
        for (let i = 0; i < NUM_LEDS; i++) {
            const val = raw[i];
            if (val === undefined || val === null) {
                // P6: undefined → last known state (OFF if never seen)
                result[i] = this.lastLeds[i];
            } else if (val === 1) {
                result[i] = true;
            } else {
                result[i] = false;
            }
        }
        this.lastLeds = result;
        return result;
    }

    // ── Switch Processing ───────────────────────────────────────────

    private processSwitches(raw: number[]): boolean[] {
        const result = new Array(NUM_SWITCHES).fill(false);
        for (let i = 0; i < NUM_SWITCHES; i++) {
            const val = raw[i];
            if (val === undefined || val === null) {
                result[i] = this.lastSwitches[i];
            } else {
                result[i] = val === 1;
            }
        }
        this.lastSwitches = result;
        return result;
    }

    // ── 7-Segment Processing (P1 + P2) ─────────────────────────────

    /**
     * Process seg[6:0] and an[3:0] with persistence.
     *
     * Basys3 multiplexing: FPGA rapidly cycles through anodes,
     * showing one digit at a time. The driver caches each digit's
     * segment state when its anode becomes active, then keeps
     * rendering it even after the anode deactivates (persistence).
     *
     * This prevents flicker in student designs that properly multiplex.
     */
    private processSevenSeg(
        rawSeg: number,
        rawAn: number,
        wallClockMs: number
    ): boolean[][] {
        // P1: Basys3 an[3:0] is active-low → invert
        const anActive = (~rawAn) & 0x0f;

        // Basys3 seg[6:0] is active-low — students write active-low patterns.
        // Auto-detect: if the raw pattern matches a known active-high digit, use it as-is.
        // Otherwise invert (assume active-low, the Basys3 default).
        const rawPattern = rawSeg & 0x7f;
        const invPattern = (~rawSeg) & 0x7f;
        const isActiveHigh = rawPattern in SEG_PATTERN_TO_DIGIT;
        const segValue = isActiveHigh ? rawPattern : invPattern;

        // Extract segment bits in renderer order [a,b,c,d,e,f,g].
        // Basys3 Verilog convention: seg[6]=a, seg[5]=b, ... seg[0]=g
        // So bit 6 → index 0 (a), bit 5 → index 1 (b), etc.
        const segBits: boolean[] = [];
        for (let i = 0; i < NUM_SEGMENTS; i++) {
            segBits.push(!!(segValue & (1 << (6 - i))));
        }

        // P2: For each active anode, cache the current segment pattern
        for (let d = 0; d < NUM_DIGITS; d++) {
            if (anActive & (1 << d)) {
                // This digit is currently being driven
                this.digitCache[d] = [...segBits];
                this.digitTimestamps[d] = wallClockMs;

                // Educational hint: try to decode
                this.digitHintCache[d] = SEG_PATTERN_TO_DIGIT[segValue] ?? null;
            }
        }

        // Return cached digits (includes persistence from previous cycles)
        return this.digitCache.map((d) => [...d]);
    }

    /**
     * Determine which digits should be visible based on persistence.
     * A digit stays visible for PERSISTENCE_WINDOW_MS after its anode
     * was last active — simulating human eye persistence.
     */
    private getDigitActive(wallClockMs: number): boolean[] {
        return this.digitTimestamps.map((ts) => {
            if (ts === 0) return false; // Never activated
            const age = wallClockMs - ts;
            return age < PERSISTENCE_WINDOW_MS;
        });
    }
}
