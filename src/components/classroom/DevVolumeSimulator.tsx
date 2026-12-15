"use client";

import type { SimulatedVolumePattern } from "@/lib/audio-engine";
import styles from "./classroom.module.css";

const PATTERNS: SimulatedVolumePattern[] = [
  "silent",
  "quiet",
  "partner",
  "spike",
  "jitter",
  "sustained-loud",
  "recovering",
];

interface DevVolumeSimulatorProps {
  level: number;
  pattern: SimulatedVolumePattern;
  onPatternChange: (pattern: SimulatedVolumePattern) => void;
  onLevelChange: (level: number) => void;
}

export function DevVolumeSimulator({
  level,
  pattern,
  onPatternChange,
  onLevelChange,
}: DevVolumeSimulatorProps) {
  return (
    <div className={styles.simRow}>
      <p className={styles.hint}>
        Simulated input only — no microphone. Marked for Phase 0B testing.
      </p>
      <label htmlFor="sim-pattern">Pattern</label>
      <select
        id="sim-pattern"
        value={pattern}
        onChange={(e) =>
          onPatternChange(e.target.value as SimulatedVolumePattern)
        }
      >
        {PATTERNS.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <label htmlFor="sim-level">Manual level ({Math.round(level)})</label>
      <input
        id="sim-level"
        type="range"
        min={0}
        max={100}
        value={Math.round(level)}
        onChange={(e) => onLevelChange(Number(e.target.value))}
      />
    </div>
  );
}
