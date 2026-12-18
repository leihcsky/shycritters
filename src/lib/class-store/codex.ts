import type { ClassProgress } from "@/lib/types/class";
import type { CreatureDefinition } from "@/lib/types/creatures";
import type { DiscoveredCreature } from "@/lib/types/creatures";
import {
  RARITY_LABEL,
  rarityForCreature,
  type CreatureRarity,
} from "@/lib/creature-registry/rarity";

export interface CodexEntryView {
  creatureId: string;
  name: string;
  intro: string;
  discovered: boolean;
  discoveredAt: string | null;
  source: DiscoveredCreature["source"] | null;
  count: number;
  rarity: CreatureRarity;
  rarityLabel: string;
  /** Undiscovered entries sort first per PRD */
  sortRank: number;
}

export function codexCollectionStats(entries: CodexEntryView[]): {
  discoveredCount: number;
  totalCount: number;
  sightingCount: number;
} {
  return {
    discoveredCount: entries.filter((e) => e.discovered).length,
    totalCount: entries.length,
    sightingCount: entries.reduce((sum, e) => sum + e.count, 0),
  };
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
    const rarity = rarityForCreature(c.id);
    return {
      creatureId: c.id,
      name: found ? c.name : "???",
      intro: found ? c.intro : "A shy visitor. Keep the room calm to meet them.",
      discovered: Boolean(found),
      discoveredAt: found?.discoveredAt ?? null,
      source: found?.source ?? null,
      count: found ? Math.max(1, found.count ?? 1) : 0,
      rarity,
      rarityLabel: found ? RARITY_LABEL[rarity] : "Unknown",
      sortRank: found ? 1 : 0,
    };
  });

  return entries.sort((a, b) => {
    if (a.sortRank !== b.sortRank) return a.sortRank - b.sortRank;
    if (!a.discoveredAt || !b.discoveredAt) return a.name.localeCompare(b.name);
    return a.discoveredAt.localeCompare(b.discoveredAt);
  });
}
