"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalibrationSession,
  DefaultAudioEngine,
  createMicrophoneVolumeSource,
  createSimulatedVolumeSource,
  evaluateSampleFreshness,
  shouldClearCalibration,
  type SimulatedVolumePattern,
  type VolumeSample,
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
  const latestSampleRef = useRef<VolumeSample | null>(null);
  const calibrationRef = useRef<CalibrationSession | null>(null);
  const startEpochRef = useRef(0);

  const [settings, setSettings] = useState<AppSettings>(() => store.getSettings());
  const [session, setSession] = useState<SessionState>(() =>
    createSession({ sceneId: "forest", creatures: [], sfxMuted: true }),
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

  const wireEngine = useCallback(() => {
    const engine = engineRef.current;
    engine.stop();
    latestSampleRef.current = null;
    if (settingsRef.current.useSimulatedInput) {
      engine.setSource(simSourceRef.current);
    } else {
      const mic = createMicrophoneVolumeSource({
        getCalibration: () => settingsRef.current.calibration,
        onDeviceId: (deviceId) => {
          if (shouldClearCalibration(settingsRef.current.calibration, deviceId)) {
            persistSettings({ calibration: null });
            setBanner("Microphone changed — previous calibration cleared.");
          }
        },
        onError: (err) => {
          latestSampleRef.current = null;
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
  }, [persistSettings]);

  useEffect(() => {
    store.loadFromLocalStorage();
    const loaded = store.getSettings();
    setSettings(loaded);
    settingsRef.current = loaded;
  }, [store]);

  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribe((sample) => {
      latestSampleRef.current = sample;
      setLevel(sample.smoothed);
    });
    return () => {
      startEpochRef.current += 1;
      calibrationRef.current?.cancel();
      unsub();
      engine.stop();
    };
  }, []);

  useEffect(() => {
    if (session.phase === "idle" || session.phase === "ended" || session.phase === "completed") {
      wireEngine();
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

  useEffect(() => {
    const id = window.setInterval(() => {
      const current = sessionRef.current;
      if (current.phase !== "running") return;

      const nowMonoMs = performance.now();
      const freshness = evaluateSampleFreshness({
        sample: latestSampleRef.current,
        nowMonoMs,
        documentHidden: document.visibilityState === "hidden",
        sessionPaused: false,
      });

      const result = tickGameplay({
        session: current,
        settings: settingsRef.current,
        // Never feed a stale level — invalid samples pass 0 but audioValid=false blocks use.
        smoothed: freshness.valid ? (latestSampleRef.current?.smoothed ?? 0) : 0,
        nowMonoMs,
        runtime: runtimeRef.current,
        roster: listCreatures("forest"),
        audioValid: freshness.valid,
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
    if (calibrating || calibrationRef.current) {
      setBanner("Finish or cancel microphone calibration before starting.");
      return;
    }

    setBanner(null);
    const epoch = ++startEpochRef.current;
    const seed = `s_${Date.now().toString(36)}`;
    runtimeRef.current = createGameplayRuntime();
    latestSampleRef.current = null;

    const started = reduceSession(session, {
      type: "START",
      classId: activeClass.id,
      sceneId: "forest",
      seed,
      mode: "discovery",
      firstDiscoverySeconds: initialDiscoveryThreshold(settings),
      sfxMuted: settings.defaultSfxMuted,
    });
    setSession(started);
    sessionRef.current = started;

    try {
      wireEngine();
      // Stale epoch must not touch the global engine — a newer Start owns it.
      if (epoch !== startEpochRef.current || sessionRef.current.phase !== "requesting") {
        return;
      }
      await engineRef.current.start();
      if (epoch !== startEpochRef.current || sessionRef.current.phase !== "requesting") {
        return;
      }
      // Mic granted → Discovery runs immediately (SFX mute is independent).
      const granted = reduceSession(sessionRef.current, { type: "MIC_GRANTED" });
      setSession(granted);
      sessionRef.current = granted;
      setBanner(null);
    } catch (err) {
      if (epoch !== startEpochRef.current) return;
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
    startEpochRef.current += 1;
    calibrationRef.current?.cancel();
    engineRef.current.stop();
    latestSampleRef.current = null;
    setSession((prev) => reduceSession(prev, { type: "END" }));
  }

  function handleReset() {
    startEpochRef.current += 1;
    calibrationRef.current?.cancel();
    engineRef.current.stop();
    runtimeRef.current = createGameplayRuntime();
    latestSampleRef.current = null;
    const reset = reduceSession(session, { type: "RESET" });
    setSession(reset);
    sessionRef.current = reset;
    setLevel(0);
    setBanner(null);
  }

  function handlePause() {
    setSession((prev) => reduceSession(prev, { type: "PAUSE" }));
    // Reset continuous noise/recover timers and re-anchor clock (no backfill on Resume).
    runtimeRef.current = {
      ...runtimeRef.current,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 0,
      lastMonoMs: performance.now(),
    };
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

    const phase = sessionRef.current.phase;
    if (phase === "running" || phase === "paused" || phase === "requesting") {
      setCalibrationMessage(
        "End the classroom session before calibrating the microphone.",
      );
      return;
    }

    calibrationRef.current?.cancel();
    const sessionCal = new CalibrationSession();
    calibrationRef.current = sessionCal;
    setCalibrating(true);

    const result = await sessionCal.run({
      onPhase: (_phase, message) => setCalibrationMessage(message),
    });

    if (calibrationRef.current !== sessionCal) return;
    setCalibrating(false);
    calibrationRef.current = null;

    if (result.ok) {
      persistSettings({ calibration: result.calibration });
      setCalibrationMessage("Calibration saved.");
    } else {
      setCalibrationMessage(result.message);
    }

    // Idle-only calibration — rebind source for the next Start (no Resume gap).
    wireEngine();
  }

  function cancelCalibration() {
    calibrationRef.current?.cancel();
    calibrationRef.current = null;
    setCalibrating(false);
    setCalibrationMessage("Calibration cancelled.");
    wireEngine();
  }

  const hideChrome = (fullscreen || cssImmersive) && !chromeForced;
  const phaseLabel =
    session.phase === "running"
      ? `${session.phase}/${session.runningSubstate ?? "quiet"}`
      : session.phase;
  const over = level > settings.thresholds.partner;
  const sessionActive =
    session.phase === "running" ||
    session.phase === "paused" ||
    session.phase === "requesting";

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
          {session.sfxMuted ? " · sfx off" : ""}
          {settings.useSimulatedInput ? " · sim" : ""}
          {" · "}
          {settings.classroomActivity}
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
        sfxMuted={session.sfxMuted}
        showSimulator={settings.useSimulatedInput}
        hideChrome={hideChrome}
        onRevealChrome={() => setChromeForced(true)}
        onStart={() => {
          if (calibrating) {
            setBanner("Finish or cancel microphone calibration before starting.");
            return;
          }
          void handleStart();
        }}
        onPause={handlePause}
        onResume={() => setSession((prev) => reduceSession(prev, { type: "RESUME" }))}
        onEnd={handleEnd}
        onReset={handleReset}
        onToggleSfx={() =>
          setSession((prev) =>
            reduceSession(prev, {
              type: "SET_SFX_MUTED",
              sfxMuted: !prev.sfxMuted,
            }),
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
          sessionRunning={sessionActive}
          onChange={persistSettings}
          onClearCalibration={() => persistSettings({ calibration: null })}
          calibrating={calibrating}
          calibrationMessage={calibrationMessage}
          onStartCalibration={() => {
            void runCalibration();
          }}
          onCancelCalibration={cancelCalibration}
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
            const sample: VolumeSample = {
              t: 0,
              relative: next,
              smoothed: next,
              monoMs: performance.now(),
              valid: true,
            };
            latestSampleRef.current = sample;
            setLevel(next);
          }}
        />
      </FloatingPanel>
    </section>
  );
}
