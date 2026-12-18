import type { VolumeCalibration } from "./calibration";
import { calibrationMatchesDevice } from "./calibration";
import type { AudioEngineError, VolumeSource } from "./types";
import {
  DEFAULT_CEILING_DBFS,
  DEFAULT_FLOOR_DBFS,
  dbfsToRelative,
  rmsToDbfs,
  smoothRelative,
  type VolumeSample,
} from "./volume-math";

export interface MicrophoneConstraintNotes {
  requested: MediaTrackConstraints;
  applied: MediaTrackSettings | null;
}

export interface MicrophoneVolumeSource extends VolumeSource {
  kind: "microphone";
  getConstraintNotes(): MicrophoneConstraintNotes | null;
  getDeviceId(): string | null;
  /** True when the latest sample path is suspended / disconnected / not emitting */
  isSampleValid(): boolean;
}

export interface CreateMicrophoneOptions {
  getCalibration?: () => VolumeCalibration | null;
  onError?: (error: AudioEngineError) => void;
  onDeviceId?: (deviceId: string | null) => void;
  sampleIntervalMs?: number;
}

const REQUESTED_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

interface MicGraph {
  generation: number;
  stream: MediaStream;
  audioContext: AudioContext;
  analyser: AnalyserNode;
  sourceNode: MediaStreamAudioSourceNode;
  timer: ReturnType<typeof setInterval> | null;
  trackEndedHandler: (() => void) | null;
}

function disposeGraph(graph: MicGraph | null): void {
  if (!graph) return;
  if (graph.timer) {
    clearInterval(graph.timer);
    graph.timer = null;
  }
  if (graph.trackEndedHandler) {
    for (const track of graph.stream.getTracks()) {
      track.removeEventListener("ended", graph.trackEndedHandler);
    }
    graph.trackEndedHandler = null;
  }
  try {
    graph.sourceNode.disconnect();
  } catch {
    /* ignore */
  }
  for (const track of graph.stream.getTracks()) {
    track.stop();
  }
  void graph.audioContext.close().catch(() => undefined);
}

/**
 * Live mic → AnalyserNode RMS → relative volume.
 * Each start owns a local graph; a cancelled start only disposes its own graph.
 */
export function createMicrophoneVolumeSource(
  options: CreateMicrophoneOptions = {},
): MicrophoneVolumeSource {
  const sampleIntervalMs = options.sampleIntervalMs ?? 100;
  const listeners = new Set<(sample: VolumeSample) => void>();

  let generation = 0;
  let active: MicGraph | null = null;
  let smoothed = 0;
  let level: number | null = null;
  let t = 0;
  let constraintNotes: MicrophoneConstraintNotes | null = null;
  let deviceId: string | null = null;
  let sampleValid = false;

  function emitError(error: AudioEngineError): void {
    options.onError?.(error);
  }

  const source: MicrophoneVolumeSource = {
    kind: "microphone",

    getConstraintNotes() {
      return constraintNotes;
    },

    getDeviceId() {
      return deviceId;
    },

    isSampleValid() {
      return sampleValid && active !== null;
    },

    async start() {
      const myGen = ++generation;
      // Tear down previous published graph only.
      disposeGraph(active);
      active = null;
      level = null;
      sampleValid = false;
      constraintNotes = null;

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

      const track = media.getAudioTracks()[0] ?? null;
      const localDeviceId = track?.getSettings().deviceId ?? null;
      const localNotes: MicrophoneConstraintNotes = {
        requested: REQUESTED_CONSTRAINTS,
        applied: track?.getSettings() ?? null,
      };

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioContext = new Ctx();
      if (audioContext.state === "suspended") {
        try {
          await audioContext.resume();
        } catch {
          /* may stay suspended until gesture */
        }
      }

      if (myGen !== generation) {
        for (const t of media.getTracks()) t.stop();
        void audioContext.close().catch(() => undefined);
        return;
      }

      let graph: MicGraph;
      try {
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0;
        const sourceNode = audioContext.createMediaStreamSource(media);
        sourceNode.connect(analyser);

        graph = {
          generation: myGen,
          stream: media,
          audioContext,
          analyser,
          sourceNode,
          timer: null,
          trackEndedHandler: null,
        };
      } catch (err) {
        for (const t of media.getTracks()) t.stop();
        void audioContext.close().catch(() => undefined);
        if (myGen !== generation) return;
        const audioError: AudioEngineError = {
          code: "unknown",
          message: "Could not initialize microphone audio graph.",
        };
        emitError(audioError);
        throw Object.assign(
          err instanceof Error ? err : new Error(audioError.message),
          { audioError },
        );
      }

      graph.trackEndedHandler = () => {
        if (active !== graph) return;
        sampleValid = false;
        level = null;
        emitError({
          code: "disconnected",
          message: "Microphone disconnected.",
        });
        source.stop();
      };
      if (track) track.addEventListener("ended", graph.trackEndedHandler);

      // Publish only after fully ready — cancelled starts never touch `active`.
      active = graph;
      deviceId = localDeviceId;
      constraintNotes = localNotes;
      options.onDeviceId?.(deviceId);
      smoothed = 0;
      t = 0;
      sampleValid = audioContext.state !== "suspended";

      const timeDomain = new Float32Array(graph.analyser.fftSize);
      graph.timer = setInterval(() => {
        if (active !== graph || graph.generation !== generation) return;

        if (graph.audioContext.state === "suspended") {
          sampleValid = false;
          level = null;
          emitError({
            code: "context-suspended",
            message: "Audio context is suspended. Click Resume or interact with the page.",
          });
          void graph.audioContext.resume().catch(() => undefined);
          return;
        }

        graph.analyser.getFloatTimeDomainData(timeDomain);
        let sumSquares = 0;
        let peak = 0;
        for (let i = 0; i < timeDomain.length; i++) {
          const v = timeDomain[i]!;
          sumSquares += v * v;
          peak = Math.max(peak, Math.abs(v));
        }
        const rms = Math.sqrt(sumSquares / timeDomain.length);
        // Blend peak so brief consonants register without ignoring RMS.
        const dbfs = rmsToDbfs(Math.max(rms, peak * 0.7));

        let calibration = options.getCalibration?.() ?? null;
        if (!calibrationMatchesDevice(calibration, deviceId)) {
          calibration = null;
        }
        const relative = dbfsToRelative(
          dbfs,
          calibration?.floorDbfs ?? DEFAULT_FLOOR_DBFS,
          calibration?.ceilingDbfs ?? DEFAULT_CEILING_DBFS,
        );
        smoothed = smoothRelative(smoothed, relative);
        level = smoothed;
        sampleValid = true;
        const sample: VolumeSample = {
          t,
          relative,
          smoothed,
          dbfs,
          monoMs: performance.now(),
          valid: true,
        };
        t += sampleIntervalMs;
        for (const listener of listeners) listener(sample);
      }, sampleIntervalMs);
    },

    stop() {
      generation += 1;
      const graph = active;
      active = null;
      disposeGraph(graph);
      level = null;
      sampleValid = false;
      constraintNotes = null;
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
