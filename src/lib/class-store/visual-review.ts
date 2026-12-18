/**
 * Phase 4A visual-review fixtures — ephemeral only, never touch durable storage.
 * Activate with ?phase4a=<id> on the classroom page.
 */

import type { ClassProgress, HabitatProgress } from "@/lib/types/class";
import type { HabitatResident } from "@/lib/types/creatures";
import type { EggProgress, SessionCreatureInstance, SessionState } from "@/lib/types/session";
import { INITIAL_SESSION } from "@/lib/types/session";
import { MEADOW_CREATURE_IDS } from "@/lib/meadow-engine/species";
import { migrateClassProgress } from "./progress";

export type Phase4AScenario =
  | "empty"
  | "few"
  | "many"
  | "decor"
  | "hatch"
  | "noise"
  | "six"
  | "d5"
  | "d10"
  | "d20"
  | "d40"
  | "d50"
  | "d60"
  | "d80"
  | "d100"
  | "d150";

export const PHASE4A_SCENARIOS: Phase4AScenario[] = [
  "empty",
  "few",
  "many",
  "decor",
  "hatch",
  "noise",
  "six",
  "d5",
  "d10",
  "d20",
  "d40",
  "d50",
  "d60",
  "d80",
  "d100",
  "d150",
];

const DENSITY_COUNTS: Partial<Record<Phase4AScenario, number>> = {
  d5: 5,
  d10: 10,
  d20: 20,
  d40: 40,
  d50: 50,
  d60: 60,
  d80: 80,
  d100: 100,
  d150: 150,
};

/** Resident count for dN density fixtures; null for every other scenario. */
export function densityCount(scenario: Phase4AScenario): number | null {
  return DENSITY_COUNTS[scenario] ?? null;
}

export function parsePhase4AScenario(
  value: string | null | undefined,
): Phase4AScenario | null {
  if (!value) return null;
  return PHASE4A_SCENARIOS.includes(value as Phase4AScenario)
    ? (value as Phase4AScenario)
    : null;
}

/** Original six — used by the `six` fixture (one of each classic species). */
const FOREST_SIX_IDS = [
  "leaf-fox",
  "moss-dragon",
  "cloud-bunny",
  "mushroom-sprite",
  "sky-chirper",
  "firefly-deer",
] as const;

/** Density fixtures cycle the full meadow roster. */
const FOREST_CREATURE_IDS = MEADOW_CREATURE_IDS;

const FOREST_DECOR_IDS = ["rock", "grass", "berry-bush", "termite-mound"];

function resident(
  creatureId: string,
  index: number,
  eggId: string,
): HabitatResident {
  return {
    residentId: eggId,
    eggId,
    creatureId,
    arrivedAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
    source: "hatch",
    sceneId: "forest",
  };
}

function forestHabitat(
  partial: Partial<HabitatProgress> & { classId: string },
): HabitatProgress {
  return {
    classId: partial.classId,
    sceneId: "forest",
    effectiveSecondsRemainder: partial.effectiveSecondsRemainder ?? 0,
    unlockedDecorIds: partial.unlockedDecorIds ?? [],
    residents: partial.residents ?? [],
    committedQuietBySeed: partial.committedQuietBySeed ?? {},
  };
}

function reviewDiscoveries(
  creatureIds: string[],
  source: "discovery" | "hatch" = "discovery",
) {
  return [...new Set(creatureIds)].map((creatureId, i) => ({
    creatureId,
    discoveredAt: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    source,
    sessionSeed: "phase4a",
    count: 1,
  }));
}

function baseProgress(
  classId: string,
  habitat: HabitatProgress,
  extra?: Partial<ClassProgress>,
): ClassProgress {
  const residentIds = habitat.residents.map((r) => r.creatureId);
  return migrateClassProgress(classId, {
    discoveries:
      extra?.discoveries ??
      reviewDiscoveries(residentIds, residentIds.length ? "hatch" : "discovery"),
    hatches: extra?.hatches ?? [],
    habitats: [habitat],
    pendingEgg: extra?.pendingEgg ?? null,
    revision: extra?.revision ?? 1,
  });
}

export function buildPhase4AProgress(
  scenario: Phase4AScenario,
  classId = "default",
): ClassProgress {
  switch (scenario) {
    case "empty":
      return baseProgress(classId, forestHabitat({ classId }));
    case "few":
      return baseProgress(
        classId,
        forestHabitat({
          classId,
          residents: [
            resident("leaf-fox", 0, "review_egg_fox"),
            resident("cloud-bunny", 1, "review_egg_bunny"),
          ],
          unlockedDecorIds: ["rock"],
          effectiveSecondsRemainder: 120,
        }),
        {
          discoveries: reviewDiscoveries(
            ["leaf-fox", "cloud-bunny", "moss-dragon"],
            "discovery",
          ),
        },
      );
    case "many":
      return baseProgress(
        classId,
        forestHabitat({
          classId,
          residents: Array.from({ length: 10 }, (_, i) =>
            resident(
              FOREST_CREATURE_IDS[i % FOREST_CREATURE_IDS.length]!,
              i,
              `review_egg_${i}`,
            ),
          ),
          unlockedDecorIds: ["rock", "grass"],
          effectiveSecondsRemainder: 300,
        }),
      );
    case "decor":
      return baseProgress(
        classId,
        forestHabitat({
          classId,
          residents: [
            resident("moss-dragon", 0, "review_egg_dragon"),
            resident("sky-chirper", 1, "review_egg_chirper"),
            resident("firefly-deer", 2, "review_egg_deer"),
          ],
          unlockedDecorIds: [...FOREST_DECOR_IDS],
          effectiveSecondsRemainder: 0,
        }),
      );
    case "six":
      return baseProgress(
        classId,
        forestHabitat({
          classId,
          residents: FOREST_SIX_IDS.map((id, i) =>
            resident(id, i, `review_egg_six_${i}`),
          ),
          unlockedDecorIds: ["rock", "grass"],
        }),
      );
    case "d5":
    case "d10":
    case "d20":
    case "d40":
    case "d50":
    case "d60":
    case "d80":
    case "d100":
    case "d150": {
      const count = densityCount(scenario) ?? 0;
      return baseProgress(
        classId,
        forestHabitat({
          classId,
          residents: Array.from({ length: count }, (_, i) =>
            resident(
              FOREST_CREATURE_IDS[i % FOREST_CREATURE_IDS.length]!,
              i,
              `review_egg_${scenario}_${i}`,
            ),
          ),
          unlockedDecorIds: ["rock", "grass"],
        }),
      );
    }
    case "hatch":
    case "noise":
      return baseProgress(
        classId,
        forestHabitat({
          classId,
          residents: [
            resident("leaf-fox", 0, "review_egg_fox"),
            resident("mushroom-sprite", 1, "review_egg_sprite"),
          ],
          unlockedDecorIds: ["rock", "grass"],
        }),
      );
    default:
      return baseProgress(classId, forestHabitat({ classId }));
  }
}

function discoveryCreature(
  creatureId: string,
  index: number,
  overrides?: Partial<SessionCreatureInstance>,
): SessionCreatureInstance {
  const slots = [
    { x: 0.42, y: 0.7 },
    { x: 0.55, y: 0.68 },
    { x: 0.48, y: 0.62 },
  ];
  const slot = slots[index % slots.length]!;
  return {
    instanceId: `review_disc_${creatureId}_${index}`,
    creatureId,
    x: slot.x,
    y: slot.y,
    hidden: false,
    resting: false,
    motionPaused: false,
    motion:
      creatureId === "sky-chirper"
        ? "fly"
        : creatureId === "cloud-bunny"
          ? "hop"
          : creatureId === "mushroom-sprite"
            ? "bob"
            : "walk",
    facing: index % 2 === 0 ? 1 : -1,
    ...overrides,
  };
}

const HATCH_EGG: EggProgress = {
  eggId: "review_hatch_egg",
  kind: "hatch",
  present: true,
  stagePercent: 100,
  effectiveSeconds: 120,
  targetSeconds: 120,
  variant: "gold",
  rewardCreatureId: "moss-dragon",
  revealState: "revealing",
  completed: true,
};

export interface Phase4ASessionOverlay {
  session: SessionState;
  /** Simulated volume band for noise scenario */
  forceLoud?: boolean;
}

export function buildPhase4ASession(
  scenario: Phase4AScenario,
  classId = "default",
): Phase4ASessionOverlay {
  const base: SessionState = {
    ...INITIAL_SESSION,
    classId,
    sceneId: "forest",
    seed: `phase4a_${scenario}`,
    phase: "running",
    runningSubstate: "quiet",
    startedAt: new Date().toISOString(),
    effectiveQuietSeconds: 90,
    nextDiscoveryAtSeconds: 120,
    sfxMuted: true,
  };

  switch (scenario) {
    case "empty":
      return { session: { ...base, phase: "idle", runningSubstate: null } };
    case "few":
      return {
        session: {
          ...base,
          discoveredIds: ["moss-dragon"],
          creatures: [discoveryCreature("moss-dragon", 0)],
        },
      };
    case "many":
      return {
        session: {
          ...base,
          discoveredIds: [...FOREST_CREATURE_IDS],
          creatures: FOREST_CREATURE_IDS.slice(0, 4).map((id, i) =>
            discoveryCreature(id, i),
          ),
        },
      };
    case "decor":
      return { session: { ...base, creatures: [] } };
    case "six":
      return {
        session: {
          ...base,
          discoveredIds: [...FOREST_SIX_IDS],
          discoveryCount: FOREST_SIX_IDS.length,
          creatures: FOREST_SIX_IDS.map((id, i) => discoveryCreature(id, i)),
        },
      };
    case "d5":
    case "d10":
    case "d20":
    case "d40":
    case "d50":
    case "d60":
    case "d80":
    case "d100":
    case "d150": {
      // Meadow draws session creatures, so density fixtures must spawn them.
      const count = densityCount(scenario) ?? 0;
      const creatures = Array.from({ length: count }, (_, i) =>
        discoveryCreature(
          FOREST_CREATURE_IDS[i % FOREST_CREATURE_IDS.length]!,
          i,
        ),
      );
      return {
        session: {
          ...base,
          discoveredIds: [...new Set(creatures.map((c) => c.creatureId))],
          discoveryCount: count,
          creatures,
        },
      };
    }
    case "hatch":
      return {
        session: {
          ...base,
          mode: "hatch",
          egg: HATCH_EGG,
          creatures: [],
        },
      };
    case "noise":
      return {
        session: {
          ...base,
          runningSubstate: "loud",
          discoveredIds: ["cloud-bunny"],
          creatures: [
            discoveryCreature("cloud-bunny", 0, {
              hidden: true,
              motionPaused: false,
              resting: false,
            }),
          ],
        },
        forceLoud: true,
      };
    default:
      return { session: base };
  }
}

export function phase4ALabel(scenario: Phase4AScenario): string {
  switch (scenario) {
    case "empty":
      return "Empty forest clearing";
    case "few":
      return "Few residents + one discovery";
    case "many":
      return "Many residents (rotation) + discoveries";
    case "decor":
      return "All decor unlocked (fully grown)";
    case "hatch":
      return "Hatch reveal";
    case "noise":
      return "Noise feedback (Shy)";
    case "six":
      return "Six residents (one of each forest creature)";
    case "d5":
    case "d10":
    case "d20":
    case "d40":
    case "d50":
    case "d60":
    case "d80":
    case "d100":
    case "d150":
      return `Density: ${densityCount(scenario)} meadow visitors`;
    default:
      return scenario;
  }
}
