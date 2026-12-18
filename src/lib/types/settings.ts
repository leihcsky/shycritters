import type { FeedbackMode } from "./creatures";
import type { VolumeCalibration } from "@/lib/audio-engine/calibration";

export interface VolumeThresholds {
  /**
   * Relative 0–100 band markers for the active classroom activity.
   * `partner` is the comfort ceiling (over-limit) for the selected activity —
   * not a separate “partner mic” control.
   */
  silent: number;
  independent: number;
  partner: number;
}

export interface DiscoveryTiming {
  /** Seconds of effective volume before first discovery */
  firstAppearSeconds: number;
  /** Seconds between subsequent discoveries (presets 60/120/300, or custom) */
  subsequentAppearSeconds: number;
}

/** Teacher-facing discovery pace presets (seconds between later animals). */
export const DISCOVERY_PACE_PRESETS = [60, 120, 300] as const;

/** Clamp custom “next animal” interval (30s–15 min). */
export function clampDiscoverySubsequentSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 120;
  return Math.min(900, Math.max(30, Math.round(seconds)));
}

/** Clamp first-appearance quiet seconds (5–120). */
export function clampDiscoveryFirstSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 15;
  return Math.min(120, Math.max(5, Math.round(seconds)));
}

export interface HatchTiming {
  fusionEggAfterMinutes: number;
  fusionHatchAfterMinutes: number;
  /**
   * Independent Hatch Mode target minutes.
   * Presets 2/5/10/15/20; custom allowed in 1–60.
   */
  hatchModeTargetMinutes: number;
}

/** Teacher-facing Hatch Mode duration presets (minutes). */
export const HATCH_MODE_PRESETS = [2, 5, 10, 15, 20] as const;

/** Preset classroom activity — each uses a different comfort ceiling */
export type ClassroomActivity = "silent" | "independent" | "partner";

export interface AppSettings {
  version: number;
  feedbackMode: FeedbackMode;
  classroomActivity: ClassroomActivity;
  thresholds: VolumeThresholds;
  discovery: DiscoveryTiming;
  hatch: HatchTiming;
  fusionEnabled: boolean;
  reducedMotion: boolean;
  /**
   * Default sound-effects mute (not microphone detection).
   * After Start + mic grant, Discovery runs immediately.
   */
  defaultSfxMuted: boolean;
  /** Dev/testing: use simulated volume instead of microphone */
  useSimulatedInput: boolean;
  calibration: VolumeCalibration | null;
  locale: "en";
}

export const DEFAULT_SETTINGS: AppSettings = {
  version: 2,
  feedbackMode: "shy",
  classroomActivity: "independent",
  thresholds: {
    silent: 25,
    independent: 40,
    partner: 60,
  },
  discovery: {
    firstAppearSeconds: 15,
    subsequentAppearSeconds: 120,
  },
  hatch: {
    fusionEggAfterMinutes: 8,
    fusionHatchAfterMinutes: 5,
    hatchModeTargetMinutes: 10,
  },
  fusionEnabled: true,
  reducedMotion: false,
  defaultSfxMuted: true,
  useSimulatedInput: false,
  calibration: null,
  locale: "en",
};

/** Apply activity preset — each mode has a distinct over-limit (partner field). */
export function thresholdsForActivity(activity: ClassroomActivity): VolumeThresholds {
  switch (activity) {
    case "silent":
      return { silent: 15, independent: 25, partner: 35 };
    case "partner":
      return { silent: 30, independent: 50, partner: 75 };
    case "independent":
    default:
      return { silent: 25, independent: 40, partner: 60 };
  }
}

export function activityLabel(activity: ClassroomActivity): string {
  switch (activity) {
    case "silent":
      return "Silent work";
    case "partner":
      return "Partner talk";
    case "independent":
    default:
      return "Independent work";
  }
}
