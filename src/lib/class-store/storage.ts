import {
  DEFAULT_CLASS_ID,
  DEFAULT_CLASS_NAME,
  SUGGESTED_CLASS_LIMIT,
  type ClassProfile,
  type ClassProgress,
  type PendingEggSave,
  type AppSettings,
  DEFAULT_SETTINGS,
} from "@/lib/types";
import type { EggProgress, SessionMode } from "@/lib/types/session";
import type { DiscoveredCreature } from "@/lib/types/creatures";
import {
  applyCompleteHatch,
  applyDiscoverySighting,
  applyHabitatGrowth,
  buildPendingEggSave,
  bumpRevision,
  classKnownCreatureIds,
  getHabitat,
  migrateClassProgress,
  syncResidentsFromHatches,
  type CompleteHatchResult,
} from "./progress";
import { STORAGE_KEYS } from "./storage-keys";
import {
  idbDeleteProgress,
  idbGetProgressResult,
  idbPutProgress,
  migrateProgressFromLocalStorage,
  type MigrationReport,
} from "./idb-progress";

export { STORAGE_KEYS };

export type PersistStatus = "idle" | "saving" | "saved" | "error";
export type HydrationStatus =
  | "pending"
  | "loading"
  | "ready"
  | "error"
  | "ephemeral";

export interface ClassStoreSnapshot {
  classes: ClassProfile[];
  activeClassId: string;
  settings: AppSettings;
}

export function createDefaultClass(): ClassProfile {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_CLASS_ID,
    name: DEFAULT_CLASS_NAME,
    createdAt: now,
    updatedAt: now,
  };
}

export function emptyProgress(classId: string): ClassProgress {
  return migrateClassProgress(classId, null);
}

/**
 * In-memory class + progress store.
 * Settings / class list → localStorage.
 * Progress → IndexedDB with awaited, serialized writes (revision-protected).
 * Tests may inject sync Storage via setStorageForTests.
 */
export class ClassStore {
  private classes: ClassProfile[] = [createDefaultClass()];
  private activeClassId = DEFAULT_CLASS_ID;
  private settings: AppSettings = { ...DEFAULT_SETTINGS };
  private progress = new Map<string, ClassProgress>([
    [DEFAULT_CLASS_ID, emptyProgress(DEFAULT_CLASS_ID)],
  ]);
  private storage: Storage | null =
    typeof localStorage !== "undefined" ? localStorage : null;
  private syncProgressOnly = false;

  private hydrationStatus: HydrationStatus = "pending";
  private hydrationError: string | null = null;
  private migrationReport: MigrationReport | null = null;
  private deletedClassIds = new Set<string>();
  private writeChains = new Map<string, Promise<unknown>>();
  private persistStatus: PersistStatus = "idle";
  private persistListeners = new Set<(s: PersistStatus) => void>();
  /**
   * Ephemeral-only progress map. When set, get/setProgress use this and never
   * touch IndexedDB / durable localStorage progress keys.
   */
  private ephemeralProgress: Map<string, ClassProgress> | null = null;

  lastProgressError: string | null = null;
  /** Set when another tab appears to be active (best-effort). */
  multiTabWarning: string | null = null;

  setStorageForTests(storage: Storage | null): void {
    this.storage = storage;
    this.syncProgressOnly = true;
    this.hydrationStatus = "ready";
  }

  getHydrationStatus(): HydrationStatus {
    return this.hydrationStatus;
  }

  getHydrationError(): string | null {
    return this.hydrationError;
  }

  getMigrationReport(): MigrationReport | null {
    return this.migrationReport;
  }

  getPersistStatus(): PersistStatus {
    return this.persistStatus;
  }

  onPersistStatus(listener: (s: PersistStatus) => void): () => void {
    this.persistListeners.add(listener);
    return () => this.persistListeners.delete(listener);
  }

  private setPersistStatus(status: PersistStatus): void {
    this.persistStatus = status;
    for (const listener of this.persistListeners) listener(status);
  }

  isReadyForMutations(): boolean {
    return (
      this.hydrationStatus === "ready" || this.hydrationStatus === "ephemeral"
    );
  }

  loadFromLocalStorage(): void {
    if (!this.storage) return;
    try {
      const rawClasses = this.storage.getItem(STORAGE_KEYS.classes);
      if (rawClasses) {
        this.classes = JSON.parse(rawClasses) as ClassProfile[];
      }
      const active = this.storage.getItem(STORAGE_KEYS.activeClassId);
      if (active) this.activeClassId = active;
      const rawSettings = this.storage.getItem(STORAGE_KEYS.settings);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings) as Partial<AppSettings> & {
          defaultMuted?: boolean;
        };
        const { defaultMuted, ...rest } = parsed;
        this.settings = {
          ...DEFAULT_SETTINGS,
          ...rest,
          defaultSfxMuted:
            rest.defaultSfxMuted ??
            (typeof defaultMuted === "boolean"
              ? defaultMuted
              : DEFAULT_SETTINGS.defaultSfxMuted),
        };
      }
      for (const profile of this.classes) {
        const raw = this.storage.getItem(
          STORAGE_KEYS.progressPrefix + profile.id,
        );
        if (raw) {
          try {
            this.progress.set(
              profile.id,
              migrateClassProgress(profile.id, JSON.parse(raw)),
            );
          } catch {
            if (!this.progress.has(profile.id)) {
              this.progress.set(profile.id, emptyProgress(profile.id));
            }
          }
        } else if (!this.progress.has(profile.id)) {
          this.progress.set(profile.id, emptyProgress(profile.id));
        }
      }
      this.detectMultiTab();
    } catch {
      // Corrupt storage — keep defaults.
    }
  }

  private detectMultiTab(): void {
    if (!this.storage || typeof window === "undefined") return;
    try {
      const key = "shycritters.tabHeartbeat.v1";
      const now = Date.now();
      const raw = this.storage.getItem(key);
      if (raw) {
        const prev = JSON.parse(raw) as { t: number; id: string };
        if (now - prev.t < 15_000 && prev.id !== this.tabId) {
          this.multiTabWarning =
            "Another Shy Critters tab may be open — progress can conflict.";
        }
      }
      this.storage.setItem(
        key,
        JSON.stringify({ t: now, id: this.tabId }),
      );
    } catch {
      /* ignore */
    }
  }

  private tabId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `tab_${Date.now().toString(36)}`;

  async hydrateProgress(): Promise<{
    status: HydrationStatus;
    error?: string;
    migration?: MigrationReport;
  }> {
    if (this.syncProgressOnly) {
      this.hydrationStatus = "ready";
      return { status: "ready" };
    }
    if (this.hydrationStatus === "ready") {
      return { status: "ready", migration: this.migrationReport ?? undefined };
    }

    this.hydrationStatus = "loading";
    this.hydrationError = null;
    const ids = this.classes.map((c) => c.id);

    try {
      const report = await migrateProgressFromLocalStorage(ids);
      this.migrationReport = report;

      for (const classId of ids) {
        const result = await idbGetProgressResult(classId);
        if (!result.ok) {
          throw new Error(result.error);
        }
        if (result.found) {
          this.progress.set(
            classId,
            syncResidentsFromHatches(result.progress),
          );
        } else if (!this.progress.has(classId)) {
          this.progress.set(classId, emptyProgress(classId));
        }
      }

      if (report.failed.length > 0) {
        // Keep original LS; surface a clear migration error while remaining
        // ready when IndexedDB progress could still be loaded.
        this.hydrationError = `Migration failed (original local data kept): ${report.failed
          .map((f) => `${f.classId}: ${f.error}`)
          .join("; ")}`;
      }

      this.hydrationStatus = "ready";
      return {
        status: "ready",
        migration: report,
        error: this.hydrationError ?? undefined,
      };
    } catch (err) {
      const error = err instanceof Error ? err.message : "hydrate failed";
      this.hydrationError = error;
      this.hydrationStatus = "error";
      return { status: "error", error };
    }
  }

  /**
   * Enter temporary non-durable mode (hydrate failure or Phase 4A visual review).
   * Uses an isolated in-memory progress map — never writes IndexedDB and never
   * reports permanent Saved for progress mutations.
   */
  enterEphemeralMode(options?: {
    /** Replace working progress (defaults to empty per known class). */
    seedProgress?: Map<string, ClassProgress> | "empty" | "clone";
  }): void {
    const mode = options?.seedProgress ?? "empty";
    const next = new Map<string, ClassProgress>();
    if (mode === "clone") {
      for (const profile of this.classes) {
        next.set(
          profile.id,
          migrateClassProgress(
            profile.id,
            JSON.parse(JSON.stringify(this.getProgress(profile.id))),
          ),
        );
      }
    } else if (mode === "empty") {
      for (const profile of this.classes) {
        next.set(profile.id, emptyProgress(profile.id));
      }
    } else {
      for (const [id, progress] of mode) {
        next.set(id, migrateClassProgress(id, progress));
      }
      for (const profile of this.classes) {
        if (!next.has(profile.id)) {
          next.set(profile.id, emptyProgress(profile.id));
        }
      }
    }
    this.ephemeralProgress = next;
    this.hydrationStatus = "ephemeral";
    this.lastProgressError = null;
    this.setPersistStatus("idle");
  }

  isEphemeral(): boolean {
    return this.hydrationStatus === "ephemeral";
  }

  /** Seed / replace a single class progress while in ephemeral mode only. */
  setEphemeralProgress(classId: string, progress: ClassProgress): void {
    if (!this.ephemeralProgress) {
      this.ephemeralProgress = new Map();
    }
    this.ephemeralProgress.set(
      classId,
      migrateClassProgress(classId, progress),
    );
  }

  persistMeta(): { ok: boolean; error?: string } {
    if (!this.storage) {
      return { ok: false, error: "localStorage unavailable" };
    }
    try {
      this.storage.setItem(STORAGE_KEYS.classes, JSON.stringify(this.classes));
      this.storage.setItem(STORAGE_KEYS.activeClassId, this.activeClassId);
      this.storage.setItem(STORAGE_KEYS.settings, JSON.stringify(this.settings));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "save failed",
      };
    }
  }

  private progressMap(): Map<string, ClassProgress> {
    return this.ephemeralProgress ?? this.progress;
  }

  private setProgress(classId: string, progress: ClassProgress): void {
    this.progressMap().set(classId, bumpRevision(progress));
  }

  private replaceProgress(classId: string, progress: ClassProgress): void {
    // Caller already bumped revision via apply* helpers when needed.
    if (progress.revision == null) {
      this.progressMap().set(classId, bumpRevision(progress));
    } else {
      this.progressMap().set(classId, progress);
    }
  }

  /** Enqueue work on the per-class write chain (persist + delete). */
  private enqueueClassWrite<T>(
    classId: string,
    run: () => Promise<T>,
  ): Promise<T> {
    const prev = this.writeChains.get(classId) ?? Promise.resolve();
    const chained = prev.then(run, run);
    this.writeChains.set(
      classId,
      chained.then(
        () => undefined,
        () => undefined,
      ),
    );
    return chained;
  }

  /**
   * Serialized, awaited progress persist. Never returns ok until the write
   * settles. Skips deleted classes and ephemeral mode. Re-writes if memory
   * revision advanced.
   */
  async persistProgressAsync(
    classId: string,
  ): Promise<{ ok: boolean; error?: string }> {
    if (this.deletedClassIds.has(classId)) {
      return { ok: true };
    }
    if (this.hydrationStatus === "ephemeral" || this.ephemeralProgress) {
      // Memory-only — never claim durable Saved / never touch IDB.
      this.setPersistStatus("idle");
      return { ok: true };
    }

    const run = async (): Promise<{ ok: boolean; error?: string }> => {
      this.setPersistStatus("saving");
      // Loop until the snapshot we wrote matches current revision.
      for (let attempt = 0; attempt < 8; attempt++) {
        if (this.deletedClassIds.has(classId)) {
          this.setPersistStatus("idle");
          return { ok: true };
        }
        const snapshot = this.getProgress(classId);
        const revision = snapshot.revision ?? 0;

        let result: { ok: boolean; error?: string };
        if (this.syncProgressOnly) {
          result = this.persistProgressSync(classId, snapshot);
        } else {
          result = await idbPutProgress(snapshot);
        }

        if (this.deletedClassIds.has(classId)) {
          // Delete won the race after put started — remove resurrected row.
          if (!this.syncProgressOnly) {
            await idbDeleteProgress(classId);
          }
          this.setPersistStatus("idle");
          return { ok: true };
        }

        if (!result.ok) {
          this.lastProgressError = result.error ?? "save failed";
          this.setPersistStatus("error");
          return result;
        }

        const current = this.progressMap().get(classId);
        if ((current?.revision ?? 0) === revision) {
          this.lastProgressError = null;
          this.setPersistStatus("saved");
          return { ok: true };
        }
        // Newer mutation landed — write again.
      }
      this.lastProgressError = "persist churn exceeded";
      this.setPersistStatus("error");
      return { ok: false, error: this.lastProgressError };
    };

    return this.enqueueClassWrite(classId, run);
  }

  private persistProgressSync(
    classId: string,
    progress: ClassProgress,
  ): { ok: boolean; error?: string } {
    if (!this.storage) {
      return { ok: false, error: "localStorage unavailable" };
    }
    try {
      this.storage.setItem(
        STORAGE_KEYS.progressPrefix + classId,
        JSON.stringify(progress),
      );
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "save failed",
      };
    }
  }

  /**
   * @deprecated Prefer persistProgressAsync. Sync path only valid in tests —
   * production callers must await. Ephemeral mode never writes durable storage.
   */
  persistProgress(classId: string): { ok: boolean; error?: string } {
    if (this.hydrationStatus === "ephemeral" || this.ephemeralProgress) {
      return { ok: true };
    }
    if (this.syncProgressOnly) {
      return this.persistProgressSync(classId, this.getProgress(classId));
    }
    // Fire-and-forget is intentionally NOT used — return not-ok to force await.
    return {
      ok: false,
      error: "persistProgressAsync required for durable IndexedDB writes",
    };
  }

  persist(): { ok: boolean; error?: string } {
    return this.persistMeta();
  }

  snapshot(): ClassStoreSnapshot {
    return {
      classes: [...this.classes],
      activeClassId: this.activeClassId,
      settings: { ...this.settings },
    };
  }

  listClasses(): ClassProfile[] {
    return [...this.classes];
  }

  getActiveClassId(): string {
    return this.activeClassId;
  }

  getSettings(): AppSettings {
    return { ...this.settings };
  }

  updateSettings(patch: Partial<AppSettings>): void {
    this.settings = { ...this.settings, ...patch, version: this.settings.version };
    this.persistMeta();
  }

  async createClass(
    name: string,
  ): Promise<ClassProfile | { error: string }> {
    if (!this.isReadyForMutations()) {
      return { error: "Progress is still loading — try again shortly." };
    }
    if (this.classes.length >= SUGGESTED_CLASS_LIMIT) {
      return { error: `Suggested limit is ${SUGGESTED_CLASS_LIMIT} classes` };
    }
    const now = new Date().toISOString();
    const profile: ClassProfile = {
      id: `class_${Date.now().toString(36)}`,
      name: name.trim() || "Untitled Class",
      createdAt: now,
      updatedAt: now,
    };
    const previousClasses = [...this.classes];
    const previousActive = this.activeClassId;
    this.deletedClassIds.delete(profile.id);
    this.classes.push(profile);
    this.progressMap().set(profile.id, emptyProgress(profile.id));
    if (this.ephemeralProgress) {
      // Temporary mode: class list stays in memory only for this tab.
      return profile;
    }
    const meta = this.persistMeta();
    if (!meta.ok) {
      this.classes = previousClasses;
      this.activeClassId = previousActive;
      this.progressMap().delete(profile.id);
      return { error: meta.error ?? "Could not save class list." };
    }
    const progress = await this.persistProgressAsync(profile.id);
    if (!progress.ok) {
      this.classes = previousClasses;
      this.activeClassId = previousActive;
      this.progressMap().delete(profile.id);
      this.persistMeta();
      if (!this.syncProgressOnly) {
        await idbDeleteProgress(profile.id);
      }
      return { error: progress.error ?? "Could not save class progress." };
    }
    return profile;
  }

  renameClass(id: string, name: string): { ok: boolean; error?: string } {
    const profile = this.classes.find((c) => c.id === id);
    if (!profile) return { ok: false, error: "Class not found." };
    const previous = profile.name;
    const previousUpdated = profile.updatedAt;
    profile.name = name.trim() || profile.name;
    profile.updatedAt = new Date().toISOString();
    if (this.ephemeralProgress) {
      return { ok: true };
    }
    const meta = this.persistMeta();
    if (!meta.ok) {
      profile.name = previous;
      profile.updatedAt = previousUpdated;
      return { ok: false, error: meta.error };
    }
    return { ok: true };
  }

  setActiveClass(id: string): { ok: boolean; error?: string } {
    if (!this.isReadyForMutations()) {
      return { ok: false, error: "Progress is still loading." };
    }
    if (!this.classes.some((c) => c.id === id)) {
      return { ok: false, error: "Class not found." };
    }
    const previous = this.activeClassId;
    this.activeClassId = id;
    if (this.ephemeralProgress) {
      this.detectMultiTab();
      return { ok: true };
    }
    const meta = this.persistMeta();
    if (!meta.ok) {
      this.activeClassId = previous;
      return { ok: false, error: meta.error };
    }
    this.detectMultiTab();
    return { ok: true };
  }

  async deleteClass(id: string): Promise<{ ok: boolean; error?: string }> {
    if (id === DEFAULT_CLASS_ID) {
      return { ok: false, error: "Cannot delete the default class." };
    }
    const profile = this.classes.find((c) => c.id === id);
    if (!profile) {
      return { ok: false, error: "Class not found." };
    }
    const previousClasses = [...this.classes];
    const previousActive = this.activeClassId;
    const previousProgress = this.progressMap().get(id);

    // Mark deleted before enqueue so in-flight persists become no-ops / cleanup.
    this.deletedClassIds.add(id);
    this.classes = this.classes.filter((c) => c.id !== id);
    this.progressMap().delete(id);
    if (this.activeClassId === id) {
      this.activeClassId = DEFAULT_CLASS_ID;
    }

    if (this.ephemeralProgress) {
      return { ok: true };
    }

    const meta = this.persistMeta();
    if (!meta.ok) {
      this.deletedClassIds.delete(id);
      this.classes = previousClasses;
      this.activeClassId = previousActive;
      if (previousProgress) this.progressMap().set(id, previousProgress);
      return { ok: false, error: meta.error };
    }

    if (this.storage) {
      try {
        this.storage.removeItem(STORAGE_KEYS.progressPrefix + id);
      } catch {
        /* ignore */
      }
    }

    // Delete runs on the same per-class write queue as persists.
    return this.enqueueClassWrite(id, async () => {
      if (this.syncProgressOnly) {
        if (this.storage) {
          try {
            this.storage.removeItem(STORAGE_KEYS.progressPrefix + id);
          } catch (err) {
            return {
              ok: false as const,
              error: err instanceof Error ? err.message : "delete failed",
            };
          }
        }
        return { ok: true as const };
      }
      const del = await idbDeleteProgress(id);
      if (!del.ok) {
        return {
          ok: false as const,
          error:
            del.error ??
            "Class removed locally but IndexedDB delete failed. Retry delete.",
        };
      }
      return { ok: true as const };
    });
  }

  getProgress(classId: string): ClassProgress {
    const existing = this.progressMap().get(classId);
    if (!existing) return emptyProgress(classId);
    return migrateClassProgress(classId, existing);
  }

  hatchedCreatureIds(classId: string): string[] {
    return this.getProgress(classId).hatches.map((h) => h.creatureId);
  }

  knownCreatureIds(classId: string): string[] {
    return classKnownCreatureIds(this.getProgress(classId));
  }

  getPendingEgg(classId: string): PendingEggSave | null {
    return this.getProgress(classId).pendingEgg;
  }

  getHabitat(classId: string, sceneId: string) {
    return getHabitat(this.getProgress(classId), sceneId);
  }

  async savePendingEgg(input: {
    classId: string;
    sceneId: string;
    sessionSeed: string;
    mode: Extract<SessionMode, "discovery" | "hatch">;
    egg: EggProgress;
  }): Promise<{ ok: boolean; error?: string; pending: PendingEggSave }> {
    const pending = buildPendingEggSave(input);
    const current = this.getProgress(input.classId);
    this.replaceProgress(input.classId, bumpRevision({ ...current, pendingEgg: pending }));
    const result = await this.persistProgressAsync(input.classId);
    return { ...result, pending };
  }

  async clearPendingEgg(
    classId: string,
  ): Promise<{ ok: boolean; error?: string }> {
    const current = this.getProgress(classId);
    this.replaceProgress(
      classId,
      bumpRevision({ ...current, pendingEgg: null }),
    );
    return this.persistProgressAsync(classId);
  }

  async discardPendingEgg(
    classId: string,
    eggId?: string,
  ): Promise<{ ok: boolean; error?: string; cleared: boolean }> {
    const current = this.getProgress(classId);
    if (!current.pendingEgg) {
      return { ok: true, cleared: false };
    }
    if (eggId && current.pendingEgg.egg.eggId !== eggId) {
      return { ok: true, cleared: false };
    }
    this.replaceProgress(
      classId,
      bumpRevision({ ...current, pendingEgg: null }),
    );
    const result = await this.persistProgressAsync(classId);
    return { ...result, cleared: result.ok };
  }

  async recordDiscovery(
    classId: string,
    entry: DiscoveredCreature,
  ): Promise<{ ok: boolean; error?: string }> {
    const current = this.getProgress(classId);
    this.replaceProgress(
      classId,
      bumpRevision({
        ...current,
        discoveries: applyDiscoverySighting(current.discoveries, entry),
      }),
    );
    return this.persistProgressAsync(classId);
  }

  /** Durable hatch commit — always awaits IndexedDB (or test storage). */
  async completeHatch(input: {
    classId: string;
    egg: EggProgress;
    sceneId: string;
    sessionSeed: string;
  }): Promise<CompleteHatchResult & { persistOk?: boolean; persistError?: string }> {
    const current = this.getProgress(input.classId);
    const { progress, result } = applyCompleteHatch(current, input);
    this.replaceProgress(input.classId, progress);
    const persisted = await this.persistProgressAsync(input.classId);
    if (!result.ok) {
      return {
        ...result,
        persistOk: persisted.ok,
        persistError: persisted.ok ? undefined : persisted.error,
      };
    }
    if (!persisted.ok) {
      // Resident is already in memory — UI can show it; Retry re-persists.
      return {
        ...result,
        ok: false,
        error: persisted.error ?? "save failed",
        persistOk: false,
        persistError: persisted.error,
      };
    }
    return { ...result, persistOk: true };
  }

  /** Alias kept for UI retry path. */
  completeHatchAsync = this.completeHatch.bind(this);

  async commitHabitatGrowth(input: {
    classId: string;
    sceneId: string;
    sessionSeed: string;
    effectiveQuietSeconds: number;
    decorOrder: string[];
  }): Promise<{
    ok: boolean;
    error?: string;
    unlockedNow: string[];
    deltaSeconds: number;
  }> {
    const current = this.getProgress(input.classId);
    const grown = applyHabitatGrowth(current, input);
    if (grown.deltaSeconds <= 0 && grown.unlockedNow.length === 0) {
      return { ok: true, unlockedNow: [], deltaSeconds: 0 };
    }
    this.replaceProgress(input.classId, grown.progress);
    const persisted = await this.persistProgressAsync(input.classId);
    return {
      ok: persisted.ok,
      error: persisted.error,
      unlockedNow: grown.unlockedNow,
      deltaSeconds: grown.deltaSeconds,
    };
  }
}

export * from "./progress";
