"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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
} from "@/lib/assets";
import {
  ClassStore,
  type HydrationStatus,
  type PersistStatus,
} from "@/lib/class-store";
import {
  buildCodexEntries,
  codexCollectionStats,
} from "@/lib/class-store/codex";
import {
  buildPhase4AProgress,
  buildPhase4ASession,
  densityCount,
  parsePhase4AScenario,
  phase4ALabel,
  type Phase4AScenario,
} from "@/lib/class-store/visual-review";
import { listCreatures } from "@/lib/creature-registry";
import {
  RARITY_LABEL,
  rarityForCreature,
  type CreatureRarity,
} from "@/lib/creature-registry/rarity";
import {
  MEADOW_CREATURE_IDS,
  meadowMaxVisibleForFrame,
  nextAdaptiveDrawCap,
} from "@/lib/meadow-engine";
import { habitatFullyGrown } from "@/lib/scene-renderer";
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
import type {
  AppSettings,
  EggProgress,
  PendingEggSave,
  SessionState,
} from "@/lib/types";
import type { AnimationKind } from "@/lib/types/assets";
import { ClassPanel } from "./ClassPanel";
import { ClassroomHud } from "./ClassroomHud";
import { CodexPanel } from "./CodexPanel";
import { DevVolumeSimulator } from "./DevVolumeSimulator";
import { FloatingPanel } from "./FloatingPanel";
import { HabitatPanel } from "./HabitatPanel";
import { MeadowScene } from "./MeadowScene";
import { SettingsPanel } from "./SettingsPanel";
import { WelcomeStartCard } from "./WelcomeStartCard";
import styles from "./classroom.module.css";

/** On-screen meadow cap — separate from cumulative discovery count. */
const MEADOW_MAX_VISIBLE = 40;

type PanelId =
  "settings" | "class" | "simulator" | "codex" | "habitat" | "help" | null;

const AUTOSAVE_INTERVAL_MS = 5000;
/** Milliseconds of inactivity (while running, no panels/banners) before the HUD fades. */
const CHROME_IDLE_HIDE_MS = 5000;
/** Brief success / info banners (e.g. discard confirmed) auto-clear after this. */
const EPHEMERAL_BANNER_MS = 2800;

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
  const bannerClearTimerRef = useRef<number | null>(null);
  const spawnCueTimerRef = useRef<number | null>(null);
  const lastAutosaveMonoMsRef = useRef(0);
  const lastSaveFailMonoMsRef = useRef<number | null>(null);
  const saveErrorBannerRef = useRef<string | null>(null);
  const lastHabitatCommitMonoMsRef = useRef(0);
  const pendingSaveRef = useRef<PendingEggSave | null>(null);
  const pendingHatchCommitRef = useRef<PendingHatchCommit | null>(null);
  const hatchRetryInFlightRef = useRef(false);
  const hydratePromiseRef = useRef<ReturnType<
    ClassStore["hydrateProgress"]
  > | null>(null);
  const mountedRef = useRef(false);
  const autosaveInFlightRef = useRef(false);
  /** Eggs the teacher explicitly discarded — never re-written by autosave. */
  const discardedEggIdsRef = useRef(new Set<string>());

  const [settings, setSettings] = useState<AppSettings>(() =>
    store.getSettings(),
  );
  const [session, setSession] = useState<SessionState>(() =>
    createSession({ sceneId: "forest", creatures: [], sfxMuted: true }),
  );
  const [preferredMode, setPreferredMode] = useState<"discovery" | "hatch">(
    "discovery",
  );
  /** First-visit Start card — hidden after a successful start until refresh. */
  const [welcomeIntroDone, setWelcomeIntroDone] = useState(false);
  const [level, setLevel] = useState(0);
  const [pattern, setPattern] = useState<SimulatedVolumePattern>("quiet");
  const [panel, setPanel] = useState<PanelId>(null);
  /** Settings “Show all critters” peek — does not write class progress. */
  const [meadowPreview, setMeadowPreview] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [cssImmersive, setCssImmersive] = useState(false);
  const [chromeIdleHidden, setChromeIdleHidden] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [spawnCue, setSpawnCue] = useState<{
    name: string;
    rarity: CreatureRarity;
    repeat: boolean;
  } | null>(null);
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationMessage, setCalibrationMessage] = useState<string | null>(
    null,
  );
  const [settingsTick, setSettingsTick] = useState(0);
  const [classListTick, setClassListTick] = useState(0);
  const [progressTick, setProgressTick] = useState(0);
  const [hydrationStatus, setHydrationStatus] =
    useState<HydrationStatus>("pending");
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  const [persistStatus, setPersistStatus] = useState<PersistStatus>("idle");
  const [persistRetrying, setPersistRetrying] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<PendingEggSave | null>(
    null,
  );
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [hatchRetry, setHatchRetry] = useState(false);
  const [phase4A, setPhase4A] = useState<Phase4AScenario | null>(null);
  const [multiTabWarning, setMultiTabWarning] = useState<string | null>(null);
  const shellRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const visualReviewAppliedRef = useRef(false);
  /** Soft draw cap from the letterboxed scene frame — not discovery totals. */
  const [frameVisibleCap, setFrameVisibleCap] = useState(MEADOW_MAX_VISIBLE);
  /** Runtime FPS guard — lowers draw count only; discovery keeps recording. */
  const [perfVisibleCap, setPerfVisibleCap] = useState(MEADOW_MAX_VISIBLE);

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

  const clearBannerTimer = useCallback(() => {
    if (bannerClearTimerRef.current != null) {
      window.clearTimeout(bannerClearTimerRef.current);
      bannerClearTimerRef.current = null;
    }
  }, []);

  /** Show a short-lived status banner that clears itself (unless replaced). */
  const flashBanner = useCallback(
    (message: string, ms = EPHEMERAL_BANNER_MS) => {
      clearBannerTimer();
      setBanner(message);
      bannerClearTimerRef.current = window.setTimeout(() => {
        bannerClearTimerRef.current = null;
        setBanner((prev) => (prev === message ? null : prev));
      }, ms);
    },
    [clearBannerTimer],
  );

  const showSpawnCue = useCallback(
    (creatureId: string, repeat: boolean) => {
      const def = listCreatures("forest").find((c) => c.id === creatureId);
      const rarity = rarityForCreature(creatureId);
      const ms =
        rarity === "legendary" ? 3200 : rarity === "rare" ? 2600 : 1800;
      if (spawnCueTimerRef.current != null) {
        window.clearTimeout(spawnCueTimerRef.current);
      }
      setSpawnCue({
        name: def?.name ?? creatureId,
        rarity,
        repeat,
      });
      spawnCueTimerRef.current = window.setTimeout(() => {
        spawnCueTimerRef.current = null;
        setSpawnCue(null);
      }, ms);
    },
    [],
  );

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

  const bumpProgress = useCallback(() => setProgressTick((n) => n + 1), []);

  const saveIncompleteEgg = useCallback(
    async (
      state: SessionState,
      opts?: { force?: boolean; quiet?: boolean },
    ): Promise<{ ok: boolean; error?: string; skipped?: boolean }> => {
      const egg = state.egg;
      if (!egg || egg.completed || !egg.present) {
        return { ok: true };
      }
      // Discarded eggs must never be resurrected by a late autosave.
      if (discardedEggIdsRef.current.has(egg.eggId)) {
        return { ok: true, skipped: true };
      }
      const mode = state.mode === "hatch" ? "hatch" : "discovery";
      const result = await store.savePendingEgg({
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
        if (!opts?.quiet && !discardedEggIdsRef.current.has(egg.eggId)) {
          setPendingPrompt(result.pending);
        }
        bumpProgress();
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
    [store, bumpProgress],
  );

  /** Commit effective quiet time into habitat decor progress. */
  const commitHabitat = useCallback(
    async (state: SessionState): Promise<void> => {
      if (!state.seed || state.effectiveQuietSeconds <= 0) return;
      lastHabitatCommitMonoMsRef.current = performance.now();
      const result = await store.commitHabitatGrowth({
        classId: state.classId || store.getActiveClassId(),
        sceneId: state.sceneId,
        sessionSeed: state.seed,
        effectiveQuietSeconds: state.effectiveQuietSeconds,
        decorOrder: FOREST_DECOR_ORDER,
      });
      if (!result.ok) {
        setBanner(result.error ?? "Could not save habitat progress.");
      }
      if (result.deltaSeconds > 0 || result.unlockedNow.length > 0) {
        bumpProgress();
      }
    },
    [store, bumpProgress],
  );

  /** Awaited permanent hatch commit; keeps the commit for Retry on failure. */
  const commitHatch = useCallback(
    async (commit: PendingHatchCommit, opts?: { retry?: boolean }) => {
      if (opts?.retry && hatchRetryInFlightRef.current) return;
      hatchRetryInFlightRef.current = true;
      try {
        const result = await store.completeHatch({
          classId: commit.classId,
          egg: commit.egg,
          sceneId: commit.sceneId,
          sessionSeed: commit.seed,
        });
        // Memory is updated before persist — always refresh the meadow so the
        // hatched resident appears even when IndexedDB save fails.
        setClassListTick((n) => n + 1);
        bumpProgress();
        if (result.ok) {
          if (pendingHatchCommitRef.current === commit) {
            pendingHatchCommitRef.current = null;
          }
          setHatchRetry(false);
          if (opts?.retry) {
            setPendingPrompt((prev) =>
              prev?.egg.eggId === commit.egg.eggId ? null : prev,
            );
            flashBanner("Hatch progress saved.");
          }
        } else {
          // Keep the commit so Retry stays available.
          pendingHatchCommitRef.current = commit;
          setHatchRetry(true);
          setBanner(
            `Hatch progress could not be saved: ${result.error ?? "storage error"}`,
          );
        }
      } finally {
        hatchRetryInFlightRef.current = false;
      }
    },
    [store, bumpProgress, flashBanner],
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
          if (
            shouldClearCalibration(settingsRef.current.calibration, deviceId)
          ) {
            persistSettings({ calibration: null });
            setBanner("Microphone changed — previous calibration cleared.");
          }
        },
        onError: (err) => {
          latestSampleRef.current = null;
          // Preserve unfinished egg before leaving running.
          void saveIncompleteEgg(sessionRef.current, {
            force: true,
            quiet: true,
          });
          void commitHabitat(sessionRef.current);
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

  /** Run (or re-run) IndexedDB hydration; shares one in-flight promise. */
  const runHydration = useCallback(
    async (opts?: { fresh?: boolean }) => {
      if (opts?.fresh || !hydratePromiseRef.current) {
        hydratePromiseRef.current = store.hydrateProgress();
      }
      const promise = hydratePromiseRef.current;
      // hydrateProgress flips the store to "loading" synchronously.
      setHydrationStatus("loading");
      setHydrationError(null);
      const result = await promise;
      if (!mountedRef.current) return;
      setHydrationStatus(store.getHydrationStatus());
      setClassListTick((n) => n + 1);
      bumpProgress();
      if (result.status === "error") {
        setHydrationError(result.error ?? "Could not load saved progress.");
        return;
      }
      refreshPendingPrompt();
      const failed = result.migration?.failed ?? [];
      if (failed.length > 0) {
        setBanner(
          `Some saved progress could not be migrated: ${failed
            .map((f) => `${f.classId}: ${f.error}`)
            .join("; ")}`,
        );
      }
    },
    [store, bumpProgress, refreshPendingPrompt],
  );

  // Hydrate class list / settings synchronously, then progress from IndexedDB.
  // ?phase4a=<scenario> enters ephemeral visual review (does not touch durable saves).
  useEffect(() => {
    mountedRef.current = true;
    store.loadFromLocalStorage();
    const loaded = store.getSettings();
    setSettings(loaded);
    settingsRef.current = loaded;
    setClassListTick((n) => n + 1);
    setMultiTabWarning(store.multiTabWarning);

    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const scenario = parsePhase4AScenario(params?.get("phase4a"));
    if (scenario && !visualReviewAppliedRef.current) {
      visualReviewAppliedRef.current = true;
      const progress = buildPhase4AProgress(scenario, "default");
      store.enterEphemeralMode({
        seedProgress: new Map([["default", progress]]),
      });
      const overlay = buildPhase4ASession(scenario, "default");
      setSession(overlay.session);
      sessionRef.current = overlay.session;
      if (overlay.forceLoud) {
        persistSettings({ feedbackMode: "shy" });
      }
      setPhase4A(scenario);
      setHydrationStatus("ephemeral");
      setMultiTabWarning(null);
      setClassListTick((n) => n + 1);
      bumpProgress();
      // No banner here: the dev badge identifies the fixture, and a banner
      // would block HUD auto-hide during visual review.
      return () => {
        mountedRef.current = false;
      };
    }

    void runHydration();
    return () => {
      mountedRef.current = false;
    };
  }, [store, runHydration, bumpProgress, persistSettings]);

  useEffect(() => {
    setPersistStatus(store.getPersistStatus());
    return store.onPersistStatus(setPersistStatus);
  }, [store]);

  useEffect(() => () => clearBannerTimer(), [clearBannerTimer]);

  useEffect(() => {
    const engine = engineRef.current;
    const unsub = engine.subscribe((sample) => {
      latestSampleRef.current = sample;
      setLevel(sample.smoothed);
    });
    return () => {
      // Best-effort save on unmount / refresh.
      void saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
      void commitHabitat(sessionRef.current);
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
    if (
      session.phase === "idle" ||
      session.phase === "ended" ||
      session.phase === "completed"
    ) {
      wireEngine();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.useSimulatedInput, settingsTick, wireEngine]);

  useEffect(() => {
    const onFs = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (!document.fullscreenElement) {
        setCssImmersive(false);
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Keep shell height aligned with the visual viewport (iOS URL bar) without
  // restarting the mic or clearing class progress — ResizeObserver on the
  // meadow frame separately refreshes draw density only.
  useEffect(() => {
    const shell = shellRef.current;
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!shell) return;

    const syncShellMetrics = () => {
      const height =
        vv && vv.height > 0 ? Math.round(vv.height) : window.innerHeight;
      shell.style.setProperty("--sc-shell-height", `${height}px`);
    };

    syncShellMetrics();
    window.addEventListener("resize", syncShellMetrics);
    window.addEventListener("orientationchange", syncShellMetrics);
    vv?.addEventListener("resize", syncShellMetrics);
    vv?.addEventListener("scroll", syncShellMetrics);
    return () => {
      window.removeEventListener("resize", syncShellMetrics);
      window.removeEventListener("orientationchange", syncShellMetrics);
      vv?.removeEventListener("resize", syncShellMetrics);
      vv?.removeEventListener("scroll", syncShellMetrics);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        void saveIncompleteEgg(sessionRef.current, {
          force: true,
          quiet: true,
        });
        void commitHabitat(sessionRef.current);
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

      // Keep in sync with meadowInstances — a lower cap rotates oldest
      // creatures out and they appear to flee even when the room is calm.
      const density = phase4A ? densityCount(phase4A) : null;
      const visibleCap = density ?? MEADOW_MAX_VISIBLE;
      const result = tickGameplay({
        session: current,
        settings: settingsRef.current,
        smoothed: freshness.valid
          ? (latestSampleRef.current?.smoothed ?? 0)
          : 0,
        nowMonoMs,
        runtime: runtimeRef.current,
        roster: listCreatures("forest"),
        audioValid: freshness.valid,
        documentHidden: document.visibilityState === "hidden",
        maxVisible: visibleCap,
        motionByCreatureId,
        classKnownIds: store.knownCreatureIds(activeClass.id),
        hatchedCreatureIds: store.hatchedCreatureIds(activeClass.id),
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
            // Keep everything needed to retry until the awaited commit succeeds.
            pendingHatchCommitRef.current = commit;
            void commitHatch(commit);
          }
          clearRevealTimer();
          const revealMs = settingsRef.current.reducedMotion ? 500 : 3000;
          revealTimerRef.current = window.setTimeout(() => {
            setSession((prev) => {
              if (!prev.egg || prev.egg.revealState !== "revealing")
                return prev;
              return {
                ...prev,
                egg: { ...prev.egg, revealState: "awaiting" },
              };
            });
          }, revealMs);
        }
        if (event.type === "discovered") {
          const seenBefore = store
            .knownCreatureIds(activeClass.id)
            .includes(event.creatureId);
          showSpawnCue(event.creatureId, seenBefore);
          void store
            .recordDiscovery(activeClass.id, {
              creatureId: event.creatureId,
              discoveredAt: new Date().toISOString(),
              source: "discovery",
              sessionSeed: result.session.seed,
            })
            .then((res) => {
              if (res.ok) {
                bumpProgress();
              } else {
                setBanner(
                  `Discovery could not be saved: ${res.error ?? "storage error"}`,
                );
              }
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
        if (due && !backingOff && (forceSave || !autosaveInFlightRef.current)) {
          autosaveInFlightRef.current = true;
          void saveIncompleteEgg(result.session, { quiet: true }).finally(
            () => {
              autosaveInFlightRef.current = false;
            },
          );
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
        void commitHabitat(result.session);
      }

      if (result.session !== current) {
        sessionRef.current = result.session;
        setSession(result.session);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [
    motionByCreatureId,
    phase4A,
    store,
    activeClass.id,
    clearRevealTimer,
    saveIncompleteEgg,
    commitHabitat,
    commitHatch,
    bumpProgress,
    showSpawnCue,
  ]);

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
    const rarity = rarityForCreature(id);
    return {
      name: def?.name ?? id,
      spriteUrl: sprite.url,
      placeholder: sprite.placeholder,
      rarity,
      rarityLabel: RARITY_LABEL[rarity],
    };
  }, [session.egg?.rewardCreatureId]);

  // Soft cap on drawn meadow actors; density fixtures (?phase4a=dN) raise it.
  // Phone / tablet letterbox frames use a lower draw cap so the meadow stays readable.
  const frameDrawTarget = useMemo(() => {
    const density = phase4A ? densityCount(phase4A) : null;
    if (density != null) return density;
    return Math.min(MEADOW_MAX_VISIBLE, frameVisibleCap);
  }, [phase4A, frameVisibleCap]);

  const maxVisible = useMemo(() => {
    const density = phase4A ? densityCount(phase4A) : null;
    if (density != null) return density;
    return Math.min(frameDrawTarget, perfVisibleCap);
  }, [phase4A, frameDrawTarget, perfVisibleCap]);

  const handleMeadowFps = useCallback(
    (fps: number) => {
      if (phase4A && densityCount(phase4A) != null) return;
      setPerfVisibleCap((current) =>
        nextAdaptiveDrawCap({
          current,
          target: frameDrawTarget,
          fps,
        }),
      );
    },
    [phase4A, frameDrawTarget],
  );

  // Observe the scene frame (not the whole shell) so portrait letterboxing
  // feeds density without resetting session / mic / progress.
  useEffect(() => {
    const node = viewportRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;

    const apply = (width: number, height: number) => {
      setFrameVisibleCap(meadowMaxVisibleForFrame(width, height, MEADOW_MAX_VISIBLE));
    };

    apply(node.clientWidth, node.clientHeight);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      apply(width, height);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  // Session creatures only — quiet discovery / hatch spawns.
  // Hatch residents stay in Habitat/codex; they do not auto-appear on Start
  // (that would break "animals come out when the room is quiet").
  // Settings preview can temporarily show the full roster.
  const meadowInstances = useMemo(() => {
    if (meadowPreview) {
      return MEADOW_CREATURE_IDS.map((creatureId) => ({
        creatureId,
        instanceId: `preview_${creatureId}`,
      }));
    }
    const sceneLive =
      session.phase === "running" ||
      session.phase === "paused" ||
      session.phase === "requesting" ||
      session.phase === "completed";
    if (!sceneLive) return [];
    return session.creatures.map((instance) => ({
      creatureId: instance.creatureId,
      instanceId: instance.instanceId,
    }));
  }, [meadowPreview, session.creatures, session.phase]);

  // Habitat growth badge — meadow canvas owns scenery props.
  const sceneHabitat = useMemo(() => {
    const habitat = store.getHabitat(activeClass.id, "forest");
    return {
      fullyGrown: habitatFullyGrown(
        habitat.unlockedDecorIds,
        FOREST_DECOR_ORDER,
      ),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, activeClass.id, classListTick, progressTick]);

  const loudNow =
    session.phase === "running" && session.runningSubstate === "loud";

  async function handleStart(opts?: { continuePending?: boolean }) {
    if (hydrationBlocked) {
      setBanner("Progress is still loading — try again in a moment.");
      return;
    }
    if (calibrating || calibrationRef.current) {
      setBanner("Finish or cancel microphone calibration before starting.");
      return;
    }

    setMeadowPreview(false);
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
    const mode = continuing && pending ? pending.mode : preferredMode;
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
        hatchedCreatureIds: store.hatchedCreatureIds(activeClass.id),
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
      const saved = await saveIncompleteEgg(started, {
        force: true,
        quiet: true,
      });
      if (epoch !== startEpochRef.current) return;
      if (!saved.ok) {
        setBanner(saved.error ?? "Could not save egg progress.");
      }
    }

    try {
      wireEngine();
      if (
        epoch !== startEpochRef.current ||
        sessionRef.current.phase !== "requesting"
      ) {
        return;
      }
      await engineRef.current.start();
      if (
        epoch !== startEpochRef.current ||
        sessionRef.current.phase !== "requesting"
      ) {
        return;
      }
      const granted = reduceSession(sessionRef.current, {
        type: "MIC_GRANTED",
      });
      setSession(granted);
      sessionRef.current = granted;
      setWelcomeIntroDone(true);
      setBanner(null);
    } catch (err) {
      if (epoch !== startEpochRef.current) return;
      const message =
        err instanceof Error ? err.message : "Microphone could not be started.";
      // Keep pending egg — do not clear on permission failure.
      const keepSave = saveIncompleteEgg(sessionRef.current, {
        force: true,
        quiet: true,
      });
      const denied = reduceSession(sessionRef.current, {
        type: "MIC_DENIED",
        message,
      });
      setSession(denied);
      sessionRef.current = denied;
      await keepSave;
      const pendingAfter = store.getPendingEgg(activeClass.id);
      if (pendingAfter) setPendingPrompt(pendingAfter);
      setBanner(`${message} Unfinished egg progress was kept.`);
      stopAudioResources();
    }
  }

  async function handleEnd() {
    stopAudioResources();
    const ended = reduceSession(sessionRef.current, { type: "END" });
    sessionRef.current = ended;
    setSession(ended);
    const habitatWrite = commitHabitat(ended);
    const hasEgg = Boolean(
      ended.egg && !ended.egg.completed && ended.egg.present,
    );
    const eggWrite = hasEgg ? saveIncompleteEgg(ended, { force: true }) : null;
    await habitatWrite;
    if (eggWrite) {
      const saved = await eggWrite;
      if (saved.ok && !saved.skipped) {
        setBanner("Unfinished egg saved — Continue hatching when ready.");
      }
    }
  }

  async function handleReset() {
    stopAudioResources();
    const current = sessionRef.current;
    // Reset never deletes permanent progress or habitat; save the incomplete
    // egg first (writes are issued synchronously, then awaited below).
    const habitatWrite = commitHabitat(current);
    const hasEgg = Boolean(
      current.egg && !current.egg.completed && current.egg.present,
    );
    const eggWrite = hasEgg
      ? saveIncompleteEgg(current, { force: true })
      : null;
    if (!hasEgg) setBanner(null);
    runtimeRef.current = createGameplayRuntime();
    const reset = reduceSession(current, { type: "RESET" });
    setSession(reset);
    sessionRef.current = reset;
    setLevel(0);
    await habitatWrite;
    if (eggWrite) {
      const saved = await eggWrite;
      if (saved.ok && !saved.skipped) {
        setBanner("Session reset. Unfinished egg was saved.");
      }
    }
    const pending = store.getPendingEgg(activeClass.id);
    if (pending && !discardedEggIdsRef.current.has(pending.egg.eggId)) {
      setPendingPrompt(pending);
    }
  }

  function handlePause() {
    const paused = reduceSession(sessionRef.current, { type: "PAUSE" });
    if (paused === sessionRef.current) return;
    sessionRef.current = paused;
    setSession(paused);
    void saveIncompleteEgg(paused, { force: true, quiet: true });
    void commitHabitat(paused);
    // Re-anchor clock — never backfill pause / sleep time on Resume.
    reanchorRuntime();
  }

  function handleResume() {
    reanchorRuntime();
    setSession((prev) => reduceSession(prev, { type: "RESUME" }));
  }

  function handleDismissReveal() {
    const next = reduceSession(sessionRef.current, {
      type: "DISMISS_EGG_REVEAL",
    });
    sessionRef.current = next;
    setSession(next);
    if (next.mode === "hatch" && next.phase === "completed") {
      // Hatch Finish: release the mic and timers right away.
      void commitHabitat(next);
      stopAudioResources();
    }
  }

  async function retryHatchCommit() {
    const commit = pendingHatchCommitRef.current;
    if (!commit) {
      setHatchRetry(false);
      return;
    }
    await commitHatch(commit, { retry: true });
  }

  /** Generic retry for the "Save failed" chip. */
  async function retryPersist() {
    if (persistRetrying) return;
    setPersistRetrying(true);
    try {
      if (pendingHatchCommitRef.current) {
        await retryHatchCommit();
        return;
      }
      const current = sessionRef.current;
      await commitHabitat(current);
      const eggWrite = await saveIncompleteEgg(current, {
        force: true,
        quiet: true,
      });
      // Flush whatever else is dirty in memory for the active class.
      const flushed = await store.persistProgressAsync(
        store.getActiveClassId(),
      );
      if (eggWrite.ok && flushed.ok) {
        setBanner(null);
      } else {
        setBanner(
          `Could not save progress: ${
            flushed.error ?? eggWrite.error ?? "storage error"
          }`,
        );
      }
      bumpProgress();
    } finally {
      setPersistRetrying(false);
    }
  }

  function requestDiscardPending() {
    setConfirmDiscard(true);
  }

  async function confirmDiscardPending() {
    const classId = activeClass.id;
    const target = pendingPrompt ?? store.getPendingEgg(classId);
    const eggId = target?.egg.eggId;
    setConfirmDiscard(false);
    if (!eggId) {
      pendingSaveRef.current = null;
      setPendingPrompt(null);
      return;
    }

    const result = await store.discardPendingEgg(classId, eggId);
    bumpProgress();
    if (result.ok && result.cleared) {
      discardedEggIdsRef.current.add(eggId);
      if (sessionRef.current.egg?.eggId === eggId) {
        const cleared = reduceSession(sessionRef.current, {
          type: "ABANDON_EGG",
        });
        sessionRef.current = cleared;
        setSession(cleared);
      }
      pendingSaveRef.current = null;
      setPendingPrompt(null);
      flashBanner("Saved egg discarded.");
      return;
    }

    if (result.ok) {
      // Nothing matched the saved egg any more — resync with the store.
      refreshPendingPrompt();
      flashBanner("No matching saved egg was found to discard.");
      return;
    }

    // Persist failed: the egg is NOT discarded. Restore the in-memory copy so
    // Continue hatching still works, and keep the prompt visible.
    if (target) {
      await store.savePendingEgg({
        classId,
        sceneId: target.sceneId,
        sessionSeed: target.sessionSeed,
        mode: target.mode,
        egg: target.egg,
      });
      setPendingPrompt(target);
      bumpProgress();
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
    bumpProgress();
    refreshPendingPrompt();
  }

  async function handleCreateClass(
    name: string,
  ): Promise<{ ok: boolean; error?: string }> {
    if (hydrationBlocked) {
      return {
        ok: false,
        error: "Progress is still loading — try again shortly.",
      };
    }
    const created = await store.createClass(name);
    // The class may exist locally even if progress persist failed.
    setClassListTick((n) => n + 1);
    if ("error" in created) {
      return { ok: false, error: created.error };
    }
    return { ok: true };
  }

  function handleRenameClass(
    id: string,
    name: string,
  ): { ok: boolean; error?: string } {
    if (hydrationBlocked) {
      return {
        ok: false,
        error: "Progress is still loading — try again shortly.",
      };
    }
    const result = store.renameClass(id, name);
    if (result.ok) setClassListTick((n) => n + 1);
    return result;
  }

  function handleSwitchClass(id: string): { ok: boolean; error?: string } {
    if (hydrationBlocked) {
      return {
        ok: false,
        error: "Progress is still loading — try again shortly.",
      };
    }
    if (sessionActive) {
      return {
        ok: false,
        error: "End the current session before switching classes.",
      };
    }
    if (id === store.getActiveClassId()) return { ok: true };
    // Persist anything still pending for the class we are leaving.
    // (Writes are issued synchronously against the old class id, then settle.)
    void saveIncompleteEgg(sessionRef.current, { force: true, quiet: true });
    void commitHabitat(sessionRef.current);
    const switched = store.setActiveClass(id);
    if (!switched.ok) {
      return { ok: false, error: switched.error ?? "Class not found." };
    }
    afterActiveClassChanged();
    return { ok: true };
  }

  async function handleDeleteClass(
    id: string,
  ): Promise<{ ok: boolean; error?: string }> {
    if (hydrationBlocked) {
      return {
        ok: false,
        error: "Progress is still loading — try again shortly.",
      };
    }
    const isActive = id === store.getActiveClassId();
    if (isActive && sessionActive) {
      return {
        ok: false,
        error: "End the current session before deleting the active class.",
      };
    }
    const result = await store.deleteClass(id);
    // deleteClass may remove the class locally before a storage step fails.
    const removed = !store.listClasses().some((c) => c.id === id);
    if (removed) {
      if (pendingHatchCommitRef.current?.classId === id) {
        pendingHatchCommitRef.current = null;
        setHatchRetry(false);
      }
      if (isActive) {
        afterActiveClassChanged();
      } else {
        setClassListTick((n) => n + 1);
        bumpProgress();
      }
    }
    if (!result.ok) {
      return {
        ok: false,
        error: result.error ?? "This class cannot be deleted.",
      };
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
      setCalibrationMessage(
        "Switch off simulated volume to calibrate the microphone.",
      );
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

  const immersive = fullscreen || cssImmersive;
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
  // Block Start / Continue / class CRUD until progress hydration settles.
  const hydrationBlocked =
    hydrationStatus === "pending" ||
    hydrationStatus === "loading" ||
    hydrationStatus === "error";
  const showPersistRetry =
    persistStatus === "error" &&
    (hatchRetry ||
      Boolean(pendingHatchCommitRef.current) ||
      Boolean(store.lastProgressError));
  const showReveal =
    session.egg?.completed &&
    (session.egg.revealState === "revealing" ||
      session.egg.revealState === "awaiting");
  const canShowDeferred =
    session.egg?.completed && session.egg.revealState === "deferred";
  const showWelcomeStart =
    !welcomeIntroDone &&
    (session.phase === "idle" || session.phase === "error") &&
    !phase4A &&
    panel === null &&
    !pendingPrompt &&
    !confirmDiscard &&
    hydrationStatus !== "error" &&
    !showReveal;

  function requestSessionStart() {
    if (hydrationBlocked) {
      setBanner("Progress is still loading — try again in a moment.");
      return;
    }
    if (calibrating) {
      setBanner(
        "Finish or cancel microphone calibration before starting.",
      );
      return;
    }
    if (pendingPrompt) {
      void handleStart({ continuePending: true });
      return;
    }
    void handleStart();
  }

  // Auto-hide: only while quietly running with nothing that needs attention.
  const idleHideEligible =
    session.phase === "running" &&
    panel === null &&
    !banner &&
    !pendingPrompt &&
    !hatchRetry &&
    hydrationStatus !== "error" &&
    !showReveal;
  const idleHidden = chromeIdleHidden && idleHideEligible;

  useEffect(() => {
    if (!idleHideEligible) {
      setChromeIdleHidden(false);
      return;
    }
    let timer: number | null = null;
    const arm = () => {
      if (timer != null) window.clearTimeout(timer);
      timer = window.setTimeout(
        () => setChromeIdleHidden(true),
        CHROME_IDLE_HIDE_MS,
      );
    };
    const onActivity = () => {
      setChromeIdleHidden(false);
      arm();
    };
    arm();
    window.addEventListener("pointermove", onActivity, { passive: true });
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    return () => {
      if (timer != null) window.clearTimeout(timer);
      window.removeEventListener("pointermove", onActivity);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
    };
  }, [idleHideEligible]);

  const showPersistChip =
    hydrationStatus === "pending" ||
    hydrationStatus === "loading" ||
    hydrationStatus === "error" ||
    hydrationStatus === "ephemeral" ||
    persistStatus === "error";
  const forestRosterSize = listCreatures("forest").length;
  const discoveryLabel =
    session.mode === "hatch"
      ? `Egg ${session.egg?.stagePercent ?? 0}%`
      : `${session.discoveredIds.length}/${forestRosterSize} · ${
          session.discoveryCount ?? session.discoveredIds.length
        } finds${
          session.egg?.present ? ` · egg ${session.egg.stagePercent}%` : ""
        }`;

  // Panel data is derived only while the panel is open.
  const codexData = (() => {
    if (panel !== "codex") return null;
    const roster = listCreatures("forest");
    const entries = buildCodexEntries(
      store.getProgress(activeClass.id),
      roster,
    ).map((entry) => {
      const { visual, sprite } = creatureSprite(entry.creatureId);
      return {
        ...entry,
        spriteUrl: sprite.url,
        silhouetteUrl: visual.silhouetteUrl,
        placeholder: sprite.placeholder,
      };
    });
    const stats = codexCollectionStats(entries);
    return {
      entries,
      discoveredCount: stats.discoveredCount,
      totalCount: stats.totalCount,
      sightingCount: stats.sightingCount,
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
      rarityLabel: RARITY_LABEL[rarityForCreature(r.creatureId)],
    }));
    const fullyGrown = habitatFullyGrown(
      habitat.unlockedDecorIds,
      FOREST_DECOR_ORDER,
    );
    return { habitat, decor, residents, fullyGrown };
  })();

  return (
    <section
      ref={shellRef}
      data-testid="classroom-shell"
      className={`${styles.shell} ${cssImmersive ? styles.shellFullscreen : ""}`}
      aria-label="Shy Critters classroom"
    >
      {phase4A ? (
        <div
          className={styles.devReviewBadge}
          role="status"
          title={phase4ALabel(phase4A)}
        >
          DEV Phase 4A · {phase4A} · not saved
        </div>
      ) : null}

      {multiTabWarning ? (
        <div className={styles.banner} role="status">
          {multiTabWarning}
        </div>
      ) : null}

      {spawnCue ? (
        <div
          className={`${styles.spawnCue} ${
            spawnCue.rarity === "legendary"
              ? styles.spawnCue_legendary
              : spawnCue.rarity === "rare"
                ? styles.spawnCue_rare
                : spawnCue.rarity === "uncommon"
                  ? styles.spawnCue_uncommon
                  : styles.spawnCue_common
          } ${settings.reducedMotion ? styles.spawnCueStill : ""}`}
          role="status"
        >
          <span className={styles.spawnCueKicker}>
            {spawnCue.rarity === "legendary"
              ? "Legendary visitor"
              : spawnCue.rarity === "rare"
                ? "Rare visitor"
                : spawnCue.repeat
                  ? "Returned"
                  : "A visitor"}
          </span>
          <strong>{spawnCue.name}</strong>
        </div>
      ) : null}

      <div
        ref={viewportRef}
        className={styles.viewport}
        data-testid="meadow-viewport"
        aria-label="Whispering meadow scene"
      >
        <MeadowScene
          instances={meadowInstances}
          feedbackMode={settings.feedbackMode}
          loud={loudNow}
          reducedMotion={settings.reducedMotion}
          maxVisible={maxVisible}
          onFps={handleMeadowFps}
          paused={session.phase === "paused"}
        />
        {viewportEgg?.progress.present ? (
          <div
            className={[
              styles.egg,
              viewportEgg.progress.stagePercent >= 100
                ? styles.eggStage100
                : viewportEgg.progress.stagePercent >= 80
                  ? styles.eggStage80
                  : viewportEgg.progress.stagePercent >= 50
                    ? styles.eggStage50
                    : viewportEgg.progress.stagePercent >= 20
                      ? styles.eggStage20
                      : styles.eggStage0,
              settings.reducedMotion ? styles.eggPaused : "",
              viewportEgg.progress.completed ? styles.eggHatched : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{ left: "50%", top: "68%" }}
            aria-label={`Mysterious egg ${viewportEgg.progress.stagePercent}%`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.eggImg}
              src={viewportEgg.spriteUrl}
              alt=""
              draggable={false}
            />
            <div className={styles.eggProgress} aria-hidden>
              {viewportEgg.progress.stagePercent}%
            </div>
          </div>
        ) : null}
        {sceneHabitat.fullyGrown ? (
          <div className={styles.habitatGrownBadge} role="status">
            All habitat decor unlocked
          </div>
        ) : null}
      </div>

      {/* Only surface persistence when something needs attention — never for "saved". */}
      {showPersistChip ? (
        <div
          className={`${styles.persistChip} ${styles.persistChipImportant} ${
            persistStatus === "error" || hydrationStatus === "error"
              ? styles.persistChipError
              : ""
          }`}
          role="status"
          aria-live="polite"
        >
          <span>
            {hydrationStatus === "pending" || hydrationStatus === "loading"
              ? "Loading progress…"
              : hydrationStatus === "error"
                ? "Progress not loaded"
                : persistStatus === "error"
                  ? "Save failed"
                  : "Not saving (temporary)"}
          </span>
          {hydrationStatus === "ready" && showPersistRetry ? (
            <button
              type="button"
              className={styles.btn}
              disabled={persistRetrying}
              onClick={() => {
                void retryPersist();
              }}
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {showWelcomeStart ? (
        <>
          <div className={styles.welcomeBackdrop} aria-hidden />
          <WelcomeStartCard
            startDisabled={calibrating || hydrationBlocked}
            startLabel={
              hydrationBlocked
                ? "Loading…"
                : session.phase === "error"
                  ? "Try Start again"
                  : "Start"
            }
            simulated={settings.useSimulatedInput}
            hatchMode={preferredMode === "hatch"}
            micError={
              session.phase === "error"
                ? session.errorMessage ??
                  "The microphone could not start. Press Start to try again."
                : null
            }
            reducedMotion={settings.reducedMotion}
            onStart={requestSessionStart}
          />
        </>
      ) : null}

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
          <p className={styles.hint}>{rewardVisual.rarityLabel} hatch</p>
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

      {hydrationStatus === "error" ? (
        <div className={styles.banner} role="alert">
          Saved progress could not be loaded
          {hydrationError ? `: ${hydrationError}` : "."}
          <div className={styles.revealActions}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={() => {
                void runHydration({ fresh: true });
              }}
            >
              Retry
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={() => {
                store.enterEphemeralMode();
                setHydrationStatus(store.getHydrationStatus());
                setHydrationError(null);
                setClassListTick((n) => n + 1);
                bumpProgress();
                refreshPendingPrompt();
                setBanner(
                  "Continuing without saving — progress will not be kept after this tab closes.",
                );
              }}
            >
              Continue without saving
            </button>
          </div>
        </div>
      ) : banner || pendingPrompt || hatchRetry ? (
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
                disabled={calibrating || hydrationBlocked}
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
                onClick={() => {
                  void confirmDiscardPending();
                }}
                disabled={hydrationBlocked}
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

      {/* HUD + meter fade together after idle; persist chip / banners stay visible. */}
      <div
        className={`${styles.chromeLayer} ${idleHidden ? styles.hudHidden : ""}`}
        data-chrome-idle-hidden={idleHidden ? "true" : "false"}
      >
        {meadowPreview ? (
          <div className={styles.previewBadge} role="status">
            Scene preview — open Settings to clear
          </div>
        ) : null}

        <div
          className={styles.meterDock}
          aria-label={`Room volume ${Math.round(level)}. Goal ${settings.thresholds.partner}.`}
        >
          <div
            className={`${styles.meter} ${over ? styles.meterOver : ""}`}
            title={`Stay left of the ${settings.thresholds.partner}% goal line`}
          >
            <div className={styles.meterFill} style={{ width: `${level}%` }} />
            <div
              className={styles.meterGoal}
              style={{ left: `${settings.thresholds.partner}%` }}
            />
          </div>
          <span className={over ? styles.meterLoudLabel : styles.meterCalmLabel}>
            {over ? "Loud" : "Calm"}
          </span>
        </div>

        <ClassroomHud
          phase={session.phase}
          className={activeClass.name}
          quietSeconds={session.effectiveQuietSeconds}
          discoveryLabel={discoveryLabel}
          fullscreen={immersive}
          tooltipsEnabled={!idleHidden}
          panelOpen={panel !== null}
          showSimulator={settings.useSimulatedInput}
          startDisabled={calibrating || hydrationBlocked}
          startDisabledReason={
            hydrationBlocked
              ? "Progress is still loading."
              : calibrating
                ? "Finish or cancel microphone calibration before starting."
                : null
          }
          onStart={requestSessionStart}
          onPause={handlePause}
          onResume={handleResume}
          onEnd={() => {
            void handleEnd();
          }}
          onReset={() => {
            void handleReset();
          }}
          onToggleFullscreen={() => {
            void toggleFullscreen();
          }}
          onOpenSettings={() => setPanel("settings")}
          onOpenClass={() => setPanel("class")}
          onOpenCodex={() => setPanel("codex")}
          onOpenHabitat={() => {
            // Flush in-session quiet time so the panel shows current progress.
            if (sessionActive) void commitHabitat(sessionRef.current);
            setPanel("habitat");
          }}
          onOpenHelp={() => setPanel("help")}
          onOpenSimulator={() => setPanel("simulator")}
        />
      </div>

      <FloatingPanel
        title="Help"
        open={panel === "help"}
        onClose={() => setPanel(null)}
      >
        <div className={styles.helpBody}>
          <p>
            <strong>Start</strong> opens the microphone and begins a quiet-time
            session. Everyday classes use <strong>Discovery</strong> (critters
            appear as the room stays calm). Switch to <strong>Hatch</strong>{" "}
            (one egg, one goal) under Settings → More options when you want that
            mode.
          </p>
          <p>
            <strong>Settings</strong> shows a volume bar with a goal line, lets
            you choose what happens when it gets loud, pick Discovery or Hatch,
            and has <strong>Show all critters</strong> to preview a full scene.
            Nothing permanent is lost when critters hide — they return when it is
            quiet.
          </p>
          <p>
            <strong>Reset</strong> clears the current session only. Hatched
            residents, discoveries and habitat growth are permanent and are
            kept.
          </p>
          <p>
            <strong>Fullscreen</strong> expands the classroom view. While a
            session is running, all ordinary controls fade after a few seconds of
            no mouse, touch, or keyboard activity — move or press a key to bring
            them back. Pause, open panels, hatch prompts, and save/mic errors keep
            the controls visible.
          </p>
          <p>Sound effects default is in Settings.</p>
          <p className={styles.helpMore}>
            Need the longer version? Open the{" "}
            <Link href="/help/">full Help page</Link> for Start, Settings,
            Discovery vs Hatch, and progress tips.
          </p>
        </div>
      </FloatingPanel>

      <FloatingPanel
        title="Settings"
        open={panel === "settings"}
        onClose={() => setPanel(null)}
      >
        <SettingsPanel
          settings={settings}
          level={level}
          sessionRunning={sessionActive}
          meadowPreview={meadowPreview}
          sessionMode={sessionActive ? session.mode : preferredMode}
          modeChangeEnabled={!sessionActive && !pendingPrompt}
          onSessionModeChange={(mode) => {
            if (pendingPrompt) {
              setBanner(
                "Continue or discard the unfinished egg before switching modes.",
              );
              return;
            }
            if (sessionActive) {
              setBanner("End or Reset the current session before switching modes.");
              return;
            }
            setPreferredMode(mode);
          }}
          onChange={(patch) => {
            persistSettings(patch);
            if (typeof patch.defaultSfxMuted === "boolean") {
              setSession((prev) =>
                reduceSession(prev, {
                  type: "SET_SFX_MUTED",
                  sfxMuted: patch.defaultSfxMuted!,
                }),
              );
            }
          }}
          onClearCalibration={() => persistSettings({ calibration: null })}
          calibrating={calibrating}
          calibrationMessage={calibrationMessage}
          onStartCalibration={() => {
            void runCalibration();
          }}
          onCancelCalibration={cancelCalibration}
          onToggleMeadowPreview={() => setMeadowPreview((on) => !on)}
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
          hydrationBlocked={hydrationBlocked}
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
            sightingCount={codexData.sightingCount}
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
            fullyGrown={habitatData.fullyGrown}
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
