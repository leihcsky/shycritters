"use client";

import type { HabitatProgress } from "@/lib/types";
import { HABITAT_DECOR_INTERVAL_SECONDS } from "@/lib/types";
import styles from "./classroom.module.css";

interface HabitatPanelProps {
  habitat: HabitatProgress;
  decor: Array<{
    id: string;
    unlocked: boolean;
    url: string;
    name: string;
  }>;
  residents: Array<{
    residentId: string;
    name: string;
    spriteUrl: string;
    arrivedAt: string;
    rarityLabel?: string;
  }>;
  fullyGrown: boolean;
}

export function HabitatPanel({
  habitat,
  decor,
  residents,
  fullyGrown,
}: HabitatPanelProps) {
  const towardNext = Math.min(
    HABITAT_DECOR_INTERVAL_SECONDS,
    habitat.effectiveSecondsRemainder,
  );
  const pct = fullyGrown
    ? 100
    : Math.round((towardNext / HABITAT_DECOR_INTERVAL_SECONDS) * 100);

  return (
    <div>
      <p className={styles.hint}>
        Hatch rewards become permanent residents. Discovery sightings stay in the
        codex and do not add residents.
      </p>

      <div className={styles.field}>
        <label>Decor progress</label>
        {fullyGrown ? (
          <p className={styles.hint}>
            <strong>Habitat fully grown</strong> — all preset decor unlocked.
            Effective quiet time still accumulates for future content.
          </p>
        ) : (
          <>
            <div className={styles.meter} title="Toward next decor unlock">
              <div className={styles.meterFill} style={{ width: `${pct}%` }} />
            </div>
            <p className={styles.hint}>
              {Math.floor(towardNext)}/{HABITAT_DECOR_INTERVAL_SECONDS}s
              effective quiet toward next unlock (remainder carries across
              sessions).
            </p>
          </>
        )}
      </div>

      <h3 className={styles.panelSectionTitle}>Unlocked decor</h3>
      <ul className={styles.codexList}>
        {decor.map((d) => (
          <li key={d.id} className={styles.codexRow}>
            <div
              className={`${styles.codexThumb} ${
                d.unlocked ? "" : styles.codexSilhouette
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.url} alt={d.unlocked ? d.name : "Locked decor"} />
            </div>
            <div>
              <strong>{d.unlocked ? d.name : "Locked"}</strong>
              <p className={styles.hint}>{d.id}</p>
            </div>
          </li>
        ))}
      </ul>

      <h3 className={styles.panelSectionTitle}>
        Residents ({residents.length})
      </h3>
      {residents.length === 0 ? (
        <p className={styles.hint}>No hatch residents yet.</p>
      ) : (
        <ul className={styles.codexList}>
          {residents.map((r) => (
            <li key={r.residentId} className={styles.codexRow}>
              <div className={styles.codexThumb}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.spriteUrl} alt={r.name} />
              </div>
              <div>
                <strong>{r.name}</strong>
                <p className={styles.hint}>
                  {r.rarityLabel ? `${r.rarityLabel} · ` : ""}
                  Arrived {new Date(r.arrivedAt).toLocaleDateString()}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
