import type { VolumeSample } from "./volume-math";

export type AudioEngineStatus =
  | "idle"
  | "requesting"
  | "running"
  | "suspended"
  | "error"
  | "stopped";

export type VolumeSourceKind = "microphone" | "simulated";

export interface VolumeSource {
  readonly kind: VolumeSourceKind;
  start(): Promise<void>;
  stop(): void;
  /** Latest smoothed relative volume 0–100, or null if not running */
  getLevel(): number | null;
  subscribe(listener: (sample: VolumeSample) => void): () => void;
}

export interface AudioEngineError {
  code:
    | "permission-denied"
    | "no-device"
    | "disconnected"
    | "context-suspended"
    | "unknown";
  message: string;
}

/**
 * Phase 0B: contract only. Live getUserMedia implementation is Phase 1.
 */
export interface AudioEngine {
  readonly status: AudioEngineStatus;
  readonly sourceKind: VolumeSourceKind;
  setSource(source: VolumeSource): void;
  start(): Promise<void>;
  stop(): void;
  getLevel(): number | null;
  subscribe(listener: (sample: VolumeSample) => void): () => void;
}
