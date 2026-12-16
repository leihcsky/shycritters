import type { ClassProgress } from "@/lib/types/class";
import type { CreatureDefinition } from "@/lib/types/creatures";
import type { DiscoveredCreature } from "@/lib/types/creatures";

export interface CodexEntryView {
  creatureId: string;
  name: string;
  intro: string;
  discovered: boolean;
  discoveredAt: string | null;
  source: DiscoveredCreature["source"] | null;
  /** Undiscovered entries sort first per PRD */
  sortRank: number;
}

/**
 * Build codex rows: one per species (creatureId), not per resident.
 * Undiscovered first, then by discovery date.
 */
export function buildCodexEntries(
  progress: ClassProgress,
  roster: CreatureDefinition[],
): CodexEntryView[] {
  const byId = new Map<string, DiscoveredCreature>();
  for (const d of progress.discoveries) {
    if (!byId.has(d.creatureId)) byId.set(d.creatureId, d);
  }
  // Hatches that somehow lack a discovery row still count as found.
  for (const h of progress.hatches) {
    if (!byId.has(h.creatureId)) {
      byId.set(h.creatureId, {
        creatureId: h.creatureId,
        discoveredAt: h.completedAt,
        source: "hatch",
        sessionSeed: h.sessionSeed,
      });
    }
  }

  const entries: CodexEntryView[] = roster.map((c) => {
    const found = byId.get(c.id);
    return {
      creatureId: c.id,
      name: c.name,
      intro: c.intro,
      discovered: Boolean(found),
      discoveredAt: found?.discoveredAt ?? null,
      source: found?.source ?? null,
      sortRank: found ? 1 : 0,
    };
  });

  return entries.sort((a, b) => {
    if (a.sortRank !== b.sortRank) return a.sortRank - b.sortRank;
    if (!a.discoveredAt || !b.discoveredAt) return a.name.localeCompare(b.name);
    return a.discoveredAt.localeCompare(b.discoveredAt);
  });
}
