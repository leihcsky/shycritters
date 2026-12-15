import type { VolumeSample } from "./volume-math";

/** Max age for a sample to count toward Discovery / noise policy. */
export const SAMPLE_MAX_AGE_MS = 300;

export type SampleInvalidReason =
  | "no-sample"
  | "expired"
  | "marked-invalid"
  | "hidden"
  | "paused";

export interface SampleFreshness {
  valid: boolean;
  reason?: SampleInvalidReason;
  ageMs: number | null;
}

/**
 * Gameplay may only use a sample that arrived recently and is marked valid.
 * Stale / missing samples must not reuse the last good level for accumulation.
 */
export function evaluateSampleFreshness(input: {
  sample: VolumeSample | null;
  nowMonoMs: number;
  maxAgeMs?: number;
  documentHidden?: boolean;
  sessionPaused?: boolean;
}): SampleFreshness {
  if (input.documentHidden) {
    return { valid: false, reason: "hidden", ageMs: null };
  }
  if (input.sessionPaused) {
    return { valid: false, reason: "paused", ageMs: null };
  }
  if (!input.sample) {
    return { valid: false, reason: "no-sample", ageMs: null };
  }
  if (input.sample.valid === false) {
    return { valid: false, reason: "marked-invalid", ageMs: null };
  }
  const stamped = input.sample.monoMs;
  if (stamped == null) {
    return { valid: false, reason: "no-sample", ageMs: null };
  }
  const ageMs = input.nowMonoMs - stamped;
  const maxAge = input.maxAgeMs ?? SAMPLE_MAX_AGE_MS;
  if (ageMs < 0 || ageMs > maxAge) {
    return { valid: false, reason: "expired", ageMs };
  }
  return { valid: true, ageMs };
}
