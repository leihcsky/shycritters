import type {
  ClassProgress,
  HatchRecord,
  PendingEggSave,
} from "@/lib/types/class";
import {
  CLASS_PROGRESS_VERSION,
  PENDING_EGG_VERSION,
} from "@/lib/types/class";
import type { EggProgress, SessionMode } from "@/lib/types/session";
import type { DiscoveredCreature } from "@/lib/types/creatures";

/** Normalize / migrate any stored progress blob to current schema. */
export function migrateClassProgress(
  classId: string,
  raw: unknown,
): ClassProgress {
  const base: ClassProgress = {
    version: CLASS_PROGRESS_VERSION,
    classId,
    discoveries: [],
    hatches: [],
    habitats: [],
    pendingEgg: null,
  };

  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<ClassProgress> & {
    pendingEgg?: PendingEggSave | (PendingEggSave & { mode?: string }) | null;
  };

  const discoveries = Array.isArray(data.discoveries) ? data.discoveries : [];
  const habitats = Array.isArray(data.habitats) ? data.habitats : [];
  const hatches = Array.isArray(data.hatches)
    ? data.hatches.filter(isHatchRecord)
    : [];

  return {
    version: CLASS_PROGRESS_VERSION,
    classId: typeof data.classId === "string" ? data.classId : classId,
    discoveries,
    hatches,
    habitats,
    pendingEgg: migratePendingEgg(classId, data.pendingEgg ?? null),
  };
}

function isHatchRecord(value: unknown): value is HatchRecord {
  if (!value || typeof value !== "object") return false;
  const r = value as HatchRecord;
  return (
    typeof r.eggId === "string" &&
    typeof r.creatureId === "string" &&
    (r.kind === "fusion" || r.kind === "hatch") &&
    typeof r.sessionSeed === "string"
  );
}

export function migratePendingEgg(
  classId: string,
  raw: unknown,
): PendingEggSave | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Partial<PendingEggSave> & { egg?: Partial<EggProgress> };
  const egg = data.egg;
  if (!egg || typeof egg !== "object") return null;
  if (typeof egg.eggId !== "string" || typeof egg.rewardCreatureId !== "string") {
    return null;
  }
  if (egg.completed) return null;

  const mode: "discovery" | "hatch" =
    data.mode === "hatch" || egg.kind === "hatch" ? "hatch" : "discovery";

  const normalizedEgg: EggProgress = {
    eggId: egg.eggId,
    kind: egg.kind === "fusion" ? "fusion" : "hatch",
    present: egg.present !== false,
    stagePercent: (egg.stagePercent as EggProgress["stagePercent"]) ?? 0,
    effectiveSeconds: Number(egg.effectiveSeconds) || 0,
    targetSeconds: Math.max(1, Number(egg.targetSeconds) || 1),
    variant: egg.variant === "blue" || egg.variant === "star" ? egg.variant : "gold",
    rewardCreatureId: egg.rewardCreatureId,
    revealState: "none",
    completed: false,
  };

  return {
    version: PENDING_EGG_VERSION,
    classId: typeof data.classId === "string" ? data.classId : classId,
    sceneId: typeof data.sceneId === "string" ? data.sceneId : "forest",
    sessionSeed: typeof data.sessionSeed === "string" ? data.sessionSeed : "",
    mode,
    egg: normalizedEgg,
    savedAt:
      typeof data.savedAt === "string" ? data.savedAt : new Date().toISOString(),
  };
}

export function buildPendingEggSave(input: {
  classId: string;
  sceneId: string;
  sessionSeed: string;
  mode: Extract<SessionMode, "discovery" | "hatch">;
  egg: EggProgress;
}): PendingEggSave {
  return {
    version: PENDING_EGG_VERSION,
    classId: input.classId,
    sceneId: input.sceneId,
    sessionSeed: input.sessionSeed,
    mode: input.mode,
    egg: {
      ...input.egg,
      revealState: "none",
      completed: false,
    },
    savedAt: new Date().toISOString(),
  };
}

export type CompleteHatchResult =
  | { ok: true; alreadyCompleted: boolean; record: HatchRecord }
  | { ok: false; error: string };

/**
 * Single atomic hatch completion against one progress snapshot:
 * hatch record (eggId idempotent) + species discovery + clear pending egg.
 */
export function applyCompleteHatch(
  progress: ClassProgress,
  input: {
    egg: EggProgress;
    sceneId: string;
    sessionSeed: string;
    completedAt?: string;
  },
): { progress: ClassProgress; result: CompleteHatchResult } {
  const completedAt = input.completedAt ?? new Date().toISOString();
  const existing = progress.hatches.find((h) => h.eggId === input.egg.eggId);

  if (existing) {
    const discoveries = ensureDiscovery(progress.discoveries, {
      creatureId: existing.creatureId,
      discoveredAt: existing.completedAt,
      source: "hatch",
      sessionSeed: existing.sessionSeed,
    });
    return {
      progress: {
        ...progress,
        discoveries,
        pendingEgg: null,
      },
      result: { ok: true, alreadyCompleted: true, record: existing },
    };
  }

  const record: HatchRecord = {
    eggId: input.egg.eggId,
    creatureId: input.egg.rewardCreatureId,
    kind: input.egg.kind,
    variant: input.egg.variant,
    sceneId: input.sceneId,
    sessionSeed: input.sessionSeed,
    completedAt,
    source: "hatch",
  };

  const discoveries = ensureDiscovery(progress.discoveries, {
    creatureId: record.creatureId,
    discoveredAt: completedAt,
    source: "hatch",
    sessionSeed: input.sessionSeed,
  });

  return {
    progress: {
      ...progress,
      version: CLASS_PROGRESS_VERSION,
      hatches: [...progress.hatches, record],
      discoveries,
      pendingEgg: null,
    },
    result: { ok: true, alreadyCompleted: false, record },
  };
}

function ensureDiscovery(
  discoveries: DiscoveredCreature[],
  entry: DiscoveredCreature,
): DiscoveredCreature[] {
  if (discoveries.some((d) => d.creatureId === entry.creatureId)) {
    return discoveries;
  }
  return [...discoveries, entry];
}

/** Species ids already known to this class (codex history). */
export function classKnownCreatureIds(progress: ClassProgress): string[] {
  const ids = new Set<string>();
  for (const d of progress.discoveries) ids.add(d.creatureId);
  for (const h of progress.hatches) ids.add(h.creatureId);
  return [...ids];
}
