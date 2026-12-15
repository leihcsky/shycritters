"use client";

import type { SessionPhase } from "@/lib/types";
import styles from "./classroom.module.css";

interface TeacherControlsProps {
  phase: SessionPhase;
  fullscreen: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onReset: () => void;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
  onOpenClass: () => void;
  onOpenSimulator: () => void;
  hideChrome: boolean;
}

export function TeacherControls({
  phase,
  fullscreen,
  onStart,
  onPause,
  onResume,
  onEnd,
  onReset,
  onToggleFullscreen,
  onOpenSettings,
  onOpenClass,
  onOpenSimulator,
  hideChrome,
}: TeacherControlsProps) {
  const running = phase === "running";
  const paused = phase === "paused";
  const idleLike =
    phase === "idle" || phase === "ended" || phase === "completed" || phase === "error";

  return (
    <>
      {!hideChrome ? (
        <div className={`${styles.controls} ${styles.controlsTop}`}>
          <button type="button" className={styles.btn} onClick={onOpenClass}>
            Class
          </button>
          <button type="button" className={styles.btn} onClick={onOpenSettings}>
            Settings
          </button>
          <button type="button" className={styles.btn} onClick={onOpenSimulator}>
            Sim Volume
          </button>
          <button type="button" className={styles.btn} onClick={onToggleFullscreen}>
            {fullscreen ? "Exit Fullscreen" : "Fullscreen"}
          </button>
        </div>
      ) : null}

      <div className={styles.controls}>
        {idleLike ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={onStart}
          >
            Start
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
