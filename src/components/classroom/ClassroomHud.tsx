"use client";

import {
  BookOpen,
  CircleHelp,
  Expand,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Trees,
  Users,
} from "lucide-react";
import type { SessionMode, SessionPhase } from "@/lib/types";
import styles from "./classroom.module.css";

interface ClassroomHudProps {
  phase: SessionPhase;
  mode: SessionMode;
  className: string;
  quietSeconds: number;
  discoveryLabel: string;
  fullscreen: boolean;
  hideChrome: boolean;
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
  onRevealChrome: () => void;
}

function HudIconButton({
  label,
  onClick,
  children,
  primary,
  danger,
  disabled,
  title,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={`${styles.hudBtn} ${primary ? styles.hudBtnPrimary : ""} ${
        danger ? styles.hudBtnDanger : ""
      }`}
      onClick={onClick}
      aria-label={label}
      title={title ?? label}
      disabled={disabled}
    >
      {children}
      <span className={styles.hudTooltip}>{label}</span>
    </button>
  );
}

export function ClassroomHud({
  phase,
  mode,
  className,
  quietSeconds,
  discoveryLabel,
  fullscreen,
  hideChrome,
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
  onRevealChrome,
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

  if (hideChrome) {
    return (
      <div className={`${styles.hud} ${styles.hudPeek}`}>
        <HudIconButton label="Show controls" onClick={onRevealChrome}>
          <Maximize2 size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
        <HudIconButton
          label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
          onClick={onToggleFullscreen}
        >
          {fullscreen ? (
            <Minimize2 size={18} strokeWidth={2} aria-hidden />
          ) : (
            <Expand size={18} strokeWidth={2} aria-hidden />
          )}
        </HudIconButton>
      </div>
    );
  }

  return (
    <div className={styles.hud} data-hud="main">
      {/* Top-left: brand + class */}
      <div className={`${styles.hudCluster} ${styles.hudTopLeft}`}>
        <div className={styles.brandCompact}>
          {/* Reserved: /brand/logo.svg when product confirms mark */}
          <span className={styles.brandMarkDot} aria-hidden />
          <span className={styles.brandCompactText}>Shy Critters</span>
        </div>
        <HudIconButton label={`Class: ${className}`} onClick={onOpenClass}>
          <Users size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
      </div>

      {/* Top-right: timer + fullscreen */}
      <div className={`${styles.hudCluster} ${styles.hudTopRight}`}>
        <div
          className={styles.hudTimer}
          role="timer"
          aria-label={`Quiet time ${timerText}. ${discoveryLabel}`}
        >
          <span className={styles.hudTimerValue}>{timerText}</span>
          <span className={styles.hudTimerMeta}>{discoveryLabel}</span>
        </div>
        <HudIconButton
          label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          onClick={onToggleFullscreen}
        >
          {fullscreen ? (
            <Minimize2 size={18} strokeWidth={2} aria-hidden />
          ) : (
            <Expand size={18} strokeWidth={2} aria-hidden />
          )}
        </HudIconButton>
      </div>

      {/* Bottom-left: Help */}
      <div className={`${styles.hudCluster} ${styles.hudBottomLeft}`}>
        <HudIconButton label="Help" onClick={onOpenHelp}>
          <CircleHelp size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
        {showSimulator ? (
          <HudIconButton label="Simulated volume" onClick={onOpenSimulator}>
            <span className={styles.hudSimGlyph} aria-hidden>
              Sim
            </span>
          </HudIconButton>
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
        <HudIconButton label="Reset session" onClick={onReset}>
          <RotateCcw size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
        {idleLike ? (
          <HudIconButton
            label="Start"
            primary
            onClick={onStart}
            disabled={startDisabled}
            title={startDisabledReason ?? "Start"}
          >
            <Play size={20} strokeWidth={2} aria-hidden />
          </HudIconButton>
        ) : null}
        {requesting ? (
          <span className={styles.hudStatusText}>Requesting mic…</span>
        ) : null}
        {running ? (
          <HudIconButton label="Pause" onClick={onPause}>
            <Pause size={20} strokeWidth={2} aria-hidden />
          </HudIconButton>
        ) : null}
        {paused ? (
          <HudIconButton label="Resume" primary onClick={onResume}>
            <Play size={20} strokeWidth={2} aria-hidden />
          </HudIconButton>
        ) : null}
        {!idleLike ? (
          <HudIconButton label="End session" danger onClick={onEnd}>
            <span className={styles.hudEndGlyph}>End</span>
          </HudIconButton>
        ) : null}
        <HudIconButton label="Settings" onClick={onOpenSettings}>
          <Settings size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
      </div>

      {/* Bottom-right: Habitat + Codex */}
      <div className={`${styles.hudCluster} ${styles.hudBottomRight}`}>
        <HudIconButton label="Habitat" onClick={onOpenHabitat}>
          <Trees size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
        <HudIconButton label="Codex" onClick={onOpenCodex}>
          <BookOpen size={18} strokeWidth={2} aria-hidden />
        </HudIconButton>
      </div>
    </div>
  );
}
