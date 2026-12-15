/**
 * Monotonic session clock helpers.
 * Background / sleep gaps must not backfill effective time.
 */

export interface ClockSnapshot {
  /** performance.now()-style ms */
  monoMs: number;
  /** Wall ISO for display/persistence only */
  wallIso: string;
}

export function nowSnapshot(nowMono = performanceNow(), wall = new Date()): ClockSnapshot {
  return {
    monoMs: nowMono,
    wallIso: wall.toISOString(),
  };
}

export function performanceNow(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

/**
 * Clamp a frame delta so tab-throttle / sleep wakes do not dump large accruals.
 */
export function clampDeltaMs(rawDeltaMs: number, maxMs = 250): number {
  if (!Number.isFinite(rawDeltaMs) || rawDeltaMs < 0) return 0;
  return Math.min(rawDeltaMs, maxMs);
}
