import type { ClassProgress } from "@/lib/types/class";

/**
 * Multi-signal content score for choosing between LS and IDB snapshots.
 * Intentionally not hatch/resident-count-only — includes codex, decor, and growth.
 * Higher tuple wins lexicographically; callers must prefer IDB on a full tie.
 */
export function progressContentScore(progress: ClassProgress): number[] {
  const discoveryCount = progress.discoveries.length;
  const discoveryIds = new Set(
    progress.discoveries.map((d) => d.creatureId),
  ).size;
  const hatchCount = progress.hatches.length;
  const hatchIds = new Set(progress.hatches.map((h) => h.eggId)).size;
  let decorUnlocked = 0;
  let remainderSeconds = 0;
  let residents = 0;
  let committedSeeds = 0;
  for (const habitat of progress.habitats) {
    decorUnlocked += habitat.unlockedDecorIds.length;
    remainderSeconds += Math.max(0, habitat.effectiveSecondsRemainder);
    residents += habitat.residents.length;
    committedSeeds += Object.keys(habitat.committedQuietBySeed ?? {}).length;
  }
  const pending = progress.pendingEgg ? 1 : 0;
  return [
    discoveryCount,
    discoveryIds,
    decorUnlocked,
    remainderSeconds,
    hatchCount,
    hatchIds,
    residents,
    committedSeeds,
    pending,
  ];
}

/**
 * Choose which progress snapshot to keep.
 * 1) Multi-signal content score (codex / decor / growth / hatches / …).
 * 2) Higher revision as a tie-break among equal content.
 * 3) On a full tie, prefer `preferOnTie` (migration should pass `"a"` = IDB).
 *
 * Content is compared before revision so an older localStorage blob with a
 * coincidentally higher revision cannot wipe IndexedDB codex/decor/growth.
 */
export function preferProgressSnapshot(
  a: ClassProgress,
  b: ClassProgress,
  preferOnTie: "a" | "b" = "a",
): "a" | "b" {
  const scoreA = progressContentScore(a);
  const scoreB = progressContentScore(b);
  for (let i = 0; i < scoreA.length; i++) {
    if (scoreA[i] !== scoreB[i]) {
      return scoreA[i]! > scoreB[i]! ? "a" : "b";
    }
  }

  const revA = a.revision ?? 0;
  const revB = b.revision ?? 0;
  if (revA !== revB) {
    return revA > revB ? "a" : "b";
  }
  return preferOnTie;
}
