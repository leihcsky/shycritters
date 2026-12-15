import type { VolumeSample } from "./volume-math";
import type {
  AudioEngine,
  AudioEngineStatus,
  VolumeSource,
  VolumeSourceKind,
} from "./types";
import { VolumeSimulator } from "./simulate";

export * from "./volume-math";
export * from "./simulate";
export * from "./types";
export * from "./calibration";
export * from "./calibration-session";
export * from "./microphone";
export * from "./sample-freshness";

/**
 * Orchestrator around a VolumeSource with start-generation guards.
 * A cancelled start only stops the VolumeSource instance it awaited —
 * never a newer source installed via setSource().
 */
export class DefaultAudioEngine implements AudioEngine {
  private _status: AudioEngineStatus = "idle";
  private source: VolumeSource;
  private unsub: (() => void) | null = null;
  private listeners = new Set<(sample: VolumeSample) => void>();
  private startGeneration = 0;

  constructor(source?: VolumeSource) {
    this.source = source ?? createSimulatedVolumeSource();
  }

  get status(): AudioEngineStatus {
    return this._status;
  }

  get sourceKind(): VolumeSourceKind {
    return this.source.kind;
  }

  setSource(source: VolumeSource): void {
    this.startGeneration += 1;
    this.unsub?.();
    this.unsub = null;
    this.source.stop();
    this.source = source;
    this._status = "idle";
  }

  async start(): Promise<void> {
    const gen = ++this.startGeneration;
    const sourceForThisStart = this.source;
    this.unsub?.();
    this.unsub = null;
    sourceForThisStart.stop();
    this._status = "requesting";
    try {
      await sourceForThisStart.start();
      if (gen !== this.startGeneration || this.source !== sourceForThisStart) {
        sourceForThisStart.stop();
        return;
      }
      this.unsub = sourceForThisStart.subscribe((sample) => {
        for (const listener of this.listeners) listener(sample);
      });
      this._status = "running";
    } catch (err) {
      if (gen !== this.startGeneration) return;
      this._status = "error";
      throw err;
    }
  }

  stop(): void {
    this.startGeneration += 1;
    this.unsub?.();
    this.unsub = null;
    this.source.stop();
    this._status = "stopped";
  }

  getLevel(): number | null {
    return this.source.getLevel();
  }

  subscribe(listener: (sample: VolumeSample) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export function createSimulatedVolumeSource(
  simulator = new VolumeSimulator({ pattern: "quiet" }),
): VolumeSource & { simulator: VolumeSimulator; isSampleValid: () => boolean } {
  let timer: ReturnType<typeof setInterval> | null = null;
  let level: number | null = null;
  let startGeneration = 0;
  let sampleValid = false;
  const listeners = new Set<(sample: VolumeSample) => void>();

  const source: VolumeSource & {
    simulator: VolumeSimulator;
    isSampleValid: () => boolean;
  } = {
    kind: "simulated",
    simulator,
    isSampleValid() {
      return sampleValid && timer !== null;
    },
    async start() {
      const gen = ++startGeneration;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      sampleValid = false;
      level = null;
      await Promise.resolve();
      if (gen !== startGeneration) return;
      timer = setInterval(() => {
        const sample = simulator.tick();
        const stamped: VolumeSample = {
          ...sample,
          monoMs: performance.now(),
          valid: true,
        };
        level = stamped.smoothed;
        sampleValid = true;
        for (const listener of listeners) listener(stamped);
      }, 100);
    },
    stop() {
      startGeneration += 1;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      level = null;
      sampleValid = false;
    },
    getLevel() {
      return level;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  return source;
}
