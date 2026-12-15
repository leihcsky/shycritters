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
  /** Continuous over-limit duration (includes clear-over) before mild trigger */
  mildMs: number;
  /** Continuous clear-over (+20) duration before clear trigger */
  clearMs: number;
  clearDelta: number;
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
 * Mild timer accumulates all continuous time above the comfort limit
 * (including clear-over). Clear timer only accumulates continuous clear-over.
 * Either threshold may fire feedback.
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

  if (over) {
    mildOverElapsedMs += input.dtMs;
    if (clearOver) {
      clearOverElapsedMs += input.dtMs;
    } else {
      clearOverElapsedMs = 0;
    }
    recoverElapsedMs = 0;
    events.push({ type: "skip-accumulate", reason: "over-threshold" });

    if (!input.currentlyLoud) {
      if (clearOverElapsedMs >= config.clearMs) {
        events.push({
          type: "over-triggered",
          at: clearOverElapsedMs,
          clear: true,
        });
      } else if (mildOverElapsedMs >= config.mildMs) {
        events.push({
          type: "over-triggered",
          at: mildOverElapsedMs,
          clear: false,
        });
      }
    }
  } else if (inRecoverBand) {
    mildOverElapsedMs = 0;
    clearOverElapsedMs = 0;
    recoverElapsedMs += input.dtMs;
    events.push({ type: "accumulate", effectiveMs: input.dtMs });
    if (recoverElapsedMs >= config.recoverMs) {
      events.push({ type: "recovered", at: recoverElapsedMs });
      recoverElapsedMs = 0;
    }
  } else if (input.currentlyLoud) {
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
