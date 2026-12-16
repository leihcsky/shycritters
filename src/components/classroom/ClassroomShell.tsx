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
  FOREST_EGGS_BATCH01,
  getCreatureVisualSync,
  getForestSceneSync,
} from "@/lib/assets";
import { ClassStore } from "@/lib/class-store";
import { listCreatures } from "@/lib/creature-registry";
import {
  createGameplayRuntime,
  createHatchModeEgg,
  createSession,
  initialDiscoveryThreshold,
  reduceSession,
  resolveEggSprite,
  tickGameplay,
  type GameplayRuntime,
} from "@/lib/session-engine";
import type { AppSettings, EggProgress, PendingEggSave, SessionState } from "@/lib/types";
import type { AnimationKind } from "@/lib/types/assets";
import { DevVolumeSimulator } from "./DevVolumeSimulator";
import { FloatingPanel } from "./FloatingPanel";
import { SceneViewport } from "./SceneViewport";
import { SettingsPanel } from "./SettingsPanel";
import { TeacherControls } from "./TeacherControls";
import styles from "./classroom.module.css";

type PanelId = "settings" | "class" | "simulator" | null;

const AUTOSAVE_INTERVAL_MS = 5000;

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
  const revealTimerRef = useRef<number | null>(null);
  const lastAutosaveMonoMsRef = useRef(0);
  const pendingSaveRef = useRef<PendingEggSave | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => store.getSettings());
  const [session, setSession] = useState<SessionState>(() =>
    createSession({ sceneId: "forest", creatures: [], sfxMuted: true }),
  );
  const [preferredMode, setPreferredMode] = useState<"discovery" | "hatch">(
    "discovery",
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
  const [pendingPrompt, setPendingPrompt] = useState<PendingEggSave | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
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

  const clearRevealTimer = useCallback(() => {
    if (revealTimerRef.current != null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  const saveIncompleteEgg = useCallback(
    (
      state: SessionState,
      opts?: { force?: boolean; quiet?: boolean },
    ): { ok: boolean; error?: string } => {
      const egg = state.egg;
      if (!egg || egg.completed || !egg.present) {
        return { ok: true };
      }
      const mode = state.mode === "hatch" ? "hatch" : "discovery";
      const result = store.savePendingEgg({
        classId: state.classId || activeClass.id,
        sceneId: state.sceneId,
        sessionSeed: state.seed,
        mode,
        egg,
      });
      if (result.ok) {
        pendingSaveRef.current = result.pending;
        lastAutosaveMonoMsRef.current = performance.now();
        if (!opts?.quiet) {
          setPendingPrompt(result.pending);
        }
      } else if (!opts?.quiet) {
        setBanner(result.error ?? "Could not save unfinished egg.");
      }
      return result;
    },
    [store, activeClass.id],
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
          // Preserve unfinished egg before leaving running.
          saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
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
  }, [persistSettings, saveIncompleteEgg]);

  useEffect(() => {
    store.loadFromLocalStorage();
    const loaded = store.getSettings();
    setSettings(loaded);
    settingsRef.current = loaded;
    const pending = store.getPendingEgg(store.getActiveClassId());
    if (pending?.egg && !pending.egg.completed) {
      pendingSaveRef.current = pending;
      setPendingPrompt(pending);
      setPreferredMode(pending.mode);
      setBanner(
        "Unfinished egg saved — Continue hatching to resume, or Discard egg.",
      );
    }
  }, [store]);

  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribe((sample) => {
      latestSampleRef.current = sample;
      setLevel(sample.smoothed);
    });
    return () => {
      startEpochRef.current += 1;
      clearRevealTimer();
      calibrationRef.current?.cancel();
      // Best-effort save on unmount / refresh.
      saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
      unsub();
      engine.stop();
    };
  }, [clearRevealTimer, saveIncompleteEgg]);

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
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [saveIncompleteEgg]);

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
        smoothed: freshness.valid ? (latestSampleRef.current?.smoothed ?? 0) : 0,
        nowMonoMs,
        runtime: runtimeRef.current,
        roster: listCreatures("forest"),
        audioValid: freshness.valid,
        documentHidden: document.visibilityState === "hidden",
        maxVisible: 6,
        motionByCreatureId,
        classKnownIds: store.knownCreatureIds(activeClass.id),
      });
      runtimeRef.current = result.runtime;

      let forceSave = false;
      for (const event of result.events) {
        if (event.type === "egg-appeared" || event.type === "egg-stage") {
          forceSave = true;
        }
        if (event.type === "hatch-completed") {
          const egg = result.session.egg;
          if (egg) {
            const hatchResult = store.completeHatch({
              classId: activeClass.id,
              egg,
              sceneId: result.session.sceneId,
              sessionSeed: result.session.seed,
            });
            if (!hatchResult.ok) {
              setBanner(hatchResult.error ?? "Could not save hatch progress.");
            }
          }
          clearRevealTimer();
          const revealMs = settingsRef.current.reducedMotion ? 500 : 3000;
          revealTimerRef.current = window.setTimeout(() => {
            setSession((prev) => {
              if (!prev.egg || prev.egg.revealState !== "revealing") return prev;
              return {
                ...prev,
                egg: { ...prev.egg, revealState: "awaiting" },
              };
            });
          }, revealMs);
        }
        if (event.type === "discovered") {
          store.recordDiscovery(activeClass.id, {
            creatureId: event.creatureId,
            discoveredAt: new Date().toISOString(),
            source: "discovery",
            sessionSeed: result.session.seed,
          });
        }
      }

      const egg = result.session.egg;
      if (egg?.present && !egg.completed) {
        const due =
          forceSave ||
          nowMonoMs - lastAutosaveMonoMsRef.current >= AUTOSAVE_INTERVAL_MS;
        if (due) {
          saveIncompleteEgg(result.session, { quiet: true });
        }
      }

      if (result.session !== current) {
        sessionRef.current = result.session;
        setSession(result.session);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [
    motionByCreatureId,
    store,
    activeClass.id,
    clearRevealTimer,
    saveIncompleteEgg,
  ]);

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

  const viewportEgg = useMemo(() => {
    if (!session.egg?.present) return null;
    const sprite = resolveEggSprite(session.egg, FOREST_EGGS_BATCH01);
    return {
      progress: session.egg,
      spriteUrl: sprite.url,
      placeholder: sprite.placeholder,
    };
  }, [session.egg]);

  const rewardVisual = useMemo(() => {
    const id = session.egg?.rewardCreatureId;
    if (!id) return null;
    const def = listCreatures("forest").find((c) => c.id === id);
    const visual = getCreatureVisualSync(id);
    const sprite =
      visual.sprites[visual.primaryMotion ?? "idle"] ?? visual.sprites.idle!;
    return {
      name: def?.name ?? id,
      spriteUrl: sprite.url,
      placeholder: sprite.placeholder,
    };
  }, [session.egg?.rewardCreatureId]);

  async function handleStart(opts?: { continuePending?: boolean }) {
    if (calibrating || calibrationRef.current) {
      setBanner("Finish or cancel microphone calibration before starting.");
      return;
    }

    setBanner(null);
    setConfirmDiscard(false);
    const epoch = ++startEpochRef.current;
    const pending = store.getPendingEgg(activeClass.id);
    const continuing =
      Boolean(opts?.continuePending) &&
      Boolean(pending?.egg && !pending.egg.completed);

    const seed = continuing && pending
      ? pending.sessionSeed
      : `s_${Date.now().toString(36)}`;
    const mode =
      continuing && pending
        ? pending.mode
        : preferredMode;
    const classKnown = store.knownCreatureIds(activeClass.id);

    let egg: EggProgress | null = null;
    if (continuing && pending) {
      egg = {
        ...pending.egg,
        revealState: "none",
        completed: false,
        present: true,
      };
      setPreferredMode(pending.mode);
    } else if (mode === "hatch") {
      egg = createHatchModeEgg({
        seed,
        targetMinutes: settings.hatch.hatchModeTargetMinutes,
        roster: listCreatures("forest"),
        discoveredIds: [],
        classKnownIds: classKnown,
      });
    }

    setPendingPrompt(null);
    runtimeRef.current = createGameplayRuntime();
    latestSampleRef.current = null;
    clearRevealTimer();

    const started = reduceSession(session, {
      type: "START",
      classId: activeClass.id,
      sceneId: continuing && pending ? pending.sceneId : "forest",
      seed,
      mode,
      egg,
      firstDiscoverySeconds: initialDiscoveryThreshold(settings),
      sfxMuted: settings.defaultSfxMuted,
    });
    setSession(started);
    sessionRef.current = started;

    // Persist new / resumed egg immediately (not every tick).
    if (egg && !egg.completed) {
      const saved = saveIncompleteEgg(started, { force: true, quiet: true });
      if (!saved.ok) {
        setBanner(saved.error ?? "Could not save egg progress.");
      }
    }

    try {
      wireEngine();
      if (epoch !== startEpochRef.current || sessionRef.current.phase !== "requesting") {
        return;
      }
      await engineRef.current.start();
      if (epoch !== startEpochRef.current || sessionRef.current.phase !== "requesting") {
        return;
      }
      const granted = reduceSession(sessionRef.current, { type: "MIC_GRANTED" });
      setSession(granted);
      sessionRef.current = granted;
      setBanner(null);
    } catch (err) {
      if (epoch !== startEpochRef.current) return;
      const message =
        err instanceof Error ? err.message : "Microphone could not be started.";
      // Keep pending egg — do not clear on permission failure.
      saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
      const denied = reduceSession(sessionRef.current, {
        type: "MIC_DENIED",
        message,
      });
      setSession(denied);
      sessionRef.current = denied;
      const pendingAfter = store.getPendingEgg(activeClass.id);
      if (pendingAfter) setPendingPrompt(pendingAfter);
      setBanner(`${message} Unfinished egg progress was kept.`);
      engineRef.current.stop();
    }
  }

  function handleEnd() {
    startEpochRef.current += 1;
    clearRevealTimer();
    calibrationRef.current?.cancel();
    engineRef.current.stop();
    latestSampleRef.current = null;
    setSession((prev) => {
      const ended = reduceSession(prev, { type: "END" });
      if (ended.egg && !ended.egg.completed && ended.egg.present) {
        const saved = saveIncompleteEgg(ended, { force: true });
        if (saved.ok) {
          setBanner("Unfinished egg saved — Continue hatching when ready.");
        }
      }
      return ended;
    });
  }

  function handleReset() {
    startEpochRef.current += 1;
    clearRevealTimer();
    calibrationRef.current?.cancel();
    engineRef.current.stop();
    // Reset never deletes permanent progress; save incomplete egg first.
    if (session.egg && !session.egg.completed && session.egg.present) {
      saveIncompleteEgg(session, { force: true });
      setBanner("Session reset. Unfinished egg was saved.");
    } else {
      setBanner(null);
    }
    runtimeRef.current = createGameplayRuntime();
    latestSampleRef.current = null;
    const reset = reduceSession(session, { type: "RESET" });
    setSession(reset);
    sessionRef.current = reset;
    setLevel(0);
    const pending = store.getPendingEgg(activeClass.id);
    if (pending) setPendingPrompt(pending);
  }

  function handlePause() {
    setSession((prev) => {
      const paused = reduceSession(prev, { type: "PAUSE" });
      saveIncompleteEgg(paused, { force: true, quiet: true });
      return paused;
    });
    // Re-anchor clock — never backfill pause / sleep time on Resume.
    runtimeRef.current = {
      ...runtimeRef.current,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 0,
      lastMonoMs: performance.now(),
    };
  }

  function handleResume() {
    runtimeRef.current = {
      ...runtimeRef.current,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 0,
      lastMonoMs: performance.now(),
    };
    setSession((prev) => reduceSession(prev, { type: "RESUME" }));
  }

  function requestDiscardPending() {
    setConfirmDiscard(true);
  }

  function confirmDiscardPending() {
    store.clearPendingEgg(activeClass.id);
    pendingSaveRef.current = null;
    setPendingPrompt(null);
    setConfirmDiscard(false);
    setBanner("Saved egg discarded.");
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
  const idleLike =
    session.phase === "idle" ||
    session.phase === "ended" ||
    session.phase === "completed" ||
    session.phase === "error";
  const showReveal =
    session.egg?.completed &&
    (session.egg.revealState === "revealing" ||
      session.egg.revealState === "awaiting");
  const canShowDeferred =
    session.egg?.completed && session.egg.revealState === "deferred";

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
        egg={viewportEgg}
        reducedMotion={settings.reducedMotion}
      />

      {showReveal && rewardVisual ? (
        <div
          className={`${styles.revealCard} ${
            settings.reducedMotion ? "" : styles.revealCardAnimate
          }`}
          role="dialog"
          aria-label="Hatch reveal"
        >
          <h2>A new critter hatched!</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.revealSprite}
            src={rewardVisual.spriteUrl}
            alt={rewardVisual.name}
            draggable={false}
          />
          <p className={styles.revealName}>{rewardVisual.name}</p>
          <div className={styles.revealActions}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={() =>
                setSession((prev) =>
                  reduceSession(prev, { type: "DISMISS_EGG_REVEAL" }),
                )
              }
            >
              {session.mode === "hatch" ? "Finish" : "Continue class"}
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={() =>
                setSession((prev) =>
                  reduceSession(prev, { type: "DEFER_EGG_REVEAL" }),
                )
              }
            >
              Hide for now
            </button>
          </div>
        </div>
      ) : null}

      {canShowDeferred ? (
        <div className={styles.deferredChip}>
          <button
            type="button"
            className={styles.btn}
            onClick={() =>
              setSession((prev) =>
                reduceSession(prev, { type: "SHOW_DEFERRED_EGG_REVEAL" }),
              )
            }
          >
            Show hatch reward
          </button>
        </div>
      ) : null}

      {banner || pendingPrompt ? (
        <div className={styles.banner} role="alert">
          {banner}
          {idleLike && pendingPrompt && !confirmDiscard ? (
            <div className={styles.revealActions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={() => void handleStart({ continuePending: true })}
                disabled={calibrating}
              >
                Continue hatching
              </button>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnDanger}`}
                onClick={requestDiscardPending}
              >
                Discard egg
              </button>
            </div>
          ) : null}
          {confirmDiscard ? (
            <div className={styles.revealActions}>
              <span>Discard unfinished egg permanently?</span>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnDanger}`}
                onClick={confirmDiscardPending}
              >
                Yes, discard
              </button>
              <button
                type="button"
                className={styles.btn}
                onClick={() => setConfirmDiscard(false)}
              >
                Cancel
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {session.phase === "completed" && session.mode === "hatch" ? (
        <div className={styles.banner} role="status">
          Hatch complete. Start again for a new egg, or switch to Discovery.
        </div>
      ) : null}

      <div className={styles.statusChip} aria-live="polite">
        <span>
          {activeClass.name} ·{" "}
          {sessionActive
            ? session.mode
            : preferredMode}{" "}
          · {phaseLabel}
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
          {session.mode === "hatch"
            ? `egg ${session.egg?.stagePercent ?? 0}%`
            : `${session.discoveredIds.length}/6`}{" "}
          · {Math.floor(session.effectiveQuietSeconds)}s
          {session.egg?.present && session.mode !== "hatch"
            ? ` · egg ${session.egg.stagePercent}%`
            : ""}
        </span>
      </div>

      <TeacherControls
        phase={session.phase}
        mode={sessionActive ? session.mode : preferredMode}
        fullscreen={hideChrome}
        sfxMuted={session.sfxMuted}
        showSimulator={settings.useSimulatedInput}
        hideChrome={hideChrome}
        startDisabled={calibrating}
        startDisabledReason={
          calibrating
            ? "Finish or cancel microphone calibration before starting."
            : null
        }
        onRevealChrome={() => setChromeForced(true)}
        onModeChange={(mode) => {
          if (pendingPrompt) {
            setBanner(
              "Continue or discard the unfinished egg before switching modes.",
            );
            return;
          }
          setPreferredMode(mode);
        }}
        onStart={() => {
          if (calibrating) {
            setBanner("Finish or cancel microphone calibration before starting.");
            return;
          }
          if (pendingPrompt) {
            void handleStart({ continuePending: true });
            return;
          }
          void handleStart();
        }}
        onPause={handlePause}
        onResume={handleResume}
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
          Hatches recorded: {store.getProgress(activeClass.id).hatches.length}.
          Full class / codex / habitat UI arrives in Phase 3. Reset never deletes
          permanent progress.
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
