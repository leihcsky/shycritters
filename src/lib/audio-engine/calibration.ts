/**
 * Optional classroom calibration: 5s background + 5s normal speech.
 * Maps observed dBFS percentiles onto the relative 0–100 scale.
 * Not real dB SPL.
 */

export interface VolumeCalibration {
  version: 1;
  floorDbfs: number;
  ceilingDbfs: number;
  capturedAt: string;
  /** Cleared when the input device changes */
  deviceId: string | null;
  backgroundP90: number;
  speechP50: number;
}

export interface CalibrationSampleSet {
  /** dBFS samples during quiet background */
  backgroundDbfs: number[];
  /** dBFS samples during normal talking */
  speechDbfs: number[];
  deviceId: string | null;
}

export type CalibrationResult =
  | { ok: true; calibration: VolumeCalibration }
  | {
      ok: false;
      reason: "insufficient-contrast" | "clipping" | "too-few-samples";
      message: string;
    };

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return Number.NaN;
  const idx = Math.min(sorted.length - 1, Math.max(0, (p / 100) * (sorted.length - 1)));
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo]!;
  const t = idx - lo;
  return sorted[lo]! * (1 - t) + sorted[hi]! * t;
}

export function buildCalibration(input: CalibrationSampleSet): CalibrationResult {
  if (input.backgroundDbfs.length < 20 || input.speechDbfs.length < 20) {
    return {
      ok: false,
      reason: "too-few-samples",
      message: "Need about 5 seconds of samples for each stage. Please retry.",
    };
  }

  const bg = [...input.backgroundDbfs].sort((a, b) => a - b);
  const sp = [...input.speechDbfs].sort((a, b) => a - b);
  const backgroundP90 = percentile(bg, 90);
  const speechP50 = percentile(sp, 50);
  const speechP95 = percentile(sp, 95);

  if (speechP95 > -1) {
    return {
      ok: false,
      reason: "clipping",
      message: "Signal looks clipped. Move farther from the mic or speak softer, then retry.",
    };
  }

  const contrast = speechP50 - backgroundP90;
  if (!(contrast >= 6)) {
    return {
      ok: false,
      reason: "insufficient-contrast",
      message:
        "Background and speech are too similar. Retry in a quieter room, or speak a bit louder.",
    };
  }

  // Map background high → ~15 relative, typical speech mid → ~55
  const floorDbfs = backgroundP90 - 2;
  const ceilingDbfs = speechP50 + 12;

  return {
    ok: true,
    calibration: {
      version: 1,
      floorDbfs,
      ceilingDbfs,
      capturedAt: new Date().toISOString(),
      deviceId: input.deviceId,
      backgroundP90,
      speechP50,
    },
  };
}

export function calibrationMatchesDevice(
  calibration: VolumeCalibration | null | undefined,
  deviceId: string | null,
): boolean {
  if (!calibration) return false;
  if (!calibration.deviceId || !deviceId) return true;
  return calibration.deviceId === deviceId;
}
