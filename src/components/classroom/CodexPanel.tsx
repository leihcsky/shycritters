"use client";

import type { CodexEntryView } from "@/lib/class-store/codex";
import styles from "./classroom.module.css";

interface CodexPanelProps {
  entries: Array<
    CodexEntryView & {
      spriteUrl?: string;
      silhouetteUrl?: string;
      placeholder?: boolean;
    }
  >;
  discoveredCount: number;
  totalCount: number;
  sightingCount: number;
}

function sourceLabel(source: CodexEntryView["source"]): string {
  if (source === "hatch") return "mystery hatch";
  if (source === "discovery") return "quiet discovery";
  return "—";
}

const RARITY_CLASS: Record<CodexEntryView["rarity"], string> = {
  common: styles.rarity_common,
  uncommon: styles.rarity_uncommon,
  rare: styles.rarity_rare,
  legendary: styles.rarity_legendary,
};

export function CodexPanel({
  entries,
  discoveredCount,
  totalCount,
  sightingCount,
}: CodexPanelProps) {
  const pct =
    totalCount > 0 ? Math.round((discoveredCount / totalCount) * 100) : 0;

  return (
    <div>
      <p className={styles.hint}>
        Collection {discoveredCount}/{totalCount} species · {sightingCount}{" "}
        sightings. Each species is listed once — habitat residents are separate.
      </p>
      <div className={styles.meter} title="Codex collection progress">
        <div className={styles.meterFill} style={{ width: `${pct}%` }} />
      </div>
      <ul className={styles.codexList}>
        {entries.map((entry) => (
          <li key={entry.creatureId} className={styles.codexRow}>
            <div
              className={`${styles.codexThumb} ${
                entry.discovered ? "" : styles.codexSilhouette
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  entry.discovered
                    ? entry.spriteUrl
                    : entry.silhouetteUrl ?? entry.spriteUrl
                }
                alt={entry.discovered ? entry.name : "Undiscovered critter"}
                draggable={false}
              />
            </div>
            <div>
              <strong>{entry.discovered ? entry.name : "???"}</strong>
              {entry.discovered ? (
                <>
                  <p className={styles.codexMeta}>
                    <span
                      className={`${styles.rarityPill} ${RARITY_CLASS[entry.rarity]}`}
                    >
                      {entry.rarityLabel}
                    </span>
                    <span>Seen {entry.count}×</span>
                  </p>
                  <p className={styles.hint}>{entry.intro}</p>
                  <p className={styles.hint}>
                    First found{" "}
                    {entry.discoveredAt
                      ? new Date(entry.discoveredAt).toLocaleDateString()
                      : "—"}
                    {` · via ${sourceLabel(entry.source)}`}
                  </p>
                </>
              ) : (
                <p className={styles.hint}>
                  A shy visitor. Keep the room calm to meet them.
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
