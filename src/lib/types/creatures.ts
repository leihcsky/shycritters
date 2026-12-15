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
  creatureId: string;
  arrivedAt: string;
  source: CreatureSource;
}
