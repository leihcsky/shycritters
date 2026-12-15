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

export interface OverThresholdConfig {
  /** Mild over-threshold duration before trigger (ms) */
  mildMs: number;
  /** Clear over (+20 units above partner) duration (ms) */
  clearMs: number;
  clearDelta: number;
  /** Below threshold by this amount to start recovery */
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
  | { type: "skip-accumulate"; reason: "over-threshold" };

/**
 * Pure policy evaluator for one sample tick.
 * Over-threshold samples never accumulate, even before hide triggers.
 */
export function evaluateNoiseTick(input: {
  smoothed: number;
  thresholds: VolumeThresholds;
  config?: OverThresholdConfig;
  /** ms already spent continuously over partner */
  overElapsedMs: number;
  /** ms already spent continuously in recover band */
  recoverElapsedMs: number;
  currentlyLoud: boolean;
  dtMs: number;
}): { events: PolicyEvent[]; overElapsedMs: number; recoverElapsedMs: number } {
  const config = input.config ?? DEFAULT_OVER_CONFIG;
  const partner = input.thresholds.partner;
  const events: PolicyEvent[] = [];
  let overElapsedMs = input.overElapsedMs;
  let recoverElapsedMs = input.recoverElapsedMs;

  const over = input.smoothed > partner;
  const clearOver = input.smoothed >= partner + config.clearDelta;
  const inRecoverBand =
    input.currentlyLoud && input.smoothed <= partner - config.recoverDelta;

  if (over) {
    overElapsedMs += input.dtMs;
    recoverElapsedMs = 0;
    events.push({ type: "skip-accumulate", reason: "over-threshold" });

    const mildHit = !clearOver && overElapsedMs >= config.mildMs;
    const clearHit = clearOver && overElapsedMs >= config.clearMs;
    if (!input.currentlyLoud && (mildHit || clearHit)) {
      events.push({
        type: "over-triggered",
        at: overElapsedMs,
        clear: clearHit,
      });
    }
  } else if (inRecoverBand) {
    overElapsedMs = 0;
    recoverElapsedMs += input.dtMs;
    if (recoverElapsedMs >= config.recoverMs) {
      events.push({ type: "recovered", at: recoverElapsedMs });
      recoverElapsedMs = 0;
    }
  } else {
    overElapsedMs = 0;
    recoverElapsedMs = 0;
    events.push({ type: "accumulate", effectiveMs: input.dtMs });
  }

  return { events, overElapsedMs, recoverElapsedMs };
}
