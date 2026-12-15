import { smoothRelative, type VolumeSample } from "./volume-math";

export type SimulatedVolumePattern =
  | "silent"
  | "quiet"
  | "partner"
  | "spike"
  | "jitter"
  | "sustained-loud"
  | "recovering";

export interface SimulatorOptions {
  pattern: SimulatedVolumePattern;
  /** Sample interval ms (default 100) */
  intervalMs?: number;
  /** Starting smoothed value */
  initialSmoothed?: number;
  /** Optional deterministic RNG [0,1) */
  random?: () => number;
}

const PATTERN_BASE: Record<SimulatedVolumePattern, number> = {
  silent: 5,
  quiet: 20,
  partner: 45,
  spike: 20,
  jitter: 35,
  "sustained-loud": 85,
  recovering: 55,
};

/**
 * Produce a finite sequence of simulated volume samples for tests & Dev UI.
 * Does not touch the microphone.
 */
export function generateSimulatedSamples(
  count: number,
  options: SimulatorOptions,
): VolumeSample[] {
  const intervalMs = options.intervalMs ?? 100;
  const random = options.random ?? Math.random;
  let smoothed = options.initialSmoothed ?? PATTERN_BASE[options.pattern];
  const samples: VolumeSample[] = [];

  for (let i = 0; i < count; i++) {
    const t = i * intervalMs;
    let relative = PATTERN_BASE[options.pattern];

    switch (options.pattern) {
      case "spike":
        relative = i === Math.floor(count / 2) ? 95 : 18 + random() * 6;
        break;
      case "jitter":
        relative = 30 + (random() - 0.5) * 40;
        break;
      case "sustained-loud":
        relative = 80 + random() * 15;
        break;
      case "recovering":
        relative = Math.max(10, 70 - i * (60 / Math.max(count - 1, 1)));
        break;
      case "silent":
      case "quiet":
      case "partner":
        relative = PATTERN_BASE[options.pattern] + (random() - 0.5) * 4;
        break;
    }

    relative = clamp(relative, 0, 100);
    smoothed = smoothRelative(smoothed, relative);
    samples.push({ t, relative, smoothed });
  }

  return samples;
}

/**
 * Push-style simulator used by the classroom Dev panel.
 */
export class VolumeSimulator {
  private smoothed: number;
  private t = 0;
  private pattern: SimulatedVolumePattern;
  private readonly random: () => number;
  private readonly intervalMs: number;
  private manualOverride: number | null = null;

  constructor(options: SimulatorOptions = { pattern: "quiet" }) {
    this.pattern = options.pattern;
    this.smoothed = options.initialSmoothed ?? PATTERN_BASE[options.pattern];
    this.random = options.random ?? Math.random;
    this.intervalMs = options.intervalMs ?? 100;
  }

  setPattern(pattern: SimulatedVolumePattern): void {
    this.pattern = pattern;
    this.manualOverride = null;
  }

  /** Teacher/dev drag control: set absolute relative volume 0–100 */
  setManualLevel(level: number): void {
    this.manualOverride = clamp(level, 0, 100);
  }

  clearManualLevel(): void {
    this.manualOverride = null;
  }

  tick(): VolumeSample {
    const batch = generateSimulatedSamples(1, {
      pattern: this.pattern,
      intervalMs: this.intervalMs,
      initialSmoothed: this.smoothed,
      random: this.random,
    });
    const sample = batch[0]!;
    const relative =
      this.manualOverride !== null ? this.manualOverride : sample.relative;
    this.smoothed = smoothRelative(this.smoothed, relative);
    const out: VolumeSample = {
      t: this.t,
      relative,
      smoothed: this.smoothed,
    };
    this.t += this.intervalMs;
    return out;
  }

  getSmoothed(): number {
    return this.smoothed;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
