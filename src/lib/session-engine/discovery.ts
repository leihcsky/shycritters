import type { AnimationKind } from "@/lib/types/assets";
import type { CreatureDefinition, FeedbackMode } from "@/lib/types/creatures";
import type { AppSettings } from "@/lib/types/settings";
import type { SessionCreatureInstance, SessionState } from "@/lib/types/session";
import { evaluateNoiseTick } from "@/lib/noise-policy";
import { clampDeltaMs } from "./clock";
import { placeCreature } from "@/lib/scene-renderer";
import { advanceEgg, type HatchGameplayEvent } from "./hatch";

export type GameplayEvent =
  | { type: "discovered"; creatureId: string; instanceId: string; source?: "discovery" | "hatch" }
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
  maxVisible?: number;
  motionByCreatureId?: Record<string, AnimationKind | undefined>;
  /** Class codex + prior hatch ids for reward preference */
  classKnownIds?: string[];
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

  const maxVisible = input.maxVisible ?? input.roster.length;
  // Hatch Mode focuses on the egg timer — no ordinary Discovery spawns.
  const discoveryEnabled = session.mode !== "hatch";

  while (
    discoveryEnabled &&
    !runtime.currentlyLoud &&
    effectiveQuietSeconds + 1e-9 >= nextDiscoveryAtSeconds
  ) {
    const remaining = input.roster.filter((c) => !discoveredIds.includes(c.id));

    if (remaining.length === 0) {
      if (creatures.length === 0 || creatures.length < maxVisible) break;
      const pick =
        input.roster[
          hashPick(session.seed, `rot:${Math.floor(effectiveQuietSeconds)}`, input.roster.length)
        ]!;
      if (creatures.every((c) => c.creatureId !== pick.id)) {
        const removed = creatures[0]!;
        const spawned = spawnCreature({
          def: pick,
          index: discoveredIds.length + creatures.length,
          seed: session.seed,
          primaryMotion: input.motionByCreatureId?.[pick.id],
        });
        creatures = applyFeedback(
          [...creatures.slice(1), spawned],
          input.settings.feedbackMode,
          false,
        );
        events.push({
          type: "rotated",
          removedId: removed.creatureId,
          addedId: pick.id,
        });
      }
      nextDiscoveryAtSeconds += input.settings.discovery.subsequentAppearSeconds;
      break;
    }

    const pick =
      remaining[
        hashPick(session.seed, `disc:${discoveredIds.length}`, remaining.length)
      ]!;

    if (discoveredIds.includes(pick.id)) {
      nextDiscoveryAtSeconds += input.settings.discovery.subsequentAppearSeconds;
      break;
    }

    discoveredIds.push(pick.id);
    const spawned = spawnCreature({
      def: pick,
      index: discoveredIds.length - 1,
      seed: session.seed,
      primaryMotion: input.motionByCreatureId?.[pick.id],
    });

    if (creatures.length >= maxVisible) {
      const removed = creatures[0]!;
      creatures = applyFeedback(
        [...creatures.slice(1), spawned],
        input.settings.feedbackMode,
        false,
      );
      events.push({
        type: "rotated",
        removedId: removed.creatureId,
        addedId: pick.id,
      });
    } else {
      creatures = [...creatures, spawned];
      events.push({
        type: "discovered",
        creatureId: pick.id,
        instanceId: spawned.instanceId,
      });
    }

    nextDiscoveryAtSeconds += input.settings.discovery.subsequentAppearSeconds;
  }

  // Hatch / fusion progress — same effective-time gate as discovery (no pause/loud/hidden).
  session = {
    ...session,
    runningSubstate: substate,
    effectiveQuietSeconds,
    nextDiscoveryAtSeconds,
    discoveredIds,
    creatures,
  };

  const hatchResult = advanceEgg({
    session,
    settings: input.settings,
    accrueSeconds,
    roster: input.roster,
    classKnownIds: input.classKnownIds,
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

    const alreadyVisible = creatures.some((c) => c.creatureId === def.id);
    if (alreadyVisible) continue;

    const spawned = spawnCreature({
      def,
      index: discoveredIds.length - 1,
      seed: session.seed,
      primaryMotion: input.motionByCreatureId?.[def.id],
    });
    if (creatures.length >= maxVisible) {
      const removed = creatures[0]!;
      creatures = applyFeedback(
        [...creatures.slice(1), spawned],
        input.settings.feedbackMode,
        runtime.currentlyLoud,
      );
      events.push({
        type: "rotated",
        removedId: removed.creatureId,
        addedId: def.id,
      });
    } else {
      creatures = [...creatures, spawned];
    }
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
    creatures,
  };

  return { session, runtime, events };
}

export function initialDiscoveryThreshold(settings: AppSettings): number {
  return settings.discovery.firstAppearSeconds;
}
