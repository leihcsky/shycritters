import { buildCalibration, type CalibrationResult, type VolumeCalibration } from "./calibration";
import { createMicrophoneVolumeSource, type MicrophoneVolumeSource } from "./microphone";

export type CalibrationPhase = "idle" | "quiet" | "talk" | "done" | "cancelled" | "error";

export interface CalibrationSessionOptions {
  quietMs?: number;
  talkMs?: number;
  /** Covers mic permission wait + sampling */
  timeoutMs?: number;
  onPhase?: (phase: CalibrationPhase, message: string) => void;
}

/**
 * Exclusive mic calibration. cancel() always settles the in-flight run() Promise.
 * Timeout includes getUserMedia authorization; late grants are stopped via mic.stop().
 */
export class CalibrationSession {
  private mic: MicrophoneVolumeSource | null = null;
  private cancelled = false;
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private unsub: (() => void) | null = null;
  /** Settles the current wait (auth or sampling). */
  private settle: ((result: CalibrationResult) => void) | null = null;

  cancel(): void {
    this.cancelled = true;
    const settle = this.settle;
    this.settle = null;
    this.cleanup();
    settle?.({
      ok: false,
      reason: "too-few-samples",
      message: "Calibration cancelled.",
    });
  }

  private cleanup(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.unsub?.();
    this.unsub = null;
    this.mic?.stop();
    this.mic = null;
  }

  private fail(message: string): CalibrationResult {
    return { ok: false, reason: "too-few-samples", message };
  }

  async run(options: CalibrationSessionOptions = {}): Promise<CalibrationResult> {
    const quietMs = options.quietMs ?? 5000;
    const talkMs = options.talkMs ?? 5000;
    const timeoutMs = options.timeoutMs ?? quietMs + talkMs + 5000;
    this.cancelled = false;
    this.cleanup();
    this.settle = null;

    const backgroundDbfs: number[] = [];
    const speechDbfs: number[] = [];

    this.mic = createMicrophoneVolumeSource({
      onError: (e) => {
        options.onPhase?.("error", e.message);
        const settle = this.settle;
        this.settle = null;
        this.cleanup();
        settle?.(this.fail(e.message));
      },
    });

    return new Promise<CalibrationResult>((resolve) => {
      this.settle = (result) => {
        options.onPhase?.(
          result.ok ? "done" : result.message === "Calibration cancelled." ? "cancelled" : "error",
          result.ok ? "Calibration saved." : result.message,
        );
        resolve(result);
      };

      this.timeoutId = setTimeout(() => {
        const settle = this.settle;
        this.settle = null;
        this.cleanup();
        settle?.(this.fail("Calibration timed out."));
      }, timeoutMs);

      options.onPhase?.("quiet", "Stay quiet for 5 seconds…");

      void (async () => {
        try {
          await this.mic!.start();
        } catch (err) {
          if (this.cancelled || !this.settle) return;
          const settle = this.settle;
          this.settle = null;
          this.cleanup();
          settle?.(
            this.fail(err instanceof Error ? err.message : "Calibration failed."),
          );
          return;
        }

        if (this.cancelled || !this.settle) {
          // cancel() already settled; mic.stop() releases late grant resources.
          return;
        }

        const deviceId = this.mic!.getDeviceId();
        const started = performance.now();

        this.unsub = this.mic!.subscribe((sample) => {
          if (!this.settle) return;
          if (this.cancelled) return;
          if (sample.dbfs == null || sample.valid === false) return;

          const elapsed = performance.now() - started;
          if (elapsed < quietMs) {
            backgroundDbfs.push(sample.dbfs);
            options.onPhase?.("quiet", "Stay quiet…");
            return;
          }
          if (elapsed < quietMs + talkMs) {
            speechDbfs.push(sample.dbfs);
            options.onPhase?.("talk", "Speak at a normal classroom volume…");
            return;
          }

          const settle = this.settle;
          this.settle = null;
          this.cleanup();
          const result = buildCalibration({ backgroundDbfs, speechDbfs, deviceId });
          settle?.(result);
        });
      })();
    });
  }
}

export function shouldClearCalibration(
  calibration: VolumeCalibration | null,
  deviceId: string | null,
): boolean {
  if (!calibration || !calibration.deviceId || !deviceId) return false;
  return calibration.deviceId !== deviceId;
}
