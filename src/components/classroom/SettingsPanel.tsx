"use client";

import type {
  AppSettings,
  ClassroomActivity,
  FeedbackMode,
  SessionMode,
} from "@/lib/types";
import {
  activityLabel,
  clampDiscoveryFirstSeconds,
  clampDiscoverySubsequentSeconds,
  clampVolumeGoalPercent,
  DISCOVERY_PACE_PRESETS,
  HATCH_MODE_PRESETS,
  thresholdsForActivity,
} from "@/lib/types/settings";
import { clampHatchMinutes } from "@/lib/session-engine";
import styles from "./classroom.module.css";

interface SettingsPanelProps {
  settings: AppSettings;
  /** Live relative volume 0–100 (mic or simulator). */
  level: number;
  sessionRunning: boolean;
  meadowPreview: boolean;
  /** Preferred mode for the next Start (Discovery vs Hatch). */
  sessionMode: SessionMode;
  /** False while a class is active — mode locks until End/Reset. */
  modeChangeEnabled: boolean;
  onSessionModeChange: (mode: "discovery" | "hatch") => void;
  onChange: (patch: Partial<AppSettings>) => void;
  onClearCalibration: () => void;
  calibrating: boolean;
  calibrationMessage: string | null;
  onStartCalibration: () => void;
  onCancelCalibration: () => void;
  onToggleMeadowPreview: () => void;
}

function discoveryPaceLabel(seconds: number): string {
  if (seconds === 60) return "Lively";
  if (seconds === 120) return "Normal";
  if (seconds === 300) return "Relaxed";
  if (seconds < 60) return `Custom (~${seconds}s)`;
  const minutes = seconds / 60;
  const label =
    Number.isInteger(minutes) ? `${minutes}` : minutes.toFixed(1);
  return `Custom (~${label} min)`;
}

function isPacePreset(seconds: number): boolean {
  return (DISCOVERY_PACE_PRESETS as readonly number[]).includes(seconds);
}

export function SettingsPanel({
  settings,
  level,
  sessionRunning,
  meadowPreview,
  sessionMode,
  modeChangeEnabled,
  onSessionModeChange,
  onChange,
  onClearCalibration,
  calibrating,
  calibrationMessage,
  onStartCalibration,
  onCancelCalibration,
  onToggleMeadowPreview,
}: SettingsPanelProps) {
  const limit = settings.thresholds.partner;
  const over = level > limit;
  const fill = Math.max(0, Math.min(100, level));

  return (
    <div className={styles.settingsBody}>
      <section className={styles.settingsSection} aria-labelledby="volume-goal-heading">
        <h3 id="volume-goal-heading" className={styles.settingsHeading}>
          Volume goal
        </h3>
        <p className={styles.settingsLead}>
          Critters keep arriving while the meter stays{" "}
          <strong>left of the goal line ({limit}%)</strong>. Drift past the
          line for a few seconds and they get shy. Lower % = quieter class;
          higher % = more talking allowed.
        </p>

        <div
          className={`${styles.goalMeter} ${over ? styles.goalMeterOver : styles.goalMeterCalm}`}
          role="img"
          aria-label={`Room volume ${Math.round(fill)} percent. Goal line ${limit} percent. ${over ? "Right of the line — too loud" : "Left of the line — calm"}`}
        >
          <div className={styles.goalMeterTrack}>
            <div
              className={styles.goalMeterFill}
              style={{ width: `${fill}%` }}
            />
            <div
              className={styles.goalMeterLine}
              style={{ left: `${limit}%` }}
              title={`Goal line ${limit}%`}
            />
          </div>
          <div className={styles.goalMeterLabels}>
            <span className={styles.goalMeterQuietHint}>Quiet · left</span>
            <span className={over ? styles.goalMeterWarn : styles.goalMeterOk}>
              {over
                ? `Over the line (${Math.round(fill)}%)`
                : `Under the line (${limit}%)`}
            </span>
            <span className={styles.goalMeterLoudHint}>Loud · right</span>
          </div>
        </div>

        <label className={styles.settingsLabel} htmlFor="volume-limit">
          Goal line: {limit}%
        </label>
        <input
          id="volume-limit"
          type="range"
          min={1}
          max={99}
          value={limit}
          onChange={(e) =>
            onChange({
              thresholds: {
                ...settings.thresholds,
                partner: clampVolumeGoalPercent(Number(e.target.value)),
              },
            })
          }
        />
        <p className={styles.hint}>
          Drag anywhere from 1% to 99%. Short spikes (a knock, a dropped book)
          are ignored — the room has to stay right of the line for a moment.
        </p>

        <label className={styles.settingsLabel} htmlFor="classroom-activity">
          Quick starting point
        </label>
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
          <option value="silent">
            Silent work — about {thresholdsForActivity("silent").partner}%
          </option>
          <option value="independent">
            Independent work — about{" "}
            {thresholdsForActivity("independent").partner}%
          </option>
          <option value="partner">
            Partner talk — about {thresholdsForActivity("partner").partner}%
          </option>
        </select>
        <p className={styles.hint}>
          Presets only move the goal line. Current:{" "}
          {activityLabel(settings.classroomActivity)} at {limit}%.
        </p>
      </section>

      <section className={styles.settingsSection} aria-labelledby="loud-heading">
        <h3 id="loud-heading" className={styles.settingsHeading}>
          When it gets too loud
        </h3>
        <div className={styles.choiceStack} role="radiogroup" aria-label="Loud reaction">
          {(
            [
              {
                value: "shy" as FeedbackMode,
                title: "Animals run to cover",
                body: "One by one they show a ! then hide. When it’s calm, they drip back slowly — not all at once.",
              },
              {
                value: "gentle" as FeedbackMode,
                title: "Pause the scene",
                body: "Everyone holds still. Nothing leaves — quiet time just waits.",
              },
              {
                value: "sleepy" as FeedbackMode,
                title: "Animals rest",
                body: "They settle into a sleepy pose until the room calms down.",
              },
            ] as const
          ).map((choice) => {
            const active = settings.feedbackMode === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                role="radio"
                aria-checked={active}
                className={`${styles.choiceCard} ${active ? styles.choiceCardActive : ""}`}
                onClick={() => onChange({ feedbackMode: choice.value })}
              >
                <strong>{choice.title}</strong>
                <span>{choice.body}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.settingsSection} aria-labelledby="pace-heading">
        <h3 id="pace-heading" className={styles.settingsHeading}>
          How often animals appear
        </h3>
        <select
          id="discovery-interval"
          aria-labelledby="pace-heading"
          value={
            isPacePreset(settings.discovery.subsequentAppearSeconds)
              ? String(settings.discovery.subsequentAppearSeconds)
              : "custom"
          }
          onChange={(e) => {
            if (e.target.value === "custom") {
              onChange({
                discovery: {
                  ...settings.discovery,
                  subsequentAppearSeconds: clampDiscoverySubsequentSeconds(
                    settings.discovery.subsequentAppearSeconds === 60 ||
                      settings.discovery.subsequentAppearSeconds === 120 ||
                      settings.discovery.subsequentAppearSeconds === 300
                      ? 90
                      : settings.discovery.subsequentAppearSeconds,
                  ),
                },
              });
              return;
            }
            onChange({
              discovery: {
                ...settings.discovery,
                subsequentAppearSeconds: clampDiscoverySubsequentSeconds(
                  Number(e.target.value),
                ),
              },
            });
          }}
        >
          <option value={60}>Lively — about every minute</option>
          <option value={120}>Normal — about every 2 minutes</option>
          <option value={300}>Relaxed — about every 5 minutes</option>
          <option value="custom">Custom — set your own timing</option>
        </select>

        {!isPacePreset(settings.discovery.subsequentAppearSeconds) ? (
          <div className={styles.settingsCustomRow}>
            <label className={styles.settingsLabel} htmlFor="discovery-custom-min">
              Minutes between later animals
            </label>
            <input
              id="discovery-custom-min"
              type="number"
              min={0.5}
              max={15}
              step={0.5}
              value={
                Math.round(
                  (settings.discovery.subsequentAppearSeconds / 60) * 2,
                ) / 2
              }
              onChange={(e) =>
                onChange({
                  discovery: {
                    ...settings.discovery,
                    subsequentAppearSeconds: clampDiscoverySubsequentSeconds(
                      Number(e.target.value) * 60,
                    ),
                  },
                })
              }
            />
            <p className={styles.hint}>Between 0.5 and 15 minutes (30s–15 min).</p>
          </div>
        ) : null}

        <label className={styles.settingsLabel} htmlFor="discovery-first">
          First animal after (quiet seconds)
        </label>
        <input
          id="discovery-first"
          type="number"
          min={5}
          max={120}
          step={5}
          value={settings.discovery.firstAppearSeconds}
          onChange={(e) =>
            onChange({
              discovery: {
                ...settings.discovery,
                firstAppearSeconds: clampDiscoveryFirstSeconds(
                  Number(e.target.value),
                ),
              },
            })
          }
        />
        <p className={styles.hint}>
          First visitor after {settings.discovery.firstAppearSeconds}s of quiet,
          then {discoveryPaceLabel(settings.discovery.subsequentAppearSeconds).toLowerCase()}.
          Only quiet time counts.
        </p>
      </section>

      <section className={styles.settingsSection} aria-labelledby="preview-heading">
        <h3 id="preview-heading" className={styles.settingsHeading}>
          Try the meadow
        </h3>
        <p className={styles.settingsLead}>
          Peek at a full clearing with every forest critter — handy before you
          project to the class.
        </p>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={onToggleMeadowPreview}
        >
          {meadowPreview ? "Clear preview" : "Show all animals"}
        </button>
        {sessionRunning ? (
          <p className={styles.hint}>
            Preview pauses the live session view until you clear it or End the
            class.
          </p>
        ) : (
          <p className={styles.hint}>
            Preview does not save progress. Start a class when you’re ready for
            real quiet-time discovery.
          </p>
        )}
      </section>

      <details className={styles.settingsDetails}>
        <summary>More options</summary>

        <div className={styles.field}>
          <p className={styles.settingsLabel} id="session-mode-label">
            Session mode
          </p>
          <div
            className={styles.choiceStack}
            role="radiogroup"
            aria-labelledby="session-mode-label"
          >
            {(
              [
                {
                  value: "discovery" as const,
                  title: "Discovery",
                  body: "Critters appear as the room stays calm. Best for everyday quiet time.",
                },
                {
                  value: "hatch" as const,
                  title: "Hatch",
                  body: "One egg, one quiet goal — then a permanent resident for this class.",
                },
              ] as const
            ).map((choice) => {
              const active = sessionMode === choice.value;
              return (
                <button
                  key={choice.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!modeChangeEnabled}
                  className={`${styles.choiceCard} ${active ? styles.choiceCardActive : ""}`}
                  onClick={() => onSessionModeChange(choice.value)}
                >
                  <strong>{choice.title}</strong>
                  <span>{choice.body}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.hint}>
            {modeChangeEnabled
              ? "Applies the next time you Start. Most classes can leave Discovery selected."
              : "End or Reset the current session before switching modes."}
          </p>
        </div>

        <div className={styles.field}>
          <label>
            <input
              type="checkbox"
              checked={settings.fusionEnabled}
              onChange={(e) => onChange({ fusionEnabled: e.target.checked })}
            />{" "}
            Mystery eggs during Discovery
          </label>
          <p className={styles.hint}>
            After quiet work, an egg can appear and hatch into a permanent
            resident for this class.
          </p>
        </div>

        <div className={styles.field}>
          <label htmlFor="hatch-target">Hatch Mode length</label>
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
                  hatchModeTargetMinutes: clampHatchMinutes(
                    Number(e.target.value),
                  ),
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
          <input
            id="hatch-custom"
            type="number"
            min={1}
            max={60}
            aria-label="Custom hatch minutes"
            value={settings.hatch.hatchModeTargetMinutes}
            onChange={(e) =>
              onChange({
                hatch: {
                  ...settings.hatch,
                  hatchModeTargetMinutes: clampHatchMinutes(
                    Number(e.target.value),
                  ),
                },
              })
            }
          />
        </div>

        <div className={styles.field}>
          <label>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => onChange({ reducedMotion: e.target.checked })}
            />{" "}
            Reduce motion
          </label>
        </div>

        <div className={styles.field}>
          <label>
            <input
              type="checkbox"
              checked={settings.defaultSfxMuted}
              onChange={(e) => onChange({ defaultSfxMuted: e.target.checked })}
            />{" "}
            Mute sound effects (microphone still listens)
          </label>
        </div>

        <div className={styles.field}>
          <label>
            <input
              type="checkbox"
              checked={settings.useSimulatedInput}
              onChange={(e) => onChange({ useSimulatedInput: e.target.checked })}
            />{" "}
            Practice with a fake volume slider (no microphone)
          </label>
        </div>

        <div className={styles.field}>
          {calibrating ? (
            <button
              type="button"
              className={styles.btn}
              onClick={onCancelCalibration}
            >
              Cancel mic setup
            </button>
          ) : (
            <button
              type="button"
              className={styles.btn}
              onClick={onStartCalibration}
              disabled={settings.useSimulatedInput || sessionRunning}
            >
              Set up microphone (optional)
            </button>
          )}
          {sessionRunning ? (
            <p className={styles.hint}>End the class before mic setup.</p>
          ) : null}
          {settings.calibration ? (
            <p className={styles.hint}>
              Mic setup saved{" "}
              {new Date(settings.calibration.capturedAt).toLocaleString()}.{" "}
              <button
                type="button"
                className={styles.btn}
                onClick={onClearCalibration}
              >
                Clear
              </button>
            </p>
          ) : (
            <p className={styles.hint}>
              Optional: 5 seconds quiet + 5 seconds talking teaches the app your
              room.
            </p>
          )}
          {calibrationMessage ? (
            <p className={styles.hint}>{calibrationMessage}</p>
          ) : null}
        </div>
      </details>
    </div>
  );
}
