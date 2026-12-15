"use client";

import type { AppSettings, ClassroomActivity, FeedbackMode } from "@/lib/types";
import { thresholdsForActivity } from "@/lib/types/settings";
import styles from "./classroom.module.css";

interface SettingsPanelProps {
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  onClearCalibration: () => void;
  calibrating: boolean;
  calibrationMessage: string | null;
  onStartCalibration: () => void;
}

export function SettingsPanel({
  settings,
  onChange,
  onClearCalibration,
  calibrating,
  calibrationMessage,
  onStartCalibration,
}: SettingsPanelProps) {
  return (
    <div>
      <div className={styles.field}>
        <label htmlFor="feedback-mode">Noise feedback</label>
        <select
          id="feedback-mode"
          value={settings.feedbackMode}
          onChange={(e) =>
            onChange({ feedbackMode: e.target.value as FeedbackMode })
          }
        >
          <option value="shy">Shy — hide</option>
          <option value="gentle">Gentle — pause motion</option>
          <option value="sleepy">Sleepy — rest</option>
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor="classroom-activity">Classroom activity</label>
        <select
          id="classroom-activity"
          value={settings.classroomActivity}
          onChange={(e) => {
            const classroomActivity = e.target.value as ClassroomActivity;
            onChange({
              classroomActivity,
              thresholds: thresholdsForActivity(classroomActivity),
            });
          }}
        >
          <option value="silent">Silent work</option>
          <option value="independent">Independent work</option>
          <option value="partner">Partner talk</option>
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor="partner-threshold">
          Partner threshold (relative 0–100): {settings.thresholds.partner}
        </label>
        <input
          id="partner-threshold"
          type="range"
          min={20}
          max={95}
          value={settings.thresholds.partner}
          onChange={(e) =>
            onChange({
              thresholds: {
                ...settings.thresholds,
                partner: Number(e.target.value),
              },
            })
          }
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="discovery-interval">Appear frequency</label>
        <select
          id="discovery-interval"
          value={settings.discovery.subsequentAppearSeconds}
          onChange={(e) =>
            onChange({
              discovery: {
                ...settings.discovery,
                subsequentAppearSeconds: Number(e.target.value),
              },
            })
          }
        >
          <option value={60}>Every 60s after first</option>
          <option value={120}>Every 120s after first</option>
          <option value={300}>Every 300s after first</option>
        </select>
        <p className={styles.hint}>
          First critter still appears after{" "}
          {settings.discovery.firstAppearSeconds}s of effective volume.
        </p>
      </div>

      <div className={styles.field}>
        <label>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onChange({ reducedMotion: e.target.checked })}
          />{" "}
          Reduced motion
        </label>
      </div>

      <div className={styles.field}>
        <label>
          <input
            type="checkbox"
            checked={settings.useSimulatedInput}
            onChange={(e) => onChange({ useSimulatedInput: e.target.checked })}
          />{" "}
          Use simulated volume (no microphone)
        </label>
      </div>

      <div className={styles.field}>
        <button
          type="button"
          className={styles.btn}
          onClick={onStartCalibration}
          disabled={calibrating || settings.useSimulatedInput}
        >
          {calibrating ? "Calibrating…" : "Calibrate mic (5s quiet + 5s talk)"}
        </button>
        {settings.calibration ? (
          <p className={styles.hint}>
            Calibration saved {new Date(settings.calibration.capturedAt).toLocaleString()}.{" "}
            <button type="button" className={styles.btn} onClick={onClearCalibration}>
              Clear
            </button>
          </p>
        ) : (
          <p className={styles.hint}>No calibration — using default relative mapping.</p>
        )}
        {calibrationMessage ? <p className={styles.hint}>{calibrationMessage}</p> : null}
      </div>

      <p className={styles.hint}>
        Volume is relative (0–100), not real dB SPL. Audio stays on-device.
      </p>
    </div>
  );
}
