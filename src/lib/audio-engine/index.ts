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
export * from "./microphone";

/**
 * Orchestrator around a VolumeSource with start-generation guards.
 * stop() during an in-flight start() cancels the pending source.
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
    this.stop();
    this.source = source;
    this._status = "idle";
  }

  async start(): Promise<void> {
    const gen = ++this.startGeneration;
    this.stopSourceOnly();
    this._status = "requesting";
    try {
      await this.source.start();
      if (gen !== this.startGeneration) {
        this.source.stop();
        return;
      }
      this.unsub = this.source.subscribe((sample) => {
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
    this.stopSourceOnly();
    this._status = "stopped";
  }

  private stopSourceOnly(): void {
    this.unsub?.();
    this.unsub = null;
    this.source.stop();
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
): VolumeSource & { simulator: VolumeSimulator } {
  let timer: ReturnType<typeof setInterval> | null = null;
  let level: number | null = null;
  let startGeneration = 0;
  const listeners = new Set<(sample: VolumeSample) => void>();

  const source: VolumeSource & { simulator: VolumeSimulator } = {
    kind: "simulated",
    simulator,
    async start() {
      const gen = ++startGeneration;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      // Allow stop() during a microtask between await boundaries in tests.
      await Promise.resolve();
      if (gen !== startGeneration) return;
      timer = setInterval(() => {
        const sample = simulator.tick();
        level = sample.smoothed;
        for (const listener of listeners) listener(sample);
      }, 100);
    },
    stop() {
      startGeneration += 1;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      level = null;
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
