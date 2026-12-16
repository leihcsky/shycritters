import type { CreatureDefinition } from "@/lib/types/creatures";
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

export function pickHatchReward(input: {
  seed: string;
  eggId: string;
  roster: CreatureDefinition[];
  discoveredIds: string[];
}): string {
  const remaining = input.roster.filter((c) => !input.discoveredIds.includes(c.id));
  const pool = remaining.length > 0 ? remaining : input.roster;
  if (pool.length === 0) return "leaf-fox";
  return pool[hashPick(input.seed, `egg-reward:${input.eggId}`, pool.length)]!.id;
}

export function createHatchModeEgg(input: {
  seed: string;
  targetMinutes: number;
  roster: CreatureDefinition[];
  discoveredIds: string[];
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
  pending?: EggProgress | null;
}): EggProgress | null {
  if (input.pending && !input.pending.completed) {
    return {
      ...input.pending,
      revealState: "none",
    };
  }
  if (input.mode === "hatch") {
    return createHatchModeEgg({
      seed: input.seed,
      targetMinutes: input.settings.hatch.hatchModeTargetMinutes,
      roster: input.roster,
      discoveredIds: input.discoveredIds ?? [],
    });
  }
  return null;
}

/**
 * Advance egg / fusion using newly accumulated effective seconds.
 * Pause / loud / hidden are already gated by the caller (only pass accrueSeconds > 0
 * when time is allowed to count). Progress never goes backwards.
 */
export function advanceEgg(input: {
  session: SessionState;
  settings: AppSettings;
  accrueSeconds: number;
  roster: CreatureDefinition[];
}): { egg: EggProgress | null; events: HatchGameplayEvent[] } {
  const events: HatchGameplayEvent[] = [];
  let egg = input.session.egg;

  if (input.accrueSeconds <= 0) {
    return { egg, events };
  }

  // Fusion: mysterious egg appears after N minutes of effective quiet (discovery mode).
  if (
    !egg &&
    input.session.mode === "discovery" &&
    input.settings.fusionEnabled
  ) {
    // Allow fractional minutes in tests; floor at 1 second of effective time.
    const appearAt = Math.max(1, input.settings.hatch.fusionEggAfterMinutes * 60);
    if (input.session.effectiveQuietSeconds + 1e-9 >= appearAt) {
      egg = createFusionEgg({
        seed: input.session.seed,
        hatchAfterMinutes: input.settings.hatch.fusionHatchAfterMinutes,
        roster: input.roster,
        discoveredIds: input.session.discoveredIds,
      });
      events.push({ type: "egg-appeared", eggId: egg.eggId });
      // Newly appeared egg does not inherit prior quiet time toward hatch.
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
  // Never regress.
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

export function dismissEggReveal(egg: EggProgress | null): EggProgress | null {
  if (!egg || !egg.completed) return egg;
  return { ...egg, revealState: "dismissed" };
}

export function deferEggReveal(egg: EggProgress | null): EggProgress | null {
  if (!egg || !egg.completed) return egg;
  return { ...egg, revealState: "deferred" };
}

export function abandonEgg(): null {
  return null;
}

/** Snapshot suitable for local pending-egg persistence (refresh-safe reward). */
export function serializePendingEgg(egg: EggProgress): EggProgress {
  return {
    ...egg,
    revealState: "none",
  };
}
