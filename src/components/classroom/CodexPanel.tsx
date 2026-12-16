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
}

export function CodexPanel({
  entries,
  discoveredCount,
  totalCount,
}: CodexPanelProps) {
  return (
    <div>
      <p className={styles.hint}>
        Collection {discoveredCount}/{totalCount}. Species are listed once —
        habitat residents are separate.
      </p>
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
              <strong>{entry.discovered ? entry.name : "Undiscovered"}</strong>
              {entry.discovered ? (
                <>
                  <p className={styles.hint}>{entry.intro}</p>
                  <p className={styles.hint}>
                    First found{" "}
                    {entry.discoveredAt
                      ? new Date(entry.discoveredAt).toLocaleDateString()
                      : "—"}
                    {entry.source ? ` · via ${entry.source}` : ""}
                  </p>
                </>
              ) : (
                <p className={styles.hint}>Keep the room calm to discover more.</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
