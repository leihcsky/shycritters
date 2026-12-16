"use client";

import type { SessionMode, SessionPhase } from "@/lib/types";
import styles from "./classroom.module.css";

interface TeacherControlsProps {
  phase: SessionPhase;
  mode: SessionMode;
  fullscreen: boolean;
  sfxMuted: boolean;
  showSimulator: boolean;
  startDisabled?: boolean;
  startDisabledReason?: string | null;
  onModeChange: (mode: "discovery" | "hatch") => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onReset: () => void;
  onToggleSfx: () => void;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
  onOpenClass: () => void;
  onOpenCodex: () => void;
  onOpenHabitat: () => void;
  onOpenSimulator: () => void;
  hideChrome: boolean;
  onRevealChrome?: () => void;
}

export function TeacherControls({
  phase,
  mode,
  fullscreen,
  sfxMuted,
  showSimulator,
  startDisabled,
  startDisabledReason,
  onModeChange,
  onStart,
  onPause,
  onResume,
  onEnd,
  onReset,
  onToggleSfx,
  onToggleFullscreen,
  onOpenSettings,
  onOpenClass,
  onOpenCodex,
  onOpenHabitat,
  onOpenSimulator,
  hideChrome,
  onRevealChrome,
}: TeacherControlsProps) {
  const running = phase === "running";
  const paused = phase === "paused";
  const requesting = phase === "requesting";
  const idleLike =
    phase === "idle" || phase === "ended" || phase === "completed" || phase === "error";

  return (
    <>
      {!hideChrome ? (
        <div className={`${styles.controls} ${styles.controlsTop}`}>
          <button type="button" className={styles.btn} onClick={onOpenClass}>
            Class
          </button>
          <button type="button" className={styles.btn} onClick={onOpenCodex}>
            Codex
          </button>
          <button type="button" className={styles.btn} onClick={onOpenHabitat}>
            Habitat
          </button>
          <button type="button" className={styles.btn} onClick={onOpenSettings}>
            Settings
          </button>
          {showSimulator ? (
            <button type="button" className={styles.btn} onClick={onOpenSimulator}>
              Sim Volume
            </button>
          ) : null}
          <button type="button" className={styles.btn} onClick={onToggleFullscreen}>
            {fullscreen ? "Exit Fullscreen" : "Fullscreen"}
          </button>
        </div>
      ) : (
        <div className={`${styles.controls} ${styles.controlsTop}`}>
          <button
            type="button"
            className={styles.btn}
            onClick={onRevealChrome}
            aria-label="Show teacher controls"
          >
            Controls
          </button>
        </div>
      )}

      <div className={styles.controls}>
        {idleLike ? (
          <div className={styles.modeToggle} role="group" aria-label="Session mode">
            <button
              type="button"
              className={`${styles.btn} ${mode === "discovery" ? styles.btnPrimary : ""}`}
              onClick={() => onModeChange("discovery")}
            >
              Discovery
            </button>
            <button
              type="button"
              className={`${styles.btn} ${mode === "hatch" ? styles.btnPrimary : ""}`}
              onClick={() => onModeChange("hatch")}
            >
              Hatch Mode
            </button>
          </div>
        ) : null}
        {idleLike ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={onStart}
            disabled={startDisabled}
            title={startDisabledReason ?? undefined}
          >
            Start
          </button>
        ) : null}
        {requesting ? (
          <button type="button" className={styles.btn} disabled>
            Requesting mic…
          </button>
        ) : null}
        {running ? (
          <button type="button" className={styles.btn} onClick={onPause}>
            Pause
          </button>
        ) : null}
        {paused ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={onResume}
          >
            Resume
          </button>
        ) : null}
        {(running || paused || requesting) ? (
          <button type="button" className={styles.btn} onClick={onToggleSfx}>
            {sfxMuted ? "SFX Off" : "SFX On"}
          </button>
        ) : null}
        {!idleLike ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnDanger}`}
            onClick={onEnd}
          >
            End
          </button>
        ) : null}
        <button type="button" className={styles.btn} onClick={onReset}>
          Reset
        </button>
        {hideChrome ? (
          <button type="button" className={styles.btn} onClick={onToggleFullscreen}>
            Exit Fullscreen
          </button>
        ) : null}
      </div>
    </>
  );
}
