import type { ActivityZone, AnimationKind } from "./assets";

export type CreatureSource = "discovery" | "hatch";

export type FeedbackMode = "shy" | "gentle" | "sleepy";

/** Relative visual size bucket (Leaf Fox ≈ medium). */
export type SizeCategory = "tiny" | "small" | "medium" | "large" | "huge";

/** High-level locomotion preference for the behavior engine. */
export type MovementType =
  | "ground-walk"
  | "hop"
  | "fly"
  | "slow-walk"
  | "short-hop";

/** Body animation profile id — reserved for sprite sheets / multi-frame later. */
export type AnimationProfile =
  | "walk-loop"
  | "hop-loop"
  | "fly-loop"
  | "bob-loop"
  | "idle-breathe"
  | "sprite-sheet";

export interface CreatureDefinition {
  id: string;
  name: string;
  intro: string;
  habitat: "forest" | "ocean" | "starry";
  activityZone: ActivityZone;
  /** Visual manifest id; art can be replaced independently */
  visualId: string;
  rarityLabel?: string;
  /** Size bucket for layout / HUD copy */
  sizeCategory: SizeCategory;
  /** Scale relative to Leaf Fox (= 1). Tuned by silhouette, not mechanical. */
  baseScale: number;
  movementType: MovementType;
  /** Normalized scene units per second */
  movementSpeedRange: [number, number];
  /** Idle / observe dwell in seconds */
  idleDurationRange: [number, number];
  /** Foot / perch anchor within sprite (0–1). */
  groundAnchor: { x: number; y: number };
  animationProfile: AnimationProfile;
  /** Preferred CSS body motion while locomoting */
  preferredMotion: AnimationKind;
}

export interface DiscoveredCreature {
  creatureId: string;
  /** First discovery timestamp — never overwritten by later repeats. */
  discoveredAt: string;
  /** First discovery source — later hatches do not rewrite this. */
  source: CreatureSource;
  sessionSeed: string;
  /** Sightings + hatch completions for this species. Missing on legacy saves (= 1). */
  count?: number;
  lastDiscoveredAt?: string;
}

export interface HabitatResident {
  /**
   * Stable resident id. For hatch-sourced residents this equals eggId
   * (idempotent — same egg never creates two residents).
   */
  residentId: string;
  /** Present when source is hatch — same as residentId */
  eggId?: string;
  creatureId: string;
  arrivedAt: string;
  source: CreatureSource;
  sceneId: string;
}
