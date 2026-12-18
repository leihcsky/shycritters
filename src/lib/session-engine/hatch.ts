import type { CreatureDefinition } from "@/lib/types/creatures";
import {
  HATCH_RARITY_WEIGHTS,
  hatchForceRarities,
  pickCreatureByRarity,
  rarityForCreature,
} from "@/lib/creature-registry/rarity";
import type { AppSettings } from "@/lib/types/settings";
import type {
  EggProgress,
  EggRevealState,
  EggStagePercent,
  EggVariant,
  SessionMode,
  SessionState,
} from "@/lib/types/session";

export type HatchGameplayEvent =
  | { type: "egg-appeared"; eggId: string }
  | { type: "egg-stage"; eggId: string; stagePercent: EggStagePercent }
  | {
      type: "hatch-completed";
      eggId: string;
      creatureId: string;
      instanceId?: string;
    };

export function clampHatchMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return 10;
  return Math.min(60, Math.max(1, Math.round(minutes)));
}

export function stageFromProgress(
  effectiveSeconds: number,
  targetSeconds: number,
): EggStagePercent {
  if (targetSeconds <= 0) return 100;
  const ratio = effectiveSeconds / targetSeconds;
  if (ratio >= 1) return 100;
  if (ratio >= 0.8) return 80;
  if (ratio >= 0.5) return 50;
  if (ratio >= 0.2) return 20;
  return 0;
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

const VARIANTS: EggVariant[] = ["gold", "blue", "star"];

export function pickEggVariant(seed: string, eggId: string): EggVariant {
  return VARIANTS[hashPick(seed, `egg-var:${eggId}`, VARIANTS.length)]!;
}

function hatchPityFromHistory(hatchedCreatureIds: string[]): {
  hatchesSinceRare: number;
  hatchesSinceLegendary: number;
} {
  let hatchesSinceRare = 0;
  let hatchesSinceLegendary = 0;
  for (let i = hatchedCreatureIds.length - 1; i >= 0; i--) {
    const rarity = rarityForCreature(hatchedCreatureIds[i]!);
    if (rarity === "legendary") break;
    hatchesSinceLegendary += 1;
    if (rarity === "rare") {
      hatchesSinceRare = 0;
      break;
    }
    hatchesSinceRare += 1;
  }
  return { hatchesSinceRare, hatchesSinceLegendary };
}

/**
 * Weighted hatch pool (independent from discovery). Unseen species are
 * more likely inside their tier, but the whole roster stays eligible.
 * Reward is locked at egg creation — never re-roll for an existing eggId.
 */
export function pickHatchReward(input: {
  seed: string;
  eggId: string;
  roster: CreatureDefinition[];
  /** Session discoveries so far */
  discoveredIds: string[];
  /** Class-level codex / prior hatches */
  classKnownIds?: string[];
  /** Prior hatch creature ids, oldest first — used for pity */
  hatchedCreatureIds?: string[];
}): string {
  if (input.roster.length === 0) return "leaf-fox";
  const known = [
    ...(input.classKnownIds ?? []),
    ...input.discoveredIds,
  ];
  const pity = hatchPityFromHistory(input.hatchedCreatureIds ?? []);
  return (
    pickCreatureByRarity({
      seed: input.seed,
      salt: `egg-reward:${input.eggId}`,
      roster: input.roster,
      weights: HATCH_RARITY_WEIGHTS,
      classKnownIds: known,
      forceRarities: hatchForceRarities(pity),
    }) ?? "leaf-fox"
  );
}

export function createHatchModeEgg(input: {
  seed: string;
  targetMinutes: number;
  roster: CreatureDefinition[];
  discoveredIds: string[];
  classKnownIds?: string[];
  hatchedCreatureIds?: string[];
  eggId?: string;
}): EggProgress {
  const eggId = input.eggId ?? `egg_${input.seed}_hatch`;
  const targetSeconds = clampHatchMinutes(input.targetMinutes) * 60;
  return {
    eggId,
    kind: "hatch",
    present: true,
    stagePercent: 0,
    effectiveSeconds: 0,
    targetSeconds,
    variant: pickEggVariant(input.seed, eggId),
    rewardCreatureId: pickHatchReward({
      seed: input.seed,
      eggId,
      roster: input.roster,
      discoveredIds: input.discoveredIds,
      classKnownIds: input.classKnownIds,
      hatchedCreatureIds: input.hatchedCreatureIds,
    }),
    revealState: "none",
    completed: false,
  };
}

export function createFusionEgg(input: {
  seed: string;
  hatchAfterMinutes: number;
  roster: CreatureDefinition[];
  discoveredIds: string[];
  classKnownIds?: string[];
  hatchedCreatureIds?: string[];
  eggId?: string;
}): EggProgress {
  const eggId = input.eggId ?? `egg_${input.seed}_fusion`;
  const targetSeconds = Math.max(1, input.hatchAfterMinutes * 60);
  return {
    eggId,
    kind: "fusion",
    present: true,
    stagePercent: 0,
    effectiveSeconds: 0,
    targetSeconds,
    variant: pickEggVariant(input.seed, eggId),
    rewardCreatureId: pickHatchReward({
      seed: input.seed,
      eggId,
      roster: input.roster,
      discoveredIds: input.discoveredIds,
      classKnownIds: input.classKnownIds,
      hatchedCreatureIds: input.hatchedCreatureIds,
    }),
    revealState: "none",
    completed: false,
  };
}

export function initialEggForStart(input: {
  mode: SessionMode;
  settings: AppSettings;
  seed: string;
  roster: CreatureDefinition[];
  discoveredIds?: string[];
  classKnownIds?: string[];
  hatchedCreatureIds?: string[];
  pending?: EggProgress | null;
}): EggProgress | null {
  // Continue: never re-roll reward / variant / targets.
  if (input.pending && !input.pending.completed) {
    return {
      ...input.pending,
      revealState: "none",
      completed: false,
      present: true,
    };
  }
  if (input.mode === "hatch") {
    return createHatchModeEgg({
      seed: input.seed,
      targetMinutes: input.settings.hatch.hatchModeTargetMinutes,
      roster: input.roster,
      discoveredIds: input.discoveredIds ?? [],
      classKnownIds: input.classKnownIds,
      hatchedCreatureIds: input.hatchedCreatureIds,
    });
  }
  return null;
}

/**
 * Advance egg / fusion using newly accumulated effective seconds.
 *
 * Settings rules while a session is active:
 * - fusionEnabled / fusion timings affect only whether a *new* fusion egg can appear.
 * - Once an egg exists, targetSeconds / reward / variant are frozen on the egg.
 * - hatchModeTargetMinutes applies only when creating a new Hatch Mode egg.
 */
export function advanceEgg(input: {
  session: SessionState;
  settings: AppSettings;
  accrueSeconds: number;
  roster: CreatureDefinition[];
  classKnownIds?: string[];
  hatchedCreatureIds?: string[];
}): { egg: EggProgress | null; events: HatchGameplayEvent[] } {
  const events: HatchGameplayEvent[] = [];
  let egg = input.session.egg;

  if (input.accrueSeconds <= 0) {
    return { egg, events };
  }

  // Fusion: mysterious egg appears after N minutes of effective quiet (discovery mode only).
  if (
    !egg &&
    input.session.mode === "discovery" &&
    input.settings.fusionEnabled
  ) {
    const appearAt = Math.max(1, input.settings.hatch.fusionEggAfterMinutes * 60);
    if (input.session.effectiveQuietSeconds + 1e-9 >= appearAt) {
      egg = createFusionEgg({
        seed: input.session.seed,
        hatchAfterMinutes: input.settings.hatch.fusionHatchAfterMinutes,
        roster: input.roster,
        discoveredIds: input.session.discoveredIds,
        classKnownIds: input.classKnownIds,
        hatchedCreatureIds: input.hatchedCreatureIds,
      });
      events.push({ type: "egg-appeared", eggId: egg.eggId });
      return { egg, events };
    }
    return { egg, events };
  }

  if (!egg || !egg.present || egg.completed) {
    return { egg, events };
  }

  const nextSeconds = Math.min(
    egg.targetSeconds,
    egg.effectiveSeconds + input.accrueSeconds,
  );
  if (nextSeconds + 1e-12 < egg.effectiveSeconds) {
    return { egg, events };
  }

  const prevStage = egg.stagePercent;
  const nextStage = stageFromProgress(nextSeconds, egg.targetSeconds);
  egg = {
    ...egg,
    effectiveSeconds: nextSeconds,
    stagePercent: nextStage,
  };

  if (nextStage !== prevStage) {
    events.push({
      type: "egg-stage",
      eggId: egg.eggId,
      stagePercent: nextStage,
    });
  }

  if (nextStage >= 100 && !egg.completed) {
    egg = {
      ...egg,
      completed: true,
      revealState: "revealing" satisfies EggRevealState,
      stagePercent: 100,
      effectiveSeconds: egg.targetSeconds,
    };
    events.push({
      type: "hatch-completed",
      eggId: egg.eggId,
      creatureId: egg.rewardCreatureId,
    });
  }

  return { egg, events };
}

/** Dismiss reveal and remove the hatched egg from the scene. */
export function dismissEggReveal(egg: EggProgress | null): EggProgress | null {
  if (!egg || !egg.completed) return egg;
  return { ...egg, revealState: "dismissed", present: false };
}

/** Defer reveal — hide card but keep reward recoverable; remove egg sprite. */
export function deferEggReveal(egg: EggProgress | null): EggProgress | null {
  if (!egg || !egg.completed) return egg;
  return { ...egg, revealState: "deferred", present: false };
}

/** Re-open a deferred hatch reveal card. */
export function showDeferredEggReveal(egg: EggProgress | null): EggProgress | null {
  if (!egg || !egg.completed || egg.revealState !== "deferred") return egg;
  return { ...egg, revealState: "awaiting", present: false };
}

export function abandonEgg(): null {
  return null;
}

/** @deprecated use buildPendingEggSave from class-store */
export function serializePendingEgg(egg: EggProgress): EggProgress {
  return {
    ...egg,
    revealState: "none",
    completed: false,
  };
}

/**
 * Resolve egg sprite URL. Prefers formal `stages` art when present;
 * otherwise maps Batch 01 design variants as temporary stage cues.
 */
export function resolveEggSprite(
  egg: EggProgress,
  manifest: {
    variants: {
      gold: { url: string; placeholder: boolean };
      blue: { url: string; placeholder: boolean };
      star: { url: string; placeholder: boolean };
      hatched: { url: string; placeholder: boolean };
    };
    stages?: {
      stage0: { url: string; placeholder: boolean };
      stage20: { url: string; placeholder: boolean };
      stage50: { url: string; placeholder: boolean };
      stage80: { url: string; placeholder: boolean };
    };
  },
): { url: string; placeholder: boolean } {
  if (egg.completed || egg.stagePercent >= 100) {
    return {
      url: manifest.variants.hatched.url,
      placeholder: manifest.variants.hatched.placeholder,
    };
  }
  if (manifest.stages) {
    if (egg.stagePercent >= 80) return manifest.stages.stage80;
    if (egg.stagePercent >= 50) return manifest.stages.stage50;
    if (egg.stagePercent >= 20) return manifest.stages.stage20;
    return manifest.stages.stage0;
  }
  if (egg.stagePercent >= 80) {
    return {
      url: manifest.variants.star.url,
      placeholder: manifest.variants.star.placeholder,
    };
  }
  if (egg.stagePercent >= 50) {
    return {
      url: manifest.variants.blue.url,
      placeholder: manifest.variants.blue.placeholder,
    };
  }
  const chosen = manifest.variants[egg.variant] ?? manifest.variants.gold;
  return { url: chosen.url, placeholder: chosen.placeholder };
}
