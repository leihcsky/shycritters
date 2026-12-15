import type { FeedbackMode } from "./creatures";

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

export interface AppSettings {
  version: number;
  feedbackMode: FeedbackMode;
  thresholds: VolumeThresholds;
  discovery: DiscoveryTiming;
  hatch: HatchTiming;
  fusionEnabled: boolean;
  reducedMotion: boolean;
  /** Mic starts muted by default per PRD */
  defaultMuted: boolean;
  locale: "en";
}

export const DEFAULT_SETTINGS: AppSettings = {
  version: 1,
  feedbackMode: "shy",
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
  locale: "en",
};
