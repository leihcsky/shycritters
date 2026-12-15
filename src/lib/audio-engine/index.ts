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

/**
 * Thin orchestrator around a VolumeSource.
 * Phase 0B ships the simulated source; microphone source lands in Phase 1.
 */
export class DefaultAudioEngine implements AudioEngine {
  private _status: AudioEngineStatus = "idle";
  private source: VolumeSource;
  private unsub: (() => void) | null = null;
  private listeners = new Set<(sample: VolumeSample) => void>();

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
  }

  async start(): Promise<void> {
    this._status = "requesting";
    try {
      await this.source.start();
      this.unsub = this.source.subscribe((sample) => {
        for (const listener of this.listeners) listener(sample);
      });
      this._status = "running";
    } catch (err) {
      this._status = "error";
      throw err;
    }
  }

  stop(): void {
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
): VolumeSource & { simulator: VolumeSimulator } {
  let timer: ReturnType<typeof setInterval> | null = null;
  let level: number | null = null;
  const listeners = new Set<(sample: VolumeSample) => void>();

  const source: VolumeSource & { simulator: VolumeSimulator } = {
    kind: "simulated",
    simulator,
    async start() {
      if (timer) return;
      timer = setInterval(() => {
        const sample = simulator.tick();
        level = sample.smoothed;
        for (const listener of listeners) listener(sample);
      }, 100);
    },
    stop() {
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
