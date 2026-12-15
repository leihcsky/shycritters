import { buildCalibration, type CalibrationResult, type VolumeCalibration } from "./calibration";
import { createMicrophoneVolumeSource, type MicrophoneVolumeSource } from "./microphone";

export type CalibrationPhase = "idle" | "quiet" | "talk" | "done" | "cancelled" | "error";

export interface CalibrationSessionOptions {
  quietMs?: number;
  talkMs?: number;
  timeoutMs?: number;
  onPhase?: (phase: CalibrationPhase, message: string) => void;
}

/**
 * Exclusive mic calibration — caller must stop the classroom engine first
 * so a second getUserMedia stream is never opened in parallel.
 */
export class CalibrationSession {
  private mic: MicrophoneVolumeSource | null = null;
  private cancelled = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private unsub: (() => void) | null = null;

  cancel(): void {
    this.cancelled = true;
    this.cleanup();
  }

  private cleanup(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.unsub?.();
    this.unsub = null;
    this.mic?.stop();
    this.mic = null;
  }

  async run(options: CalibrationSessionOptions = {}): Promise<CalibrationResult> {
    const quietMs = options.quietMs ?? 5000;
    const talkMs = options.talkMs ?? 5000;
    const timeoutMs = options.timeoutMs ?? quietMs + talkMs + 5000;
    this.cancelled = false;
    this.cleanup();

    const backgroundDbfs: number[] = [];
    const speechDbfs: number[] = [];

    this.mic = createMicrophoneVolumeSource({
      onError: (e) => options.onPhase?.("error", e.message),
    });

    try {
      options.onPhase?.("quiet", "Stay quiet for 5 seconds…");
      await this.mic.start();
      if (this.cancelled) {
        this.cleanup();
        return {
          ok: false,
          reason: "too-few-samples",
          message: "Calibration cancelled.",
        };
      }

      const deviceId = this.mic.getDeviceId();
      const started = performance.now();

      await new Promise<void>((resolve, reject) => {
        this.timer = setTimeout(() => {
          reject(new Error("Calibration timed out."));
        }, timeoutMs);

        this.unsub = this.mic!.subscribe((sample) => {
          if (this.cancelled) {
            resolve();
            return;
          }
          if (sample.dbfs == null || sample.valid === false) return;
          const elapsed = performance.now() - started;
          if (elapsed < quietMs) {
            backgroundDbfs.push(sample.dbfs);
            options.onPhase?.("quiet", "Stay quiet…");
          } else if (elapsed < quietMs + talkMs) {
            speechDbfs.push(sample.dbfs);
            options.onPhase?.("talk", "Speak at a normal classroom volume…");
          } else {
            resolve();
          }
        });
      });

      if (this.cancelled) {
        this.cleanup();
        return {
          ok: false,
          reason: "too-few-samples",
          message: "Calibration cancelled.",
        };
      }

      this.cleanup();
      const result = buildCalibration({ backgroundDbfs, speechDbfs, deviceId });
      options.onPhase?.(
        result.ok ? "done" : "error",
        result.ok ? "Calibration saved." : result.message,
      );
      return result;
    } catch (err) {
      this.cleanup();
      const message = err instanceof Error ? err.message : "Calibration failed.";
      options.onPhase?.("error", message);
      return { ok: false, reason: "too-few-samples", message };
    }
  }
}

export function shouldClearCalibration(
  calibration: VolumeCalibration | null,
  deviceId: string | null,
): boolean {
  if (!calibration || !calibration.deviceId || !deviceId) return false;
  return calibration.deviceId !== deviceId;
}
