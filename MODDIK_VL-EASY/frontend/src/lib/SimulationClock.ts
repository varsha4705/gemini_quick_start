/**
 * Simulation Clock — Single Time Authority
 *
 * One clock controls all providers. Prevents desync on:
 *   Playback → Live → Playback → Seek → Resume
 *
 * Both VCD playback and VPI live subscribe to this clock.
 */

export type ClockState = "stopped" | "playing" | "paused";

export interface ClockSnapshot {
    time: number;           // Current simulation time (in time units)
    wallClockMs: number;    // Wall clock at last update
    state: ClockState;
    speed: number;          // Playback speed multiplier
    totalTime: number;      // Total timeline duration (VCD mode)
    loop: boolean;          // Whether to loop at end
}

export class SimulationClock {
    private _time = 0;
    private _state: ClockState = "stopped";
    private _speed = 1;
    private _totalTime = 0;
    private _loop = true;
    private _lastWallMs = 0;

    // Time scale: how many sim time units per 1ms of real time at 1x speed
    // Default: 1000 (= 1ms real → 1000 time units, works for 1ns timescale)
    private _timeScale = 1000;

    get time(): number { return this._time; }
    get state(): ClockState { return this._state; }
    get speed(): number { return this._speed; }
    get totalTime(): number { return this._totalTime; }

    snapshot(): ClockSnapshot {
        return {
            time: this._time,
            wallClockMs: this._lastWallMs,
            state: this._state,
            speed: this._speed,
            totalTime: this._totalTime,
            loop: this._loop,
        };
    }

    /**
     * Advance the clock by real wall-clock delta.
     * Returns the new simulation time.
     * Call this every frame from requestAnimationFrame.
     */
    tick(wallClockMs: number): number {
        if (this._state !== "playing") {
            this._lastWallMs = wallClockMs;
            return this._time;
        }

        const deltaMs = Math.min(wallClockMs - this._lastWallMs, 50); // Cap at 50ms to prevent jumps
        this._lastWallMs = wallClockMs;

        const timeAdvance = deltaMs * this._speed * this._timeScale;
        this._time += timeAdvance;

        // Handle end of timeline
        if (this._totalTime > 0 && this._time >= this._totalTime) {
            if (this._loop) {
                this._time = this._time % this._totalTime;
            } else {
                this._time = this._totalTime;
                this._state = "paused";
            }
        }

        return this._time;
    }

    // ── Controls ────────────────────────────────────────────────────

    play(): void {
        this._state = "playing";
        this._lastWallMs = performance.now();
    }

    pause(): void {
        this._state = "paused";
    }

    stop(): void {
        this._state = "stopped";
        this._time = 0;
    }

    seek(time: number): void {
        this._time = Math.max(0, Math.min(time, this._totalTime || Infinity));
    }

    setSpeed(speed: number): void {
        this._speed = Math.max(0.1, Math.min(speed, 100));
    }

    setTotalTime(total: number): void {
        this._totalTime = total;
    }

    setTimeScale(scale: number): void {
        this._timeScale = scale;
    }

    setLoop(loop: boolean): void {
        this._loop = loop;
    }

    /**
     * Reset for provider switch — prevents desync.
     * Call between stop() and new provider start().
     */
    reset(): void {
        this._time = 0;
        this._state = "stopped";
        this._lastWallMs = 0;
    }
}
