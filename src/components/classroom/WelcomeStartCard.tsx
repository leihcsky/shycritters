"use client";

import styles from "./classroom.module.css";

interface WelcomeStartCardProps {
  startDisabled?: boolean;
  startLabel: string;
  simulated?: boolean;
  hatchMode?: boolean;
  micError?: string | null;
  reducedMotion?: boolean;
  onStart: () => void;
}

export function WelcomeStartCard({
  startDisabled = false,
  startLabel,
  simulated = false,
  hatchMode = false,
  micError = null,
  reducedMotion = false,
  onStart,
}: WelcomeStartCardProps) {
  return (
    <div
      className={`${styles.welcomeCard} ${
        reducedMotion ? "" : styles.welcomeCardAnimate
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-start-title"
      aria-describedby="welcome-start-copy"
    >
      <p className={styles.welcomeKicker}>Classroom quiet time</p>
      <h2 id="welcome-start-title">These critters are shy</h2>
      <div id="welcome-start-copy" className={styles.welcomeCopy}>
        <p>
          Keep the room calm and they will come out and stay. If it gets too
          loud, they hide until it is quiet again.
        </p>
        <p>
          {hatchMode
            ? "Hatch Mode is on: stay at or left of the goal line until the egg opens."
            : "Watch the volume bar and stay at or left of the goal line."}
        </p>
        <p className={styles.welcomeMic}>
          {simulated
            ? "Practice mode is on, so Start uses a fake volume slider and does not open the microphone."
            : "Press Start and your browser will ask to use the microphone. Loudness is measured on this computer only. Nothing is recorded or sent anywhere."}
        </p>
        {micError ? <p className={styles.welcomeError}>{micError}</p> : null}
      </div>
      <button
        type="button"
        className={`${styles.btn} ${styles.btnPrimary} ${styles.welcomeStart}`}
        onClick={onStart}
        disabled={startDisabled}
      >
        {startLabel}
      </button>
    </div>
  );
}
