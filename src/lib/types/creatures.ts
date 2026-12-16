import type { ActivityZone } from "./assets";

export type CreatureSource = "discovery" | "hatch";

export type FeedbackMode = "shy" | "gentle" | "sleepy";

export interface CreatureDefinition {
  id: string;
  name: string;
  intro: string;
  habitat: "forest" | "ocean" | "starry";
  activityZone: ActivityZone;
  /** Visual manifest id; art can be replaced independently */
  visualId: string;
  rarityLabel?: string;
}

export interface DiscoveredCreature {
  creatureId: string;
  discoveredAt: string;
  source: CreatureSource;
  sessionSeed: string;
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
