"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DefaultAudioEngine,
  buildCalibration,
  createMicrophoneVolumeSource,
  createSimulatedVolumeSource,
  type SimulatedVolumePattern,
} from "@/lib/audio-engine";
import {
  FOREST_CREATURE_VISUALS_BATCH01,
  getCreatureVisualSync,
  getForestSceneSync,
} from "@/lib/assets";
import { ClassStore } from "@/lib/class-store";
import { listCreatures } from "@/lib/creature-registry";
import {
  createGameplayRuntime,
  createSession,
  initialDiscoveryThreshold,
  reduceSession,
  tickGameplay,
  type GameplayRuntime,
} from "@/lib/session-engine";
import type { AppSettings, SessionState } from "@/lib/types";
import type { AnimationKind } from "@/lib/types/assets";
import { DevVolumeSimulator } from "./DevVolumeSimulator";
import { FloatingPanel } from "./FloatingPanel";
import { SceneViewport } from "./SceneViewport";
import { SettingsPanel } from "./SettingsPanel";
import { TeacherControls } from "./TeacherControls";
import styles from "./classroom.module.css";

type PanelId = "settings" | "class" | "simulator" | null;

export function ClassroomShell() {
  const storeRef = useRef<ClassStore | null>(null);
  if (!storeRef.current) storeRef.current = new ClassStore();
  const store = storeRef.current;

  const simSourceRef = useRef(createSimulatedVolumeSource());
  const engineRef = useRef(new DefaultAudioEngine(simSourceRef.current));
  const runtimeRef = useRef<GameplayRuntime>(createGameplayRuntime());
  const sessionRef = useRef<SessionState>(createSession());
  const settingsRef = useRef<AppSettings>(store.getSettings());
  const levelRef = useRef(0);

  const [settings, setSettings] = useState<AppSettings>(() => store.getSettings());
  const [session, setSession] = useState<SessionState>(() =>
    createSession({ sceneId: "forest", creatures: [], muted: true }),
  );
  const [level, setLevel] = useState(0);
  const [pattern, setPattern] = useState<SimulatedVolumePattern>("quiet");
  const [panel, setPanel] = useState<PanelId>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [cssImmersive, setCssImmersive] = useState(false);
  const [chromeForced, setChromeForced] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationMessage, setCalibrationMessage] = useState<string | null>(null);
  const [settingsTick, setSettingsTick] = useState(0);
  const shellRef = useRef<HTMLElement>(null);

  sessionRef.current = session;
  settingsRef.current = settings;
  levelRef.current = level;

  const activeClass =
    store.listClasses().find((c) => c.id === store.getActiveClassId()) ??
    store.listClasses()[0]!;

  const motionByCreatureId = useMemo(() => {
    const map: Record<string, AnimationKind | undefined> = {};
    for (const visual of FOREST_CREATURE_VISUALS_BATCH01) {
      map[visual.creatureId] = visual.primaryMotion;
    }
    return map;
  }, []);

  const persistSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      store.updateSettings(patch);
      const next = store.getSettings();
      setSettings(next);
      settingsRef.current = next;
      setSettingsTick((n) => n + 1);
    },
    [store],
  );

  const wireEngine = useCallback(async () => {
    const engine = engineRef.current;
    engine.stop();
    if (settingsRef.current.useSimulatedInput) {
      engine.setSource(simSourceRef.current);
    } else {
      const mic = createMicrophoneVolumeSource({
        getCalibration: () => settingsRef.current.calibration,
        onError: (err) => {
          setBanner(err.message);
          if (err.code === "disconnected" || err.code === "permission-denied") {
            setSession((prev) =>
              reduceSession(prev, {
                type: "ERROR",
                code: err.code,
                message: err.message,
              }),
            );
          }
        },
      });
      engine.setSource(mic);
    }
  }, []);

  useEffect(() => {
    store.loadFromLocalStorage();
    const loaded = store.getSettings();
    setSettings(loaded);
    settingsRef.current = loaded;
  }, [store]);

  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribe((sample) => {
      const value = sessionRef.current.muted ? 0 : sample.smoothed;
      levelRef.current = value;
      setLevel(value);
    });
    return () => {
      unsub();
      engine.stop();
    };
  }, []);

  // Re-bind source when simulated flag changes (idle only to avoid mid-session surprises).
  useEffect(() => {
    if (session.phase === "idle" || session.phase === "ended" || session.phase === "completed") {
      void wireEngine();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.useSimulatedInput, settingsTick, wireEngine]);

  useEffect(() => {
    const onFs = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (!document.fullscreenElement) {
        setCssImmersive(false);
        setChromeForced(false);
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Gameplay loop — 100ms aligned with audio samples.
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = sessionRef.current;
      if (current.phase !== "running") return;
      const result = tickGameplay({
        session: current,
        settings: settingsRef.current,
        smoothed: levelRef.current,
        nowMonoMs: performance.now(),
        runtime: runtimeRef.current,
        roster: listCreatures("forest"),
        documentHidden: document.visibilityState === "hidden",
        maxVisible: 6,
        motionByCreatureId,
      });
      runtimeRef.current = result.runtime;
      if (result.session !== current) {
        sessionRef.current = result.session;
        setSession(result.session);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [motionByCreatureId]);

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

  async function handleStart() {
    setBanner(null);
    const seed = `s_${Date.now().toString(36)}`;
    runtimeRef.current = createGameplayRuntime();
    const started = reduceSession(session, {
      type: "START",
      classId: activeClass.id,
      sceneId: "forest",
      seed,
      mode: "discovery",
      firstDiscoverySeconds: initialDiscoveryThreshold(settings),
      muted: settings.defaultMuted,
    });
    setSession(started);
    sessionRef.current = started;

    try {
      await wireEngine();
      // If teacher stopped during permission prompt, abort.
      if (sessionRef.current.phase !== "requesting") {
        engineRef.current.stop();
        return;
      }
      await engineRef.current.start();
      if (sessionRef.current.phase !== "requesting") {
        engineRef.current.stop();
        return;
      }
      const granted = reduceSession(sessionRef.current, { type: "MIC_GRANTED" });
      setSession(granted);
      sessionRef.current = granted;
      setBanner(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Microphone could not be started.";
      const denied = reduceSession(sessionRef.current, {
        type: "MIC_DENIED",
        message,
      });
      setSession(denied);
      sessionRef.current = denied;
      setBanner(message);
      engineRef.current.stop();
    }
  }

  function handleEnd() {
    engineRef.current.stop();
    setSession((prev) => reduceSession(prev, { type: "END" }));
  }

  function handleReset() {
    engineRef.current.stop();
    runtimeRef.current = createGameplayRuntime();
    const reset = reduceSession(session, { type: "RESET" });
    setSession(reset);
    sessionRef.current = reset;
    setLevel(0);
    setBanner(null);
  }

  async function toggleFullscreen() {
    const node = shellRef.current;
    if (!node) return;
    if (document.fullscreenElement || cssImmersive) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      setCssImmersive(false);
      setChromeForced(false);
      return;
    }
    if (node.requestFullscreen) {
      try {
        await node.requestFullscreen();
        setFullscreen(true);
        return;
      } catch {
        /* CSS fallback */
      }
    }
    setCssImmersive(true);
  }

  async function runCalibration() {
    if (settings.useSimulatedInput) {
      setCalibrationMessage("Switch off simulated volume to calibrate the microphone.");
      return;
    }
    setCalibrating(true);
    setCalibrationMessage("Stay quiet for 5 seconds…");
    const backgroundDbfs: number[] = [];
    const speechDbfs: number[] = [];
    let deviceId: string | null = null;

    const mic = createMicrophoneVolumeSource({
      onError: (e) => setCalibrationMessage(e.message),
    });

    try {
      await mic.start();
      deviceId = mic.getDeviceId();
      const started = performance.now();
      await new Promise<void>((resolve) => {
        const unsub = mic.subscribe((sample) => {
          const dbfs = sample.dbfs ?? -60 + (sample.relative / 100) * 50;
          const elapsed = performance.now() - started;
          if (elapsed < 5000) {
            backgroundDbfs.push(dbfs);
            setCalibrationMessage("Stay quiet…");
          } else if (elapsed < 10000) {
            speechDbfs.push(dbfs);
            setCalibrationMessage("Speak at a normal classroom volume…");
          } else {
            unsub();
            resolve();
          }
        });
      });
      mic.stop();
      const result = buildCalibration({ backgroundDbfs, speechDbfs, deviceId });
      if (!result.ok) {
        setCalibrationMessage(result.message);
      } else {
        persistSettings({ calibration: result.calibration });
        setCalibrationMessage("Calibration saved.");
      }
    } catch (err) {
      mic.stop();
      setCalibrationMessage(err instanceof Error ? err.message : "Calibration failed.");
    } finally {
      setCalibrating(false);
    }
  }

  const hideChrome = (fullscreen || cssImmersive) && !chromeForced;
  const phaseLabel =
    session.phase === "running"
      ? `${session.phase}/${session.runningSubstate ?? "quiet"}`
      : session.phase;
  const over = level > settings.thresholds.partner;

  return (
    <section
      ref={shellRef}
      className={`${styles.shell} ${cssImmersive ? styles.shellFullscreen : ""}`}
      aria-label="Shy Critters classroom"
    >
      {!hideChrome ? (
        <div className={styles.brand}>
          <span className={styles.brandMark}>Classroom tool</span>
          Shy Critters
        </div>
      ) : null}

      <SceneViewport
        scene={scene}
        creatures={viewportCreatures}
        reducedMotion={settings.reducedMotion}
      />

      {banner ? (
        <div className={styles.banner} role="alert">
          {banner}
        </div>
      ) : null}

      <div className={styles.statusChip} aria-live="polite">
        <span>
          {activeClass.name} · {phaseLabel}
          {session.muted ? " · muted" : ""}
          {settings.useSimulatedInput ? " · sim" : ""}
        </span>
        <div
          className={`${styles.meter} ${over ? styles.meterOver : ""}`}
          title="Relative volume (not dB SPL)"
        >
          <div className={styles.meterFill} style={{ width: `${level}%` }} />
        </div>
        <span>{Math.round(level)}</span>
        <span>
          {session.discoveredIds.length}/6 · {Math.floor(session.effectiveQuietSeconds)}s
        </span>
      </div>

      <TeacherControls
        phase={session.phase}
        fullscreen={hideChrome}
        muted={session.muted}
        showSimulator={settings.useSimulatedInput}
        hideChrome={hideChrome}
        onRevealChrome={() => setChromeForced(true)}
        onStart={() => {
          void handleStart();
        }}
        onPause={() => setSession((prev) => reduceSession(prev, { type: "PAUSE" }))}
        onResume={() => setSession((prev) => reduceSession(prev, { type: "RESUME" }))}
        onEnd={handleEnd}
        onReset={handleReset}
        onToggleMute={() =>
          setSession((prev) =>
            reduceSession(prev, { type: "SET_MUTED", muted: !prev.muted }),
          )
        }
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
        <SettingsPanel
          settings={settings}
          onChange={persistSettings}
          onClearCalibration={() => persistSettings({ calibration: null })}
          calibrating={calibrating}
          calibrationMessage={calibrationMessage}
          onStartCalibration={() => {
            void runCalibration();
          }}
        />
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
          Full create / rename / delete arrives in Phase 3. Reset never deletes
          permanent class progress.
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
            levelRef.current = next;
          }}
        />
      </FloatingPanel>
    </section>
  );
}
