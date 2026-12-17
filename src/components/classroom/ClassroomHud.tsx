"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  BookOpen,
  CircleHelp,
  Expand,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Square,
  Timer,
  Trees,
  Users,
} from "lucide-react";
import type { SessionMode, SessionPhase } from "@/lib/types";
import { HudTooltipButton } from "./HudTooltip";
import styles from "./classroom.module.css";

interface ClassroomHudProps {
  phase: SessionPhase;
  mode: SessionMode;
  className: string;
  quietSeconds: number;
  discoveryLabel: string;
  fullscreen: boolean;
  /** When false, tooltips stay closed (HUD auto-hidden). */
  tooltipsEnabled?: boolean;
  panelOpen: boolean;
  startDisabled?: boolean;
  startDisabledReason?: string | null;
  showSimulator: boolean;
  onModeChange: (mode: "discovery" | "hatch") => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onReset: () => void;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
  onOpenClass: () => void;
  onOpenCodex: () => void;
  onOpenHabitat: () => void;
  onOpenHelp: () => void;
  onOpenSimulator: () => void;
}

const ICON = 18;
const ICON_PRIMARY = 20;
const STROKE = 2;

export function ClassroomHud({
  phase,
  mode,
  className,
  quietSeconds,
  discoveryLabel,
  fullscreen,
  tooltipsEnabled = true,
  startDisabled,
  startDisabledReason,
  showSimulator,
  onModeChange,
  onStart,
  onPause,
  onResume,
  onEnd,
  onReset,
  onToggleFullscreen,
  onOpenSettings,
  onOpenClass,
  onOpenCodex,
  onOpenHabitat,
  onOpenHelp,
  onOpenSimulator,
}: ClassroomHudProps) {
  const running = phase === "running";
  const paused = phase === "paused";
  const requesting = phase === "requesting";
  const idleLike =
    phase === "idle" ||
    phase === "ended" ||
    phase === "completed" ||
    phase === "error";

  const mm = Math.floor(quietSeconds / 60);
  const ss = Math.floor(quietSeconds % 60)
    .toString()
    .padStart(2, "0");
  const timerText = `${mm}:${ss}`;

  const [progressOpen, setProgressOpen] = useState(false);
  const progressId = useId();
  const progressWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tooltipsEnabled) setProgressOpen(false);
  }, [tooltipsEnabled]);

  useEffect(() => {
    if (!progressOpen) return;
    const onDoc = (e: PointerEvent) => {
      if (!progressWrapRef.current?.contains(e.target as Node)) {
        setProgressOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProgressOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [progressOpen]);

  const tip = tooltipsEnabled;

  return (
    <div className={styles.hud} data-hud="main">
      {/* Top-left: brand + class */}
      <div className={`${styles.hudCluster} ${styles.hudTopLeft}`}>
        <div className={styles.brandCompact}>
          <span
            className={styles.brandMarkImg}
            role="img"
            aria-label="ShyCritters"
            style={{ backgroundImage: "url(/phase-4a4/sprout.svg)" }}
          />
          <span className={styles.brandCompactText}>ShyCritters</span>
        </div>
        <HudTooltipButton
          label={`Class: ${className}`}
          placement="bottom"
          enabled={tip}
          onClick={onOpenClass}
        >
          <Users size={ICON} strokeWidth={STROKE} aria-hidden />
        </HudTooltipButton>
      </div>

      {/* Top-right: timer capsule + fullscreen */}
      <div className={`${styles.hudCluster} ${styles.hudTopRight}`}>
        <div className={styles.hudTimerWrap} ref={progressWrapRef}>
          <button
            type="button"
            className={styles.hudTimerCapsule}
            aria-label={`Quiet time ${timerText}. Show progress`}
            aria-expanded={progressOpen}
            aria-controls={progressId}
            onClick={() => setProgressOpen((v) => !v)}
          >
            <Timer size={ICON} strokeWidth={STROKE} aria-hidden />
            <span className={styles.hudTimerValue} role="timer" aria-label={`Quiet time ${timerText}`}>
              {timerText}
            </span>
          </button>
          {progressOpen && tip ? (
            <div
              id={progressId}
              className={styles.hudProgressPop}
              role="status"
            >
              {discoveryLabel}
            </div>
          ) : null}
        </div>
        <HudTooltipButton
          label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          placement="bottom"
          enabled={tip}
          onClick={onToggleFullscreen}
        >
          {fullscreen ? (
            <Minimize2 size={ICON} strokeWidth={STROKE} aria-hidden />
          ) : (
            <Expand size={ICON} strokeWidth={STROKE} aria-hidden />
          )}
        </HudTooltipButton>
      </div>

      {/* Bottom-left: Help */}
      <div className={`${styles.hudCluster} ${styles.hudBottomLeft}`}>
        <HudTooltipButton
          label="Help"
          placement="top"
          enabled={tip}
          onClick={onOpenHelp}
        >
          <CircleHelp size={ICON} strokeWidth={STROKE} aria-hidden />
        </HudTooltipButton>
        {showSimulator ? (
          <HudTooltipButton
            label="Simulated volume"
            placement="top"
            enabled={tip}
            onClick={onOpenSimulator}
          >
            <span className={styles.hudSimGlyph} aria-hidden>
              Sim
            </span>
          </HudTooltipButton>
        ) : null}
      </div>

      {/* Bottom-center: Reset · Start/Pause/Resume · Settings (+ End when active) */}
      <div className={`${styles.hudCluster} ${styles.hudBottomCenter}`}>
        {idleLike ? (
          <div className={styles.hudModeToggle} role="group" aria-label="Session mode">
            <button
              type="button"
              className={`${styles.hudChip} ${
                mode === "discovery" ? styles.hudChipActive : ""
              }`}
              onClick={() => onModeChange("discovery")}
            >
              Discovery
            </button>
            <button
              type="button"
              className={`${styles.hudChip} ${
                mode === "hatch" ? styles.hudChipActive : ""
              }`}
              onClick={() => onModeChange("hatch")}
            >
              Hatch
            </button>
          </div>
        ) : null}
        <HudTooltipButton
          label="Reset session"
          placement="top"
          enabled={tip}
          onClick={onReset}
        >
          <RotateCcw size={ICON} strokeWidth={STROKE} aria-hidden />
        </HudTooltipButton>
        {idleLike ? (
          <HudTooltipButton
            label={startDisabledReason ?? "Start"}
            placement="top"
            enabled={tip}
            primary
            onClick={onStart}
            disabled={startDisabled}
          >
            <Play size={ICON_PRIMARY} strokeWidth={STROKE} aria-hidden />
          </HudTooltipButton>
        ) : null}
        {requesting ? (
          <span className={styles.hudStatusText}>Requesting mic…</span>
        ) : null}
        {running ? (
          <HudTooltipButton
            label="Pause"
            placement="top"
            enabled={tip}
            onClick={onPause}
          >
            <Pause size={ICON_PRIMARY} strokeWidth={STROKE} aria-hidden />
          </HudTooltipButton>
        ) : null}
        {paused ? (
          <HudTooltipButton
            label="Resume"
            placement="top"
            enabled={tip}
            primary
            onClick={onResume}
          >
            <Play size={ICON_PRIMARY} strokeWidth={STROKE} aria-hidden />
          </HudTooltipButton>
        ) : null}
        {!idleLike ? (
          <HudTooltipButton
            label="End session"
            placement="top"
            enabled={tip}
            danger
            onClick={onEnd}
          >
            <Square size={ICON} strokeWidth={STROKE} aria-hidden />
          </HudTooltipButton>
        ) : null}
        <HudTooltipButton
          label="Settings"
          placement="top"
          enabled={tip}
          onClick={onOpenSettings}
        >
          <Settings size={ICON} strokeWidth={STROKE} aria-hidden />
        </HudTooltipButton>
      </div>

      {/* Bottom-right: Habitat + Codex */}
      <div className={`${styles.hudCluster} ${styles.hudBottomRight}`}>
        <HudTooltipButton
          label="Habitat"
          placement="top"
          enabled={tip}
          onClick={onOpenHabitat}
        >
          <Trees size={ICON} strokeWidth={STROKE} aria-hidden />
        </HudTooltipButton>
        <HudTooltipButton
          label="Codex"
          placement="top"
          enabled={tip}
          onClick={onOpenCodex}
        >
          <BookOpen size={ICON} strokeWidth={STROKE} aria-hidden />
        </HudTooltipButton>
      </div>
    </div>
  );
}
