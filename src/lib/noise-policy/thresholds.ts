import type { VolumeThresholds } from "@/lib/types";

export type NoiseBand = "silent" | "independent" | "partner" | "over";

export function classifyBand(
  smoothedRelative: number,
  thresholds: VolumeThresholds,
): NoiseBand {
  if (smoothedRelative <= thresholds.silent) return "silent";
  if (smoothedRelative <= thresholds.independent) return "independent";
  if (smoothedRelative <= thresholds.partner) return "partner";
  return "over";
}

/** Active over-limit used by classroom activity mode (the "comfort ceiling"). */
export function activityLimit(thresholds: VolumeThresholds): number {
  return thresholds.partner;
}

export interface OverThresholdConfig {
  /** Mild over-threshold continuous duration before trigger (ms) */
  mildMs: number;
  /** Clear over (+20 units) continuous duration before trigger (ms) */
  clearMs: number;
  clearDelta: number;
  /** Below limit by this amount to start recovery */
  recoverDelta: number;
  recoverMs: number;
}

export const DEFAULT_OVER_CONFIG: OverThresholdConfig = {
  mildMs: 3000,
  clearMs: 1000,
  clearDelta: 20,
  recoverDelta: 5,
  recoverMs: 2000,
};

export type PolicyEvent =
  | { type: "over-triggered"; at: number; clear: boolean }
  | { type: "recovered"; at: number }
  | { type: "accumulate"; effectiveMs: number }
  | { type: "skip-accumulate"; reason: "over-threshold" | "recovering-wait" };

/**
 * Pure policy evaluator for one sample tick.
 *
 * Mild and clear over-threshold durations are tracked separately so a brief
 * clear spike after mild noise cannot inherit the mild timer.
 *
 * Over-threshold samples never accumulate Discovery time (even before hide).
 * While recovering (below limit-5 but not yet recovered), samples DO accumulate —
 * the room is already in a comfortable band; we only wait to clear the loud UI.
 */
export function evaluateNoiseTick(input: {
  smoothed: number;
  thresholds: VolumeThresholds;
  config?: OverThresholdConfig;
  mildOverElapsedMs: number;
  clearOverElapsedMs: number;
  recoverElapsedMs: number;
  currentlyLoud: boolean;
  dtMs: number;
}): {
  events: PolicyEvent[];
  mildOverElapsedMs: number;
  clearOverElapsedMs: number;
  recoverElapsedMs: number;
} {
  const config = input.config ?? DEFAULT_OVER_CONFIG;
  const limit = activityLimit(input.thresholds);
  const events: PolicyEvent[] = [];
  let mildOverElapsedMs = input.mildOverElapsedMs;
  let clearOverElapsedMs = input.clearOverElapsedMs;
  let recoverElapsedMs = input.recoverElapsedMs;

  const over = input.smoothed > limit;
  const clearOver = input.smoothed >= limit + config.clearDelta;
  const inRecoverBand =
    input.currentlyLoud && input.smoothed <= limit - config.recoverDelta;

  if (clearOver) {
    clearOverElapsedMs += input.dtMs;
    // Clear is also over — do not advance mild as a substitute for clear continuity.
    mildOverElapsedMs = 0;
    recoverElapsedMs = 0;
    events.push({ type: "skip-accumulate", reason: "over-threshold" });
    if (!input.currentlyLoud && clearOverElapsedMs >= config.clearMs) {
      events.push({
        type: "over-triggered",
        at: clearOverElapsedMs,
        clear: true,
      });
    }
  } else if (over) {
    mildOverElapsedMs += input.dtMs;
    clearOverElapsedMs = 0;
    recoverElapsedMs = 0;
    events.push({ type: "skip-accumulate", reason: "over-threshold" });
    if (!input.currentlyLoud && mildOverElapsedMs >= config.mildMs) {
      events.push({
        type: "over-triggered",
        at: mildOverElapsedMs,
        clear: false,
      });
    }
  } else if (inRecoverBand) {
    mildOverElapsedMs = 0;
    clearOverElapsedMs = 0;
    recoverElapsedMs += input.dtMs;
    // Comfortable band during recovery wait — Discovery time accumulates.
    events.push({ type: "accumulate", effectiveMs: input.dtMs });
    if (recoverElapsedMs >= config.recoverMs) {
      events.push({ type: "recovered", at: recoverElapsedMs });
      recoverElapsedMs = 0;
    }
  } else if (input.currentlyLoud) {
    // Loud UI active but level not yet in recover band (between limit-5 and limit).
    mildOverElapsedMs = 0;
    clearOverElapsedMs = 0;
    recoverElapsedMs = 0;
    events.push({ type: "skip-accumulate", reason: "recovering-wait" });
  } else {
    mildOverElapsedMs = 0;
    clearOverElapsedMs = 0;
    recoverElapsedMs = 0;
    events.push({ type: "accumulate", effectiveMs: input.dtMs });
  }

  return {
    events,
    mildOverElapsedMs,
    clearOverElapsedMs,
    recoverElapsedMs,
  };
}
