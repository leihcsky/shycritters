/**
 * Pure volume math — RMS → dBFS → relative 0–100.
 * Values are NOT claimed as real dB SPL.
 */

const EPS = 1e-12;

/**
 * Uncalibrated classroom-mic defaults.
 * Tighter than a full-scale −60…−10 span so soft speech moves the meter
 * (laptop mics often sit around −45…−25 dBFS in a quiet room).
 * Optional calibration still remaps from observed background/speech.
 */
export const DEFAULT_FLOOR_DBFS = -52;
export const DEFAULT_CEILING_DBFS = -16;

/** Convert linear RMS amplitude (0–1-ish) to dBFS. */
export function rmsToDbfs(rms: number): number {
  const safe = Math.max(rms, EPS);
  return 20 * Math.log10(safe);
}

/**
 * Map dBFS into a relative classroom volume scale 0–100.
 * Defaults tuned for classroom mics; calibration can remap.
 */
export function dbfsToRelative(
  dbfs: number,
  floorDbfs = DEFAULT_FLOOR_DBFS,
  ceilingDbfs = DEFAULT_CEILING_DBFS,
): number {
  if (dbfs <= floorDbfs) return 0;
  if (dbfs >= ceilingDbfs) return 100;
  return ((dbfs - floorDbfs) / (ceilingDbfs - floorDbfs)) * 100;
}

export function rmsToRelative(rms: number): number {
  return dbfsToRelative(rmsToDbfs(rms));
}

/** Exponential moving average (~200ms feel at 100ms sample rate). */
export function smoothRelative(
  previous: number,
  sample: number,
  alpha = 0.55,
): number {
  return previous * (1 - alpha) + sample * alpha;
}

export interface VolumeSample {
  /** Monotonic ms from session clock (source-local counter) */
  t: number;
  /** Relative 0–100 after mapping */
  relative: number;
  /** Smoothed relative */
  smoothed: number;
  /** Optional raw dBFS before relative mapping (mic path) */
  dbfs?: number;
  /** performance.now() when the sample was produced */
  monoMs?: number;
  /** False when context suspended / disconnected / otherwise unusable */
  valid?: boolean;
}
