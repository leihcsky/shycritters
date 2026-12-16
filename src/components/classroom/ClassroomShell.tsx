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
  FOREST_DECOR_BATCH01,
  FOREST_EGGS_BATCH01,
  getCreatureVisualSync,
  getForestSceneSync,
} from "@/lib/assets";
import { ClassStore } from "@/lib/class-store";
import { buildCodexEntries } from "@/lib/class-store/codex";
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
import { ClassPanel } from "./ClassPanel";
import { CodexPanel } from "./CodexPanel";
import { DevVolumeSimulator } from "./DevVolumeSimulator";
import { FloatingPanel } from "./FloatingPanel";
import { HabitatPanel } from "./HabitatPanel";
import { SceneViewport } from "./SceneViewport";
import { SettingsPanel } from "./SettingsPanel";
import { TeacherControls } from "./TeacherControls";
import styles from "./classroom.module.css";

type PanelId = "settings" | "class" | "simulator" | "codex" | "habitat" | null;

const AUTOSAVE_INTERVAL_MS = 5000;

/** Decor ids in unlock order — drives habitat growth commits. */
const FOREST_DECOR_ORDER: string[] = [...FOREST_DECOR_BATCH01]
  .sort((a, b) => a.unlockOrder - b.unlockOrder)
  .map((d) => d.id);

/** A hatch whose permanent commit failed to persist and can be retried. */
interface PendingHatchCommit {
  classId: string;
  egg: EggProgress;
  sceneId: string;
  seed: string;
}

function creatureSprite(creatureId: string) {
  const visual = getCreatureVisualSync(creatureId);
  const sprite =
    visual.sprites[visual.primaryMotion ?? "idle"] ?? visual.sprites.idle!;
  return { visual, sprite };
}

function decorLabel(id: string): string {
  const words = id.replace(/[^a-zA-Z0-9]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : id;
}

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
  const lastSaveFailMonoMsRef = useRef<number | null>(null);
  const saveErrorBannerRef = useRef<string | null>(null);
  const lastHabitatCommitMonoMsRef = useRef(0);
  const pendingSaveRef = useRef<PendingEggSave | null>(null);
  const pendingHatchCommitRef = useRef<PendingHatchCommit | null>(null);
  const hatchRetryInFlightRef = useRef(false);
  /** Eggs the teacher explicitly discarded — never re-written by autosave. */
  const discardedEggIdsRef = useRef(new Set<string>());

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
  const [classListTick, setClassListTick] = useState(0);
  const [pendingPrompt, setPendingPrompt] = useState<PendingEggSave | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [hatchRetry, setHatchRetry] = useState(false);
  const shellRef = useRef<HTMLElement>(null);

  sessionRef.current = session;
  settingsRef.current = settings;

  const { classes, activeClass } = useMemo(() => {
    const list = store.listClasses();
    const active =
      list.find((c) => c.id === store.getActiveClassId()) ?? list[0]!;
    return { classes: list, activeClass: active };
    // classListTick forces a refresh after class CRUD / hydrate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, classListTick]);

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

  /**
   * Single release path for audio-related resources: invalidates any in-flight
   * start, drops the reveal timer, cancels calibration, stops the engine and
   * forgets the last sample so nothing stale can be reused.
   */
  const stopAudioResources = useCallback(() => {
    startEpochRef.current += 1;
    clearRevealTimer();
    calibrationRef.current?.cancel();
    engineRef.current.stop();
    latestSampleRef.current = null;
  }, [clearRevealTimer]);

  /** Re-anchor the gameplay clock and noise timers — never backfill gaps. */
  const reanchorRuntime = useCallback(() => {
    runtimeRef.current = {
      ...runtimeRef.current,
      mildOverElapsedMs: 0,
      clearOverElapsedMs: 0,
      recoverElapsedMs: 0,
      lastMonoMs: performance.now(),
    };
  }, []);

  const saveIncompleteEgg = useCallback(
    (
      state: SessionState,
      opts?: { force?: boolean; quiet?: boolean },
    ): { ok: boolean; error?: string; skipped?: boolean } => {
      const egg = state.egg;
      if (!egg || egg.completed || !egg.present) {
        return { ok: true };
      }
      // Discarded eggs must never be resurrected by a late autosave.
      if (discardedEggIdsRef.current.has(egg.eggId)) {
        return { ok: true, skipped: true };
      }
      const mode = state.mode === "hatch" ? "hatch" : "discovery";
      const result = store.savePendingEgg({
        classId: state.classId || store.getActiveClassId(),
        sceneId: state.sceneId,
        sessionSeed: state.seed,
        mode,
        egg,
      });
      if (result.ok) {
        pendingSaveRef.current = result.pending;
        lastAutosaveMonoMsRef.current = performance.now();
        lastSaveFailMonoMsRef.current = null;
        if (saveErrorBannerRef.current) {
          const failedMessage = saveErrorBannerRef.current;
          saveErrorBannerRef.current = null;
          setBanner((prev) => (prev === failedMessage ? null : prev));
        }
        if (!opts?.quiet) {
          setPendingPrompt(result.pending);
        }
      } else {
        lastSaveFailMonoMsRef.current = performance.now();
        const message = `Could not save unfinished egg: ${
          result.error ?? "storage error"
        }`;
        saveErrorBannerRef.current = message;
        setBanner(message);
      }
      return { ok: result.ok, error: result.error };
    },
    [store],
  );

  /** Commit effective quiet time into habitat decor progress. */
  const commitHabitat = useCallback(
    (state: SessionState) => {
      if (!state.seed || state.effectiveQuietSeconds <= 0) return;
      lastHabitatCommitMonoMsRef.current = performance.now();
      const result = store.commitHabitatGrowth({
        classId: state.classId || store.getActiveClassId(),
        sceneId: state.sceneId,
        sessionSeed: state.seed,
        effectiveQuietSeconds: state.effectiveQuietSeconds,
        decorOrder: FOREST_DECOR_ORDER,
      });
      if (!result.ok) {
        setBanner(result.error ?? "Could not save habitat progress.");
      }
    },
    [store],
  );

  const refreshPendingPrompt = useCallback(() => {
    const phase = sessionRef.current.phase;
    if (phase === "running" || phase === "paused" || phase === "requesting") {
      return;
    }
    const pending = store.getPendingEgg(store.getActiveClassId());
    if (
      pending?.egg &&
      !pending.egg.completed &&
      !discardedEggIdsRef.current.has(pending.egg.eggId)
    ) {
      pendingSaveRef.current = pending;
      setPendingPrompt(pending);
      setPreferredMode(pending.mode);
      setBanner(
        "Unfinished egg saved — Continue hatching to resume, or Discard egg.",
      );
    } else {
      pendingSaveRef.current = null;
      setPendingPrompt(null);
    }
  }, [store]);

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
          commitHabitat(sessionRef.current);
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
  }, [persistSettings, saveIncompleteEgg, commitHabitat]);

  // Hydrate class list / settings synchronously, then progress from IndexedDB.
  useEffect(() => {
    let cancelled = false;
    store.loadFromLocalStorage();
    const loaded = store.getSettings();
    setSettings(loaded);
    settingsRef.current = loaded;
    setClassListTick((n) => n + 1);
    refreshPendingPrompt();
    void store.hydrateProgress().then(() => {
      if (cancelled) return;
      setClassListTick((n) => n + 1);
      refreshPendingPrompt();
    });
    return () => {
      cancelled = true;
    };
  }, [store, refreshPendingPrompt]);

  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribe((sample) => {
      latestSampleRef.current = sample;
      setLevel(sample.smoothed);
    });
    return () => {
      // Best-effort save on unmount / refresh.
      saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
      commitHabitat(sessionRef.current);
      stopAudioResources();
      unsub();
    };
  }, [stopAudioResources, saveIncompleteEgg, commitHabitat]);

  // Unified release: any terminal phase frees timers, calibration and the mic.
  useEffect(() => {
    if (
      session.phase === "completed" ||
      session.phase === "ended" ||
      session.phase === "error"
    ) {
      stopAudioResources();
    }
  }, [session.phase, stopAudioResources]);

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
        commitHabitat(sessionRef.current);
      } else {
        // Back in view: re-anchor and wait for a fresh sample (no backfill).
        reanchorRuntime();
        latestSampleRef.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [saveIncompleteEgg, commitHabitat, reanchorRuntime]);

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
            const commit: PendingHatchCommit = {
              classId: activeClass.id,
              egg,
              sceneId: result.session.sceneId,
              seed: result.session.seed,
            };
            const hatchResult = store.completeHatch({
              classId: commit.classId,
              egg: commit.egg,
              sceneId: commit.sceneId,
              sessionSeed: commit.seed,
            });
            if (hatchResult.ok) {
              pendingHatchCommitRef.current = null;
              setHatchRetry(false);
            } else {
              // Keep everything needed to retry the permanent commit.
              pendingHatchCommitRef.current = commit;
              setHatchRetry(true);
              setBanner(
                `Hatch progress could not be saved: ${
                  hatchResult.error ?? "storage error"
                }`,
              );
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
        const failMs = lastSaveFailMonoMsRef.current;
        const backingOff =
          failMs != null && nowMonoMs - failMs < AUTOSAVE_INTERVAL_MS;
        const due =
          forceSave ||
          nowMonoMs - lastAutosaveMonoMsRef.current >= AUTOSAVE_INTERVAL_MS;
        if (due && !backingOff) {
          saveIncompleteEgg(result.session, { quiet: true });
        }
      }

      // Habitat growth: only when quiet time accrued, throttled to the
      // autosave interval so we do not hit storage on every 100ms tick.
      const accrued =
        result.session.effectiveQuietSeconds > current.effectiveQuietSeconds;
      if (
        accrued &&
        nowMonoMs - lastHabitatCommitMonoMsRef.current >= AUTOSAVE_INTERVAL_MS
      ) {
        commitHabitat(result.session);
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
    commitHabitat,
  ]);

  const scene = getForestSceneSync();

  const viewportCreatures = useMemo(() => {
    const defs = listCreatures("forest");
    return session.creatures.map((instance) => {
      const def = defs.find((c) => c.id === instance.creatureId);
      const { sprite } = creatureSprite(instance.creatureId);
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
    const { sprite } = creatureSprite(id);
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

    // Always use a fresh session seed so habitat growth commits don't collide
    // with a prior session that shared a continued egg's old seed.
    const seed = `s_${Date.now().toString(36)}`;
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

    // A freshly created / continued egg is live again — allow autosave.
    if (egg) discardedEggIdsRef.current.delete(egg.eggId);

    setPendingPrompt(null);
    runtimeRef.current = createGameplayRuntime();
    latestSampleRef.current = null;
    lastHabitatCommitMonoMsRef.current = performance.now();
    clearRevealTimer();

    const started = reduceSession(sessionRef.current, {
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
      stopAudioResources();
    }
  }

  function handleEnd() {
    stopAudioResources();
    const ended = reduceSession(sessionRef.current, { type: "END" });
    sessionRef.current = ended;
    setSession(ended);
    commitHabitat(ended);
    if (ended.egg && !ended.egg.completed && ended.egg.present) {
      const saved = saveIncompleteEgg(ended, { force: true });
      if (saved.ok && !saved.skipped) {
        setBanner("Unfinished egg saved — Continue hatching when ready.");
      }
    }
  }

  function handleReset() {
    stopAudioResources();
    const current = sessionRef.current;
    commitHabitat(current);
    // Reset never deletes permanent progress; save incomplete egg first.
    if (current.egg && !current.egg.completed && current.egg.present) {
      const saved = saveIncompleteEgg(current, { force: true });
      if (saved.ok && !saved.skipped) {
        setBanner("Session reset. Unfinished egg was saved.");
      }
    } else {
      setBanner(null);
    }
    runtimeRef.current = createGameplayRuntime();
    const reset = reduceSession(current, { type: "RESET" });
    setSession(reset);
    sessionRef.current = reset;
    setLevel(0);
    const pending = store.getPendingEgg(activeClass.id);
    if (pending) setPendingPrompt(pending);
  }

  function handlePause() {
    const paused = reduceSession(sessionRef.current, { type: "PAUSE" });
    if (paused === sessionRef.current) return;
    sessionRef.current = paused;
    setSession(paused);
    saveIncompleteEgg(paused, { force: true, quiet: true });
    commitHabitat(paused);
    // Re-anchor clock — never backfill pause / sleep time on Resume.
    reanchorRuntime();
  }

  function handleResume() {
    reanchorRuntime();
    setSession((prev) => reduceSession(prev, { type: "RESUME" }));
  }

  function handleDismissReveal() {
    const next = reduceSession(sessionRef.current, { type: "DISMISS_EGG_REVEAL" });
    sessionRef.current = next;
    setSession(next);
    if (next.mode === "hatch" && next.phase === "completed") {
      // Hatch Finish: release the mic and timers right away.
      commitHabitat(next);
      stopAudioResources();
    }
  }

  async function retryHatchCommit() {
    const commit = pendingHatchCommitRef.current;
    if (!commit) {
      setHatchRetry(false);
      return;
    }
    if (hatchRetryInFlightRef.current) return;
    hatchRetryInFlightRef.current = true;
    try {
      const result = await store.completeHatchAsync({
        classId: commit.classId,
        egg: commit.egg,
        sceneId: commit.sceneId,
        sessionSeed: commit.seed,
      });
      if (result.ok) {
        if (pendingHatchCommitRef.current === commit) {
          pendingHatchCommitRef.current = null;
        }
        setHatchRetry(false);
        setPendingPrompt((prev) =>
          prev?.egg.eggId === commit.egg.eggId ? null : prev,
        );
        setBanner("Hatch progress saved.");
        setClassListTick((n) => n + 1);
      } else {
        // Keep the commit so Retry stays available.
        setBanner(
          `Hatch progress could not be saved: ${result.error ?? "storage error"}`,
        );
      }
    } finally {
      hatchRetryInFlightRef.current = false;
    }
  }

  function requestDiscardPending() {
    setConfirmDiscard(true);
  }

  function confirmDiscardPending() {
    const classId = activeClass.id;
    const target = pendingPrompt ?? store.getPendingEgg(classId);
    const eggId = target?.egg.eggId;
    setConfirmDiscard(false);
    if (!eggId) {
      pendingSaveRef.current = null;
      setPendingPrompt(null);
      return;
    }

    const result = store.discardPendingEgg(classId, eggId);
    if (result.ok && result.cleared) {
      discardedEggIdsRef.current.add(eggId);
      if (sessionRef.current.egg?.eggId === eggId) {
        const cleared = reduceSession(sessionRef.current, { type: "ABANDON_EGG" });
        sessionRef.current = cleared;
        setSession(cleared);
      }
      pendingSaveRef.current = null;
      setPendingPrompt(null);
      setBanner("Saved egg discarded.");
      return;
    }

    if (result.ok) {
      // Nothing matched the saved egg any more — resync with the store.
      refreshPendingPrompt();
      setBanner("No matching saved egg was found to discard.");
      return;
    }

    // Persist failed: the egg is NOT discarded. Restore the in-memory copy so
    // Continue hatching still works, and keep the prompt visible.
    if (target) {
      store.savePendingEgg({
        classId,
        sceneId: target.sceneId,
        sessionSeed: target.sessionSeed,
        mode: target.mode,
        egg: target.egg,
      });
    }
    setBanner(
      `Could not discard saved egg: ${result.error ?? "storage error"}. The egg was kept.`,
    );
  }

  // Resets everything tied to the previous class after the active class changed.
  function afterActiveClassChanged() {
    const fresh = createSession({
      classId: store.getActiveClassId(),
      sceneId: "forest",
      creatures: [],
      sfxMuted: sessionRef.current.sfxMuted,
    });
    sessionRef.current = fresh;
    setSession(fresh);
    runtimeRef.current = createGameplayRuntime();
    latestSampleRef.current = null;
    setLevel(0);
    setConfirmDiscard(false);
    setBanner(null);
    setClassListTick((n) => n + 1);
    refreshPendingPrompt();
  }

  function handleCreateClass(name: string): { ok: boolean; error?: string } {
    const created = store.createClass(name);
    if ("error" in created) {
      return { ok: false, error: created.error };
    }
    setClassListTick((n) => n + 1);
    return { ok: true };
  }

  function handleRenameClass(id: string, name: string): boolean {
    const ok = store.renameClass(id, name);
    if (ok) setClassListTick((n) => n + 1);
    return ok;
  }

  function handleSwitchClass(id: string): { ok: boolean; error?: string } {
    if (sessionActive) {
      return {
        ok: false,
        error: "End the current session before switching classes.",
      };
    }
    if (id === store.getActiveClassId()) return { ok: true };
    // Persist anything still pending for the class we are leaving.
    saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
    commitHabitat(sessionRef.current);
    if (!store.setActiveClass(id)) {
      return { ok: false, error: "Class not found." };
    }
    afterActiveClassChanged();
    return { ok: true };
  }

  function handleDeleteClass(id: string): { ok: boolean; error?: string } {
    const isActive = id === store.getActiveClassId();
    if (isActive && sessionActive) {
      return {
        ok: false,
        error: "End the current session before deleting the active class.",
      };
    }
    if (!store.deleteClass(id)) {
      return { ok: false, error: "This class cannot be deleted." };
    }
    if (pendingHatchCommitRef.current?.classId === id) {
      pendingHatchCommitRef.current = null;
      setHatchRetry(false);
    }
    if (isActive) {
      afterActiveClassChanged();
    } else {
      setClassListTick((n) => n + 1);
    }
    return { ok: true };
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

  // Panel data is derived only while the panel is open.
  const codexData = (() => {
    if (panel !== "codex") return null;
    const roster = listCreatures("forest");
    const entries = buildCodexEntries(store.getProgress(activeClass.id), roster).map(
      (entry) => {
        const { visual, sprite } = creatureSprite(entry.creatureId);
        return {
          ...entry,
          spriteUrl: sprite.url,
          silhouetteUrl: visual.silhouetteUrl,
          placeholder: sprite.placeholder,
        };
      },
    );
    return {
      entries,
      discoveredCount: entries.filter((e) => e.discovered).length,
      totalCount: roster.length,
    };
  })();

  const habitatData = (() => {
    if (panel !== "habitat") return null;
    const habitat = store.getHabitat(activeClass.id, "forest");
    const roster = listCreatures("forest");
    const decor = [...FOREST_DECOR_BATCH01]
      .sort((a, b) => a.unlockOrder - b.unlockOrder)
      .map((d) => ({
        id: d.id,
        unlocked: habitat.unlockedDecorIds.includes(d.id),
        url: d.asset.url,
        name: decorLabel(d.id),
      }));
    const residents = habitat.residents.map((r) => ({
      residentId: r.residentId,
      name: roster.find((c) => c.id === r.creatureId)?.name ?? r.creatureId,
      spriteUrl: creatureSprite(r.creatureId).sprite.url,
      arrivedAt: r.arrivedAt,
    }));
    return { habitat, decor, residents };
  })();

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
              onClick={handleDismissReveal}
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

      {banner || pendingPrompt || hatchRetry ? (
        <div className={styles.banner} role="alert">
          {banner}
          {hatchRetry ? (
            <div className={styles.revealActions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={() => {
                  void retryHatchCommit();
                }}
              >
                Retry
              </button>
            </div>
          ) : null}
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
        onOpenCodex={() => setPanel("codex")}
        onOpenHabitat={() => {
          // Flush in-session quiet time so the panel shows current progress.
          if (sessionActive) commitHabitat(sessionRef.current);
          setPanel("habitat");
        }}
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
        <ClassPanel
          classes={classes}
          activeClassId={activeClass.id}
          sessionActive={sessionActive}
          onCreate={handleCreateClass}
          onRename={handleRenameClass}
          onSwitch={handleSwitchClass}
          onDelete={handleDeleteClass}
        />
      </FloatingPanel>

      <FloatingPanel
        title="Codex"
        open={panel === "codex"}
        onClose={() => setPanel(null)}
      >
        {codexData ? (
          <CodexPanel
            entries={codexData.entries}
            discoveredCount={codexData.discoveredCount}
            totalCount={codexData.totalCount}
          />
        ) : null}
      </FloatingPanel>

      <FloatingPanel
        title="Habitat"
        open={panel === "habitat"}
        onClose={() => setPanel(null)}
      >
        {habitatData ? (
          <HabitatPanel
            habitat={habitatData.habitat}
            decor={habitatData.decor}
            residents={habitatData.residents}
          />
        ) : null}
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
