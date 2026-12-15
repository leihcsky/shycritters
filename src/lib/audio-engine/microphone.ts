import type { VolumeCalibration } from "./calibration";
import { calibrationMatchesDevice } from "./calibration";
import type { AudioEngineError, VolumeSource } from "./types";
import { dbfsToRelative, rmsToDbfs, smoothRelative, type VolumeSample } from "./volume-math";

export interface MicrophoneConstraintNotes {
  requested: MediaTrackConstraints;
  applied: MediaTrackSettings | null;
}

export interface MicrophoneVolumeSource extends VolumeSource {
  kind: "microphone";
  getConstraintNotes(): MicrophoneConstraintNotes | null;
  getDeviceId(): string | null;
}

export interface CreateMicrophoneOptions {
  getCalibration?: () => VolumeCalibration | null;
  onError?: (error: AudioEngineError) => void;
  sampleIntervalMs?: number;
}

const REQUESTED_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

/**
 * Live mic → AnalyserNode RMS → relative volume.
 * Does not record, upload, or connect to speakers.
 */
export function createMicrophoneVolumeSource(
  options: CreateMicrophoneOptions = {},
): MicrophoneVolumeSource {
  const sampleIntervalMs = options.sampleIntervalMs ?? 100;
  const listeners = new Set<(sample: VolumeSample) => void>();

  let generation = 0;
  let stream: MediaStream | null = null;
  let audioContext: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let smoothed = 0;
  let level: number | null = null;
  let t = 0;
  let constraintNotes: MicrophoneConstraintNotes | null = null;
  let deviceId: string | null = null;
  let trackEndedHandler: (() => void) | null = null;

  function emitError(error: AudioEngineError): void {
    options.onError?.(error);
  }

  function releaseGraph(): void {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (trackEndedHandler && stream) {
      for (const track of stream.getTracks()) {
        track.removeEventListener("ended", trackEndedHandler);
      }
    }
    trackEndedHandler = null;
    try {
      sourceNode?.disconnect();
    } catch {
      /* ignore */
    }
    sourceNode = null;
    analyser = null;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    }
    stream = null;
    if (audioContext) {
      void audioContext.close().catch(() => undefined);
    }
    audioContext = null;
    level = null;
    constraintNotes = null;
  }

  const source: MicrophoneVolumeSource = {
    kind: "microphone",

    getConstraintNotes() {
      return constraintNotes;
    },

    getDeviceId() {
      return deviceId;
    },

    async start() {
      const myGen = ++generation;
      releaseGraph();

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        const err: AudioEngineError = {
          code: "no-device",
          message: "Microphone API is unavailable in this browser.",
        };
        emitError(err);
        throw Object.assign(new Error(err.message), { audioError: err });
      }

      let media: MediaStream;
      try {
        media = await navigator.mediaDevices.getUserMedia({
          audio: REQUESTED_CONSTRAINTS,
          video: false,
        });
      } catch (cause) {
        if (myGen !== generation) return;
        const name = cause instanceof DOMException ? cause.name : "";
        const err: AudioEngineError = {
          code:
            name === "NotAllowedError" || name === "SecurityError"
              ? "permission-denied"
              : name === "NotFoundError" || name === "DevicesNotFoundError"
                ? "no-device"
                : "unknown",
          message:
            name === "NotAllowedError"
              ? "Microphone permission denied."
              : name === "NotFoundError"
                ? "No microphone device found."
                : "Could not open the microphone.",
        };
        emitError(err);
        throw Object.assign(new Error(err.message), { audioError: err, cause });
      }

      if (myGen !== generation) {
        for (const track of media.getTracks()) track.stop();
        return;
      }

      stream = media;
      const track = media.getAudioTracks()[0] ?? null;
      deviceId = track?.getSettings().deviceId ?? null;
      constraintNotes = {
        requested: REQUESTED_CONSTRAINTS,
        applied: track?.getSettings() ?? null,
      };

      trackEndedHandler = () => {
        emitError({
          code: "disconnected",
          message: "Microphone disconnected.",
        });
        source.stop();
      };
      if (track) track.addEventListener("ended", trackEndedHandler);

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioContext = new Ctx();
      if (audioContext.state === "suspended") {
        try {
          await audioContext.resume();
        } catch {
          /* may stay suspended until gesture */
        }
      }
      if (myGen !== generation) {
        releaseGraph();
        return;
      }

      analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      sourceNode = audioContext.createMediaStreamSource(media);
      sourceNode.connect(analyser);
      // Intentionally not connected to destination — no speaker playback.

      const timeDomain = new Float32Array(analyser.fftSize);
      smoothed = 0;
      t = 0;

      timer = setInterval(() => {
        if (myGen !== generation || !analyser || !audioContext) return;

        if (audioContext.state === "suspended") {
          emitError({
            code: "context-suspended",
            message: "Audio context is suspended. Click Resume or interact with the page.",
          });
          void audioContext.resume().catch(() => undefined);
          return;
        }

        analyser.getFloatTimeDomainData(timeDomain);
        let sumSquares = 0;
        let peak = 0;
        for (let i = 0; i < timeDomain.length; i++) {
          const v = timeDomain[i]!;
          sumSquares += v * v;
          peak = Math.max(peak, Math.abs(v));
        }
        const rms = Math.sqrt(sumSquares / timeDomain.length);
        const dbfs = rmsToDbfs(Math.max(rms, peak * 0.5));

        let calibration = options.getCalibration?.() ?? null;
        if (!calibrationMatchesDevice(calibration, deviceId)) {
          calibration = null;
        }
        const relative = dbfsToRelative(
          dbfs,
          calibration?.floorDbfs ?? -60,
          calibration?.ceilingDbfs ?? -10,
        );
        smoothed = smoothRelative(smoothed, relative);
        level = smoothed;
        const sample: VolumeSample = { t, relative, smoothed, dbfs };
        t += sampleIntervalMs;
        for (const listener of listeners) listener(sample);
      }, sampleIntervalMs);
    },

    stop() {
      generation += 1;
      releaseGraph();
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
