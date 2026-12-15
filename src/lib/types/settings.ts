import type { FeedbackMode } from "./creatures";
import type { VolumeCalibration } from "@/lib/audio-engine/calibration";

export interface VolumeThresholds {
  /** Relative 0–100 — Silent / Independent / Partner defaults 25 / 40 / 60 */
  silent: number;
  independent: number;
  partner: number;
}

export interface DiscoveryTiming {
  /** Seconds of effective volume before first discovery */
  firstAppearSeconds: number;
  /** Seconds between subsequent discoveries (teacher may choose 60/120/300) */
  subsequentAppearSeconds: number;
}

export interface HatchTiming {
  fusionEggAfterMinutes: number;
  fusionHatchAfterMinutes: number;
  /** Independent Hatch Mode target minutes */
  hatchModeTargetMinutes: number;
}

/** Preset classroom activity band — adjusts partner threshold emphasis */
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
  /** Mic / gameplay starts muted by default per PRD */
  defaultMuted: boolean;
  /** Dev/testing: use simulated volume instead of microphone */
  useSimulatedInput: boolean;
  calibration: VolumeCalibration | null;
  locale: "en";
}

export const DEFAULT_SETTINGS: AppSettings = {
  version: 1,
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
  defaultMuted: true,
  useSimulatedInput: false,
  calibration: null,
  locale: "en",
};

/** Apply activity preset onto thresholds while keeping teacher overrides possible afterward */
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
