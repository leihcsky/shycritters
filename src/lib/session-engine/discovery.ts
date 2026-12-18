import type { AnimationKind } from "@/lib/types/assets";
import type { CreatureDefinition, FeedbackMode } from "@/lib/types/creatures";
import type { AppSettings } from "@/lib/types/settings";
import type { SessionCreatureInstance, SessionState } from "@/lib/types/session";
import { evaluateNoiseTick } from "@/lib/noise-policy";
import {
  DISCOVERY_RARITY_WEIGHTS,
  discoveryForceRarities,
  isRareOrBetter,
  pickCreatureByRarity,
  rarityForCreature,
} from "@/lib/creature-registry/rarity";
import { clampDeltaMs } from "./clock";
import { placeCreature } from "@/lib/scene-renderer";
import { advanceEgg, type HatchGameplayEvent } from "./hatch";

export type GameplayEvent =
  | {
      type: "discovered";
      creatureId: string;
      instanceId: string;
      source?: "discovery" | "hatch";
      rarity?: ReturnType<typeof rarityForCreature>;
    }
  | { type: "over-triggered"; clear: boolean }
  | { type: "recovered" }
  | { type: "rotated"; removedId: string; addedId: string }
  | HatchGameplayEvent;

export interface GameplayRuntime {
  mildOverElapsedMs: number;
  clearOverElapsedMs: number;
  recoverElapsedMs: number;
  currentlyLoud: boolean;
  lastMonoMs: number | null;
}

export function createGameplayRuntime(): GameplayRuntime {
  return {
    mildOverElapsedMs: 0,
    clearOverElapsedMs: 0,
    recoverElapsedMs: 0,
    currentlyLoud: false,
    lastMonoMs: null,
  };
}

function hashPick(seed: string, salt: string, modulo: number): number {
  let h = 2166136261;
  const key = `${seed}:${salt}`;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return modulo <= 0 ? 0 : (h >>> 0) % modulo;
}

function motionFor(
  creatureId: string,
  visualMotion?: AnimationKind,
): SessionCreatureInstance["motion"] {
  if (
    visualMotion === "walk" ||
    visualMotion === "hop" ||
    visualMotion === "bob" ||
    visualMotion === "fly"
  ) {
    return visualMotion;
  }
  const defaults: Record<string, SessionCreatureInstance["motion"]> = {
    "leaf-fox": "walk",
    "moss-dragon": "walk",
    "cloud-bunny": "hop",
    "mushroom-sprite": "bob",
    "sky-chirper": "fly",
    "firefly-deer": "walk",
  };
  return defaults[creatureId] ?? "idle";
}

export type FeedbackVisualFlags = {
  hidden: boolean;
  resting: boolean;
  motionPaused: boolean;
};

/** Shared Shy / Gentle / Sleepy visual flags (discovery + permanent residents). */
export function feedbackVisualFlags(
  mode: FeedbackMode,
  loud: boolean,
): FeedbackVisualFlags {
  if (!loud) {
    return { hidden: false, resting: false, motionPaused: false };
  }
  switch (mode) {
    case "shy":
      return { hidden: true, resting: false, motionPaused: false };
    case "gentle":
      return { hidden: false, resting: false, motionPaused: true };
    case "sleepy":
      return { hidden: false, resting: true, motionPaused: true };
    default:
      return { hidden: false, resting: false, motionPaused: false };
  }
}

export function applyFeedback(
  creatures: SessionCreatureInstance[],
  mode: FeedbackMode,
  loud: boolean,
): SessionCreatureInstance[] {
  const flags = feedbackVisualFlags(mode, loud);
  return creatures.map((c) => ({ ...c, ...flags }));
}

function spawnCreature(input: {
  def: CreatureDefinition;
  index: number;
  seed: string;
  primaryMotion?: AnimationKind;
}): SessionCreatureInstance {
  const pos = placeCreature({
    creatureId: input.def.id,
    activityZone: input.def.activityZone,
    index: input.index,
    seed: input.seed,
  });
  return {
    instanceId: `${input.def.id}_${input.index}_${hashPick(input.seed, input.def.id, 1e6)}`,
    creatureId: input.def.id,
    x: pos.x,
    y: pos.y,
    hidden: false,
    resting: false,
    motionPaused: false,
    motion: motionFor(input.def.id, input.primaryMotion),
    facing: hashPick(input.seed, `face:${input.def.id}`, 2) === 0 ? 1 : -1,
  };
}

/**
 * Pure gameplay tick: noise policy + discovery accumulation + feedback.
 *
 * Accumulation requires a fresh valid audio sample. Invalid / hidden / paused
 * ticks advance the monotonic anchor without accruing time (no backfill).
 */
export function tickGameplay(input: {
  session: SessionState;
  settings: AppSettings;
  smoothed: number;
  nowMonoMs: number;
  runtime: GameplayRuntime;
  roster: CreatureDefinition[];
  /** False when no fresh mic/sim sample — must not reuse last level */
  audioValid: boolean;
  documentHidden?: boolean;
  /**
   * Legacy draw-cap hint. Discovery is no longer blocked by this value —
   * MeadowEngine still uses a separate on-screen draw cap.
   */
  maxVisible?: number;
  motionByCreatureId?: Record<string, AnimationKind | undefined>;
  /** Class codex + prior hatch ids for reward preference */
  classKnownIds?: string[];
  /** Prior hatch creature ids, oldest first — hatch pity. */
  hatchedCreatureIds?: string[];
}): { session: SessionState; runtime: GameplayRuntime; events: GameplayEvent[] } {
  const events: GameplayEvent[] = [];
  let session = input.session;
  const runtime = { ...input.runtime };

  if (session.phase !== "running") {
    // Pause / end: reset continuous noise & recover timers; re-anchor clock (no backfill).
    runtime.lastMonoMs = input.nowMonoMs;
    runtime.mildOverElapsedMs = 0;
    runtime.clearOverElapsedMs = 0;
    runtime.recoverElapsedMs = 0;
    return { session, runtime, events };
  }

  const rawDt =
    runtime.lastMonoMs == null ? 0 : input.nowMonoMs - runtime.lastMonoMs;
  const dtMs = clampDeltaMs(rawDt);
  runtime.lastMonoMs = input.nowMonoMs;

  if (dtMs <= 0) {
    return { session, runtime, events };
  }

  // Invalid sample / background: reset continuous timers, re-anchor, no accumulate / backfill.
  if (!input.audioValid || input.documentHidden) {
    runtime.mildOverElapsedMs = 0;
    runtime.clearOverElapsedMs = 0;
    runtime.recoverElapsedMs = 0;
    return { session, runtime, events };
  }

  const level = input.smoothed;
  const policy = evaluateNoiseTick({
    smoothed: level,
    thresholds: input.settings.thresholds,
    mildOverElapsedMs: runtime.mildOverElapsedMs,
    clearOverElapsedMs: runtime.clearOverElapsedMs,
    recoverElapsedMs: runtime.recoverElapsedMs,
    currentlyLoud: runtime.currentlyLoud,
    dtMs,
  });
  runtime.mildOverElapsedMs = policy.mildOverElapsedMs;
  runtime.clearOverElapsedMs = policy.clearOverElapsedMs;
  runtime.recoverElapsedMs = policy.recoverElapsedMs;

  let substate = session.runningSubstate ?? "quiet";
  let creatures = session.creatures;
  let effectiveQuietSeconds = session.effectiveQuietSeconds;
  let nextDiscoveryAtSeconds = session.nextDiscoveryAtSeconds;
  const discoveredIds = [...session.discoveredIds];
  let discoveryCount = session.discoveryCount ?? discoveredIds.length;
  let recentSpeciesIds = [...(session.recentSpeciesIds ?? [])];
  let pitySinceRare = session.pitySinceRare ?? 0;
  let pitySinceLegendary = session.pitySinceLegendary ?? 0;
  let accrueSeconds = 0;

  for (const event of policy.events) {
    if (event.type === "accumulate") {
      const sec = event.effectiveMs / 1000;
      effectiveQuietSeconds += sec;
      accrueSeconds += sec;
      substate = runtime.currentlyLoud
        ? "recovering"
        : level > input.settings.thresholds.independent
          ? "pending"
          : "quiet";
    }
    if (event.type === "skip-accumulate") {
      substate = runtime.currentlyLoud ? "loud" : "pending";
    }
    if (event.type === "over-triggered") {
      runtime.currentlyLoud = true;
      substate = "loud";
      creatures = applyFeedback(creatures, input.settings.feedbackMode, true);
      events.push({ type: "over-triggered", clear: event.clear });
    }
    if (event.type === "recovered") {
      runtime.currentlyLoud = false;
      substate = "quiet";
      creatures = applyFeedback(creatures, input.settings.feedbackMode, false);
      events.push({ type: "recovered" });
    }
  }

  // Hatch Mode focuses on the egg timer — no ordinary Discovery spawns.
  const discoveryEnabled = session.mode !== "hatch";
  /** Pond frog / woodpecker — at most one visible instance. */
  const FIXED_ONCE = new Set(["pond-frog", "woodpecker"]);

  while (
    discoveryEnabled &&
    !runtime.currentlyLoud &&
    effectiveQuietSeconds + 1e-9 >= nextDiscoveryAtSeconds
  ) {
    const eligible = input.roster.filter((c) => {
      if (!FIXED_ONCE.has(c.id)) return true;
      return !creatures.some((vis) => vis.creatureId === c.id);
    });

    if (eligible.length === 0) {
      nextDiscoveryAtSeconds += input.settings.discovery.subsequentAppearSeconds;
      break;
    }

    const pickedId = pickCreatureByRarity({
      seed: session.seed,
      salt: `disc:${discoveryCount}:${creatures.length}:${Math.floor(effectiveQuietSeconds)}`,
      roster: eligible,
      weights: DISCOVERY_RARITY_WEIGHTS,
      classKnownIds: [
        ...(input.classKnownIds ?? []),
        ...discoveredIds,
      ],
      recentSpeciesIds,
      forceRarities: discoveryForceRarities({
        pitySinceRare,
        pitySinceLegendary,
      }),
    });
    const pick = eligible.find((c) => c.id === pickedId) ?? eligible[0]!;
    const rarity = rarityForCreature(pick.id);

    if (!discoveredIds.includes(pick.id)) discoveredIds.push(pick.id);
    discoveryCount += 1;
    recentSpeciesIds = [...recentSpeciesIds, pick.id].slice(-4);
    if (rarity === "legendary") {
      pitySinceLegendary = 0;
      pitySinceRare = 0;
    } else if (isRareOrBetter(rarity)) {
      pitySinceRare = 0;
      pitySinceLegendary += 1;
    } else {
      pitySinceRare += 1;
      pitySinceLegendary += 1;
    }

    const spawned = spawnCreature({
      def: pick,
      index: discoveryCount + creatures.length,
      seed: session.seed,
      primaryMotion: input.motionByCreatureId?.[pick.id],
    });

    // Discovery always records; draw cap is MeadowEngine-only.
    creatures = [...creatures, spawned];
    events.push({
      type: "discovered",
      creatureId: pick.id,
      instanceId: spawned.instanceId,
      rarity,
    });

    nextDiscoveryAtSeconds += input.settings.discovery.subsequentAppearSeconds;
  }

  // Hatch / fusion progress — same effective-time gate as discovery (no pause/loud/hidden).
  session = {
    ...session,
    runningSubstate: substate,
    effectiveQuietSeconds,
    nextDiscoveryAtSeconds,
    discoveredIds,
    discoveryCount,
    recentSpeciesIds,
    pitySinceRare,
    pitySinceLegendary,
    creatures,
  };

  const hatchResult = advanceEgg({
    session,
    settings: input.settings,
    accrueSeconds,
    roster: input.roster,
    classKnownIds: input.classKnownIds,
    hatchedCreatureIds: input.hatchedCreatureIds,
  });
  const egg = hatchResult.egg;
  events.push(...hatchResult.events);

  for (const hatchEvent of hatchResult.events) {
    if (hatchEvent.type !== "hatch-completed") continue;
    // Scene spawn only — durable hatch/discovery writes go through completeHatch.
    const def = input.roster.find((c) => c.id === hatchEvent.creatureId);
    if (!def) continue;

    if (!discoveredIds.includes(def.id)) {
      discoveredIds.push(def.id);
    }
    recentSpeciesIds = [...recentSpeciesIds, def.id].slice(-4);

    // Fixed-habitat species stay unique on screen; others may stack.
    if (
      (def.id === "pond-frog" || def.id === "woodpecker") &&
      creatures.some((c) => c.creatureId === def.id)
    ) {
      continue;
    }

    const spawned = spawnCreature({
      def,
      index: discoveredIds.length + creatures.length,
      seed: session.seed,
      primaryMotion: input.motionByCreatureId?.[def.id],
    });
    // Hatch reward always joins the scene; never drop an existing creature.
    creatures = [...creatures, spawned];
    // Keep hatch reveal separate from discovery events to avoid UI overwrite.
    const idx = events.findIndex(
      (e) => e.type === "hatch-completed" && e.eggId === hatchEvent.eggId,
    );
    if (idx >= 0) {
      events[idx] = {
        type: "hatch-completed",
        eggId: hatchEvent.eggId,
        creatureId: def.id,
        instanceId: spawned.instanceId,
      };
    }
  }

  session = {
    ...session,
    egg,
    discoveredIds,
    discoveryCount,
    recentSpeciesIds,
    pitySinceRare,
    pitySinceLegendary,
    creatures,
  };

  return { session, runtime, events };
}

export function initialDiscoveryThreshold(settings: AppSettings): number {
  return settings.discovery.firstAppearSeconds;
}
