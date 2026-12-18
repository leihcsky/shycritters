import type {
  ClassProgress,
  HabitatProgress,
  HatchRecord,
  PendingEggSave,
} from "@/lib/types/class";
import {
  CLASS_PROGRESS_VERSION,
  HABITAT_DECOR_INTERVAL_SECONDS,
  PENDING_EGG_VERSION,
} from "@/lib/types/class";
import type { EggProgress, SessionMode } from "@/lib/types/session";
import type { DiscoveredCreature, HabitatResident } from "@/lib/types/creatures";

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
    revision: 0,
  };

  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<ClassProgress> & {
    pendingEgg?: PendingEggSave | null;
  };

  const discoveries = mergeDiscoveries(
    Array.isArray(data.discoveries)
      ? (data.discoveries
          .map(normalizeDiscovery)
          .filter(Boolean) as DiscoveredCreature[])
      : [],
  );
  const hatches = Array.isArray(data.hatches)
    ? data.hatches.filter(isHatchRecord)
    : [];
  const habitats = Array.isArray(data.habitats)
    ? data.habitats.map((h) => migrateHabitat(classId, h))
    : [];

  let progress: ClassProgress = {
    version: CLASS_PROGRESS_VERSION,
    classId: typeof data.classId === "string" ? data.classId : classId,
    discoveries,
    hatches,
    habitats,
    pendingEgg: migratePendingEgg(classId, data.pendingEgg ?? null),
    revision: Math.max(0, Number((data as { revision?: number }).revision) || 0),
  };

  // Backfill residents from Phase 2.1 hatch history (eggId idempotent).
  progress = syncResidentsFromHatches(progress);
  return progress;
}

function migrateHabitat(classId: string, raw: unknown): HabitatProgress {
  if (!raw || typeof raw !== "object") {
    return emptyHabitat(classId, "forest");
  }
  const data = raw as Partial<HabitatProgress>;
  const sceneId = typeof data.sceneId === "string" ? data.sceneId : "forest";
  const residents = Array.isArray(data.residents)
    ? data.residents.map(normalizeResident).filter(Boolean) as HabitatResident[]
    : [];
  return {
    classId: typeof data.classId === "string" ? data.classId : classId,
    sceneId,
    effectiveSecondsRemainder: Math.max(
      0,
      Number(data.effectiveSecondsRemainder) || 0,
    ),
    unlockedDecorIds: Array.isArray(data.unlockedDecorIds)
      ? data.unlockedDecorIds.filter((id) => typeof id === "string")
      : [],
    residents,
    committedQuietBySeed:
      data.committedQuietBySeed && typeof data.committedQuietBySeed === "object"
        ? { ...data.committedQuietBySeed }
        : {},
  };
}

/** One row per species; duplicate legacy rows keep the earliest first-find. */
function mergeDiscoveries(list: DiscoveredCreature[]): DiscoveredCreature[] {
  const byId = new Map<string, DiscoveredCreature>();
  for (const d of list) {
    const prev = byId.get(d.creatureId);
    if (!prev) {
      byId.set(d.creatureId, d);
      continue;
    }
    const first = prev.discoveredAt <= d.discoveredAt ? prev : d;
    const lastCandidates = [
      prev.lastDiscoveredAt ?? prev.discoveredAt,
      d.lastDiscoveredAt ?? d.discoveredAt,
    ].sort();
    byId.set(d.creatureId, {
      ...first,
      count: Math.max(1, prev.count ?? 1) + Math.max(1, d.count ?? 1),
      lastDiscoveredAt: lastCandidates[lastCandidates.length - 1],
    });
  }
  return [...byId.values()];
}

function normalizeDiscovery(raw: unknown): DiscoveredCreature | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Partial<DiscoveredCreature>;
  if (typeof d.creatureId !== "string") return null;
  const discoveredAt =
    typeof d.discoveredAt === "string" ? d.discoveredAt : new Date().toISOString();
  const count = Math.max(1, Math.floor(Number(d.count) || 1));
  return {
    creatureId: d.creatureId,
    discoveredAt,
    source: d.source === "hatch" ? "hatch" : "discovery",
    sessionSeed: typeof d.sessionSeed === "string" ? d.sessionSeed : "",
    count,
    lastDiscoveredAt:
      typeof d.lastDiscoveredAt === "string" ? d.lastDiscoveredAt : discoveredAt,
  };
}

function normalizeResident(raw: unknown): HabitatResident | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<HabitatResident> & { creatureId?: string };
  if (typeof r.creatureId !== "string") return null;
  const eggId = typeof r.eggId === "string" ? r.eggId : undefined;
  const residentId =
    typeof r.residentId === "string"
      ? r.residentId
      : eggId ?? `legacy_${r.creatureId}_${r.arrivedAt ?? "0"}`;
  return {
    residentId,
    eggId,
    creatureId: r.creatureId,
    arrivedAt:
      typeof r.arrivedAt === "string" ? r.arrivedAt : new Date().toISOString(),
    source: r.source === "discovery" ? "discovery" : "hatch",
    sceneId: typeof r.sceneId === "string" ? r.sceneId : "forest",
  };
}

export function emptyHabitat(classId: string, sceneId: string): HabitatProgress {
  return {
    classId,
    sceneId,
    effectiveSecondsRemainder: 0,
    unlockedDecorIds: [],
    residents: [],
    committedQuietBySeed: {},
  };
}

export function bumpRevision(progress: ClassProgress): ClassProgress {
  return { ...progress, revision: (progress.revision ?? 0) + 1 };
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

function clearPendingIfMatches(
  pending: PendingEggSave | null,
  eggId: string,
): PendingEggSave | null {
  if (!pending) return null;
  if (pending.egg.eggId === eggId) return null;
  // Different egg in progress — leave it alone.
  return pending;
}

/**
 * Ensure habitat residents exist for every HatchRecord (eggId idempotent).
 * Compatible with Phase 2.1 hatch history that had no residents yet.
 */
export function syncResidentsFromHatches(progress: ClassProgress): ClassProgress {
  let habitats = [...progress.habitats];
  let changed = false;

  for (const hatch of progress.hatches) {
    let habitat = habitats.find((h) => h.sceneId === hatch.sceneId);
    if (!habitat) {
      habitat = emptyHabitat(progress.classId, hatch.sceneId);
      habitats = [...habitats, habitat];
      changed = true;
    }
    if (habitat.residents.some((r) => r.eggId === hatch.eggId || r.residentId === hatch.eggId)) {
      continue;
    }
    const resident: HabitatResident = {
      residentId: hatch.eggId,
      eggId: hatch.eggId,
      creatureId: hatch.creatureId,
      arrivedAt: hatch.completedAt,
      source: "hatch",
      sceneId: hatch.sceneId,
    };
    habitats = habitats.map((h) =>
      h.sceneId === habitat!.sceneId
        ? { ...h, residents: [...h.residents, resident] }
        : h,
    );
    changed = true;
  }

  if (!changed) return progress;
  // Schema backfill only — do not bump revision or old localStorage can look
  // "newer" than IndexedDB during migration comparison.
  return {
    ...progress,
    version: CLASS_PROGRESS_VERSION,
    habitats,
  };
}

/**
 * Single atomic hatch completion against one progress snapshot:
 * hatch record (eggId idempotent) + species discovery + resident +
 * clear pending only when pending.eggId matches.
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
    const discoveries = ensureDiscovery(
      progress.discoveries,
      {
        creatureId: existing.creatureId,
        discoveredAt: existing.completedAt,
        source: "hatch",
        sessionSeed: existing.sessionSeed,
      },
      { incrementIfPresent: false },
    );
    let next: ClassProgress = bumpRevision({
      ...progress,
      discoveries,
      pendingEgg: clearPendingIfMatches(progress.pendingEgg, input.egg.eggId),
    });
    next = syncResidentsFromHatches(next);
    return {
      progress: next,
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

  let next: ClassProgress = bumpRevision({
    ...progress,
    version: CLASS_PROGRESS_VERSION,
    hatches: [...progress.hatches, record],
    discoveries,
    pendingEgg: clearPendingIfMatches(progress.pendingEgg, input.egg.eggId),
  });
  next = syncResidentsFromHatches(next);

  return {
    progress: next,
    result: { ok: true, alreadyCompleted: false, record },
  };
}

/**
 * Commit session effective quiet time into habitat remainder / decor unlocks.
 * Idempotent per sessionSeed — only the delta beyond prior commits is applied.
 */
export function applyHabitatGrowth(
  progress: ClassProgress,
  input: {
    sceneId: string;
    sessionSeed: string;
    effectiveQuietSeconds: number;
    /** Decor ids in unlock order */
    decorOrder: string[];
  },
): { progress: ClassProgress; unlockedNow: string[]; deltaSeconds: number } {
  const quiet = Math.max(0, input.effectiveQuietSeconds);
  let habitats = [...progress.habitats];
  let habitat = habitats.find((h) => h.sceneId === input.sceneId);
  if (!habitat) {
    habitat = emptyHabitat(progress.classId, input.sceneId);
    habitats = [...habitats, habitat];
  }

  const already = habitat.committedQuietBySeed[input.sessionSeed] ?? 0;
  const delta = Math.max(0, quiet - already);
  if (delta <= 0) {
    return { progress, unlockedNow: [], deltaSeconds: 0 };
  }

  let remainder = habitat.effectiveSecondsRemainder + delta;
  const unlocked = [...habitat.unlockedDecorIds];
  const unlockedNow: string[] = [];

  for (const decorId of input.decorOrder) {
    if (unlocked.includes(decorId)) continue;
    if (remainder < HABITAT_DECOR_INTERVAL_SECONDS) break;
    remainder -= HABITAT_DECOR_INTERVAL_SECONDS;
    unlocked.push(decorId);
    unlockedNow.push(decorId);
  }

  const nextHabitat: HabitatProgress = {
    ...habitat,
    effectiveSecondsRemainder: remainder,
    unlockedDecorIds: unlocked,
    committedQuietBySeed: {
      ...habitat.committedQuietBySeed,
      [input.sessionSeed]: quiet,
    },
  };

  habitats = habitats.map((h) =>
    h.sceneId === input.sceneId ? nextHabitat : h,
  );
  if (!habitats.some((h) => h.sceneId === input.sceneId)) {
    habitats.push(nextHabitat);
  }

  return {
    progress: bumpRevision({
      ...progress,
      version: CLASS_PROGRESS_VERSION,
      habitats,
    }),
    unlockedNow,
    deltaSeconds: delta,
  };
}

export function getHabitat(
  progress: ClassProgress,
  sceneId: string,
): HabitatProgress {
  return (
    progress.habitats.find((h) => h.sceneId === sceneId) ??
    emptyHabitat(progress.classId, sceneId)
  );
}

export function applyDiscoverySighting(
  discoveries: DiscoveredCreature[],
  entry: DiscoveredCreature,
  opts?: { incrementIfPresent?: boolean },
): DiscoveredCreature[] {
  const increment = opts?.incrementIfPresent !== false;
  const idx = discoveries.findIndex((d) => d.creatureId === entry.creatureId);
  if (idx < 0) {
    return [
      ...discoveries,
      {
        ...entry,
        count: Math.max(1, entry.count ?? 1),
        lastDiscoveredAt: entry.lastDiscoveredAt ?? entry.discoveredAt,
      },
    ];
  }
  if (!increment) return discoveries;
  const prev = discoveries[idx]!;
  const next = [...discoveries];
  next[idx] = {
    ...prev,
    count: Math.max(1, prev.count ?? 1) + 1,
    lastDiscoveredAt: entry.discoveredAt,
  };
  return next;
}

function ensureDiscovery(
  discoveries: DiscoveredCreature[],
  entry: DiscoveredCreature,
  opts?: { incrementIfPresent?: boolean },
): DiscoveredCreature[] {
  return applyDiscoverySighting(discoveries, entry, opts);
}

/** Species ids already known to this class (codex history). */
export function classKnownCreatureIds(progress: ClassProgress): string[] {
  const ids = new Set<string>();
  for (const d of progress.discoveries) ids.add(d.creatureId);
  for (const h of progress.hatches) ids.add(h.creatureId);
  return [...ids];
}

export interface CodexEntry {
  creatureId: string;
  discovered: boolean;
  discoveredAt: string | null;
  source: DiscoveredCreature["source"] | null;
}
