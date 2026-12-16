"use client";

import type { AppSettings, ClassroomActivity, FeedbackMode } from "@/lib/types";
import {
  activityLabel,
  HATCH_MODE_PRESETS,
  thresholdsForActivity,
} from "@/lib/types/settings";
import { clampHatchMinutes } from "@/lib/session-engine";
import styles from "./classroom.module.css";

interface SettingsPanelProps {
  settings: AppSettings;
  sessionRunning: boolean;
  onChange: (patch: Partial<AppSettings>) => void;
  onClearCalibration: () => void;
  calibrating: boolean;
  calibrationMessage: string | null;
  onStartCalibration: () => void;
  onCancelCalibration: () => void;
}

export function SettingsPanel({
  settings,
  sessionRunning,
  onChange,
  onClearCalibration,
  calibrating,
  calibrationMessage,
  onStartCalibration,
  onCancelCalibration,
}: SettingsPanelProps) {
  const limit = settings.thresholds.partner;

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
        <p className={styles.hint}>
          {activityLabel(settings.classroomActivity)} comfort limit:{" "}
          <strong>{limit}</strong> (relative 0–100). Volume above this limit
          starts the noise timer.
        </p>
      </div>

      <div className={styles.field}>
        <label htmlFor="volume-limit">
          Comfort volume limit: {limit}
        </label>
        <input
          id="volume-limit"
          type="range"
          min={20}
          max={95}
          value={limit}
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
          First critter appears after {settings.discovery.firstAppearSeconds}s
          of effective volume.
        </p>
      </div>

      <div className={styles.field}>
        <label>
          <input
            type="checkbox"
            checked={settings.fusionEnabled}
            onChange={(e) => onChange({ fusionEnabled: e.target.checked })}
          />{" "}
          Fusion eggs in Discovery ({settings.hatch.fusionEggAfterMinutes} min
          appear, then {settings.hatch.fusionHatchAfterMinutes} min hatch)
        </label>
        {sessionRunning ? (
          <p className={styles.hint}>
            During a session: fusion on/off only affects whether a new egg can
            still appear. An existing egg keeps its locked reward and target
            time.
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="hatch-target">Hatch Mode target</label>
        <select
          id="hatch-target"
          value={
            (HATCH_MODE_PRESETS as readonly number[]).includes(
              settings.hatch.hatchModeTargetMinutes,
            )
              ? String(settings.hatch.hatchModeTargetMinutes)
              : "custom"
          }
          onChange={(e) => {
            if (e.target.value === "custom") return;
            onChange({
              hatch: {
                ...settings.hatch,
                hatchModeTargetMinutes: clampHatchMinutes(Number(e.target.value)),
              },
            });
          }}
        >
          {HATCH_MODE_PRESETS.map((m) => (
            <option key={m} value={m}>
              {m} minutes
            </option>
          ))}
          <option value="custom">Custom (1–60)</option>
        </select>
        <label htmlFor="hatch-custom" className={styles.hint}>
          Custom minutes
        </label>
        <input
          id="hatch-custom"
          type="number"
          min={1}
          max={60}
          value={settings.hatch.hatchModeTargetMinutes}
          onChange={(e) =>
            onChange({
              hatch: {
                ...settings.hatch,
                hatchModeTargetMinutes: clampHatchMinutes(Number(e.target.value)),
              },
            })
          }
        />
        <p className={styles.hint}>
          Hatch Mode target applies when starting a new Hatch egg. Continuing a
          saved egg keeps its original target. Hatch Mode does not run ordinary
          Discovery spawns.
        </p>
      </div>

      <div className={styles.field}>
        <label>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onChange({ reducedMotion: e.target.checked })}
          />{" "}
          Reduced motion (limits egg / critter animation)
        </label>
      </div>

      <div className={styles.field}>
        <label>
          <input
            type="checkbox"
            checked={settings.defaultSfxMuted}
            onChange={(e) => onChange({ defaultSfxMuted: e.target.checked })}
          />{" "}
          Mute sound effects by default (does not stop mic detection)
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
        {calibrating ? (
          <button type="button" className={styles.btn} onClick={onCancelCalibration}>
            Cancel calibration
          </button>
        ) : (
          <button
            type="button"
            className={styles.btn}
            onClick={onStartCalibration}
            disabled={settings.useSimulatedInput || sessionRunning}
          >
            Calibrate mic (5s quiet + 5s talk)
          </button>
        )}
        {sessionRunning ? (
          <p className={styles.hint}>
            End the classroom session before calibrating. Calibration is disabled
            while running, paused, or requesting the microphone.
          </p>
        ) : null}
        {settings.calibration ? (
          <p className={styles.hint}>
            Calibration saved{" "}
            {new Date(settings.calibration.capturedAt).toLocaleString()}.{" "}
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
