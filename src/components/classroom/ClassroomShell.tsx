"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DefaultAudioEngine,
  createSimulatedVolumeSource,
  type SimulatedVolumePattern,
} from "@/lib/audio-engine";
import { getCreatureVisualSync, getForestSceneSync } from "@/lib/assets";
import { ClassStore } from "@/lib/class-store";
import { listCreatures } from "@/lib/creature-registry";
import { placeCreature } from "@/lib/scene-renderer";
import { createSession, reduceSession } from "@/lib/session-engine";
import type { SessionCreatureInstance, SessionState } from "@/lib/types";
import { DevVolumeSimulator } from "./DevVolumeSimulator";
import { FloatingPanel } from "./FloatingPanel";
import { SceneViewport } from "./SceneViewport";
import { TeacherControls } from "./TeacherControls";
import styles from "./classroom.module.css";

type PanelId = "settings" | "class" | "simulator" | null;

function buildPreviewCreatures(seed: string): SessionCreatureInstance[] {
  return listCreatures("forest")
    .slice(0, 3)
    .map((creature, index) => {
      const pos = placeCreature({
        creatureId: creature.id,
        activityZone: creature.activityZone,
        index,
        seed,
      });
      return {
        instanceId: `${creature.id}-${index}`,
        creatureId: creature.id,
        x: pos.x,
        y: pos.y,
        hidden: false,
        resting: false,
      };
    });
}

export function ClassroomShell() {
  const storeRef = useRef<ClassStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = new ClassStore();
  }
  const store = storeRef.current;

  const simSourceRef = useRef(createSimulatedVolumeSource());
  const engineRef = useRef(new DefaultAudioEngine(simSourceRef.current));

  const [session, setSession] = useState<SessionState>(() =>
    createSession({
      creatures: buildPreviewCreatures("preview"),
      sceneId: "forest",
    }),
  );
  const [level, setLevel] = useState(0);
  const [pattern, setPattern] = useState<SimulatedVolumePattern>("quiet");
  const [panel, setPanel] = useState<PanelId>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [cssImmersive, setCssImmersive] = useState(false);
  const shellRef = useRef<HTMLElement>(null);

  const settings = store.getSettings();
  const activeClass =
    store.listClasses().find((c) => c.id === store.getActiveClassId()) ??
    store.listClasses()[0]!;

  useEffect(() => {
    store.loadFromLocalStorage();
  }, [store]);

  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribe((sample) => {
      setLevel(sample.smoothed);
    });
    void engine.start();
    return () => {
      unsub();
      engine.stop();
    };
  }, []);

  useEffect(() => {
    const onFs = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (!document.fullscreenElement) setCssImmersive(false);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const scene = getForestSceneSync();

  const viewportCreatures = useMemo(() => {
    const defs = listCreatures("forest");
    return session.creatures.map((instance) => {
      const def = defs.find((c) => c.id === instance.creatureId);
      const visual = getCreatureVisualSync(instance.creatureId);
      const sprite =
        visual.sprites[visual.primaryMotion ?? "idle"] ?? visual.sprites.idle!;
      return {
        ...instance,
        name: def?.name ?? instance.creatureId,
        spriteUrl: sprite.url,
        placeholder: sprite.placeholder,
        quality: sprite.quality,
      };
    });
  }, [session.creatures]);

  function handleStart() {
    const seed = `s_${Date.now().toString(36)}`;
    const started = reduceSession(session, {
      type: "START",
      classId: activeClass.id,
      sceneId: "forest",
      seed,
      mode: "discovery",
    });
    // Phase 0B uses simulated volume; microphone grant path arrives in Phase 1.
    const withMic = reduceSession(started, { type: "MIC_GRANTED" });
    setSession({
      ...withMic,
      creatures: buildPreviewCreatures(seed),
    });
  }

  function handleReset() {
    const reset = reduceSession(session, { type: "RESET" });
    setSession({
      ...reset,
      creatures: buildPreviewCreatures("preview"),
    });
  }

  async function toggleFullscreen() {
    const node = shellRef.current;
    if (!node) return;

    if (document.fullscreenElement || cssImmersive) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      setCssImmersive(false);
      return;
    }

    if (node.requestFullscreen) {
      try {
        await node.requestFullscreen();
        setFullscreen(true);
        return;
      } catch {
        // Fall through to CSS immersive mode
      }
    }
    setCssImmersive(true);
  }

  const hideChrome = fullscreen || cssImmersive;
  const phaseLabel =
    session.phase === "running"
      ? `${session.phase}/${session.runningSubstate ?? "quiet"}`
      : session.phase;

  return (
    <section
      ref={shellRef}
      className={`${styles.shell} ${cssImmersive ? styles.shellFullscreen : ""}`}
      aria-label="Shy Critters classroom"
    >
      <div className={styles.brand}>
        <span className={styles.brandMark}>Classroom tool</span>
        Shy Critters
      </div>

      <SceneViewport
        scene={scene}
        creatures={viewportCreatures}
        reducedMotion={settings.reducedMotion}
      />

      <div className={styles.statusChip} aria-live="polite">
        <span>
          {activeClass.name} · {phaseLabel}
        </span>
        <div className={styles.meter} title="Simulated relative volume">
          <div className={styles.meterFill} style={{ width: `${level}%` }} />
        </div>
        <span>{Math.round(level)}</span>
      </div>

      <TeacherControls
        phase={session.phase}
        fullscreen={hideChrome}
        hideChrome={hideChrome}
        onStart={handleStart}
        onPause={() => setSession((prev) => reduceSession(prev, { type: "PAUSE" }))}
        onResume={() => setSession((prev) => reduceSession(prev, { type: "RESUME" }))}
        onEnd={() => setSession((prev) => reduceSession(prev, { type: "END" }))}
        onReset={handleReset}
        onToggleFullscreen={() => {
          void toggleFullscreen();
        }}
        onOpenSettings={() => setPanel("settings")}
        onOpenClass={() => setPanel("class")}
        onOpenSimulator={() => setPanel("simulator")}
      />

      <FloatingPanel
        title="Settings"
        open={panel === "settings"}
        onClose={() => setPanel(null)}
      >
        <p className={styles.hint}>
          Feedback mode, thresholds, and hatch timing land in later phases.
          Defaults follow PRD engineering values.
        </p>
        <p className={styles.hint}>
          Mode: {settings.feedbackMode} · Thresholds{" "}
          {settings.thresholds.silent}/{settings.thresholds.independent}/
          {settings.thresholds.partner}
        </p>
        <p className={styles.hint}>Mic default: muted · Locale: en</p>
      </FloatingPanel>

      <FloatingPanel
        title="Class"
        open={panel === "class"}
        onClose={() => setPanel(null)}
      >
        <p className={styles.hint}>Active: {activeClass.name}</p>
        <ul>
          {store.listClasses().map((c) => (
            <li key={c.id}>{c.name}</li>
          ))}
        </ul>
        <p className={styles.hint}>
          Create / rename / delete UI arrives in Phase 3. Progress is
          class-scoped and versioned.
        </p>
      </FloatingPanel>

      <FloatingPanel
        title="Simulated volume"
        open={panel === "simulator"}
        onClose={() => setPanel(null)}
      >
        <DevVolumeSimulator
          level={level}
          pattern={pattern}
          onPatternChange={(next) => {
            setPattern(next);
            simSourceRef.current.simulator.setPattern(next);
            simSourceRef.current.simulator.clearManualLevel();
          }}
          onLevelChange={(next) => {
            simSourceRef.current.simulator.setManualLevel(next);
            setLevel(next);
          }}
        />
      </FloatingPanel>
    </section>
  );
}
