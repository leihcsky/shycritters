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
  applyHabitatGrowth,
  buildPendingEggSave,
  classKnownCreatureIds,
  getHabitat,
  migrateClassProgress,
  syncResidentsFromHatches,
  type CompleteHatchResult,
} from "./progress";
import { STORAGE_KEYS } from "./storage-keys";
import {
  idbDeleteProgress,
  idbGetProgress,
  idbPutProgress,
  migrateProgressFromLocalStorage,
} from "./idb-progress";

export { STORAGE_KEYS };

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
 * Progress → IndexedDB (single source); tests may inject sync Storage instead.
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
  /** When true, progress writes go only through injected sync Storage (tests). */
  private syncProgressOnly = false;
  private hydrated = false;
  lastProgressError: string | null = null;

  setStorageForTests(storage: Storage | null): void {
    this.storage = storage;
    this.syncProgressOnly = true;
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
      // Sync fallback / pre-hydrate: read LS progress if present (legacy).
      for (const profile of this.classes) {
        const raw = this.storage.getItem(STORAGE_KEYS.progressPrefix + profile.id);
        if (raw) {
          this.progress.set(
            profile.id,
            migrateClassProgress(profile.id, JSON.parse(raw)),
          );
        } else if (!this.progress.has(profile.id)) {
          this.progress.set(profile.id, emptyProgress(profile.id));
        }
      }
    } catch {
      // Corrupt storage — keep defaults.
    }
  }

  /** Prefer IndexedDB progress; migrate once from localStorage. */
  async hydrateProgress(): Promise<void> {
    if (this.syncProgressOnly || this.hydrated) return;
    const ids = this.classes.map((c) => c.id);
    await migrateProgressFromLocalStorage(ids);
    for (const classId of ids) {
      const fromIdb = await idbGetProgress(classId);
      if (fromIdb) {
        this.progress.set(classId, syncResidentsFromHatches(fromIdb));
      } else if (!this.progress.has(classId)) {
        this.progress.set(classId, emptyProgress(classId));
      }
    }
    this.hydrated = true;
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

  /** @deprecated use persistMeta + persistProgress */
  persist(): { ok: boolean; error?: string } {
    const meta = this.persistMeta();
    if (!meta.ok) return meta;
    for (const classId of this.progress.keys()) {
      const p = this.persistProgress(classId);
      if (!p.ok) return p;
    }
    return { ok: true };
  }

  persistProgress(classId: string): { ok: boolean; error?: string } {
    const progress = this.getProgress(classId);
    if (this.syncProgressOnly) {
      if (!this.storage) {
        return { ok: false, error: "localStorage unavailable" };
      }
      try {
        this.storage.setItem(
          STORAGE_KEYS.progressPrefix + classId,
          JSON.stringify(progress),
        );
        this.lastProgressError = null;
        return { ok: true };
      } catch (err) {
        const error = err instanceof Error ? err.message : "save failed";
        this.lastProgressError = error;
        return { ok: false, error };
      }
    }

    // Production: IndexedDB is the progress source of truth (async).
    void idbPutProgress(progress).then((r) => {
      if (!r.ok) {
        this.lastProgressError = r.error ?? "idb save failed";
      } else {
        this.lastProgressError = null;
      }
    });
    // Also strip any leftover LS progress key to avoid dual sources.
    if (this.storage) {
      try {
        this.storage.removeItem(STORAGE_KEYS.progressPrefix + classId);
      } catch {
        /* ignore */
      }
    }
    return { ok: true };
  }

  /** Await IndexedDB write — used for hatch commit confirmation / retry. */
  async persistProgressAsync(
    classId: string,
  ): Promise<{ ok: boolean; error?: string }> {
    const progress = this.getProgress(classId);
    if (this.syncProgressOnly) {
      return this.persistProgress(classId);
    }
    const result = await idbPutProgress(progress);
    this.lastProgressError = result.ok ? null : (result.error ?? "save failed");
    if (this.storage) {
      try {
        this.storage.removeItem(STORAGE_KEYS.progressPrefix + classId);
      } catch {
        /* ignore */
      }
    }
    return result;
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

  createClass(name: string): ClassProfile | { error: string } {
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
    this.classes.push(profile);
    this.progress.set(profile.id, emptyProgress(profile.id));
    this.persistMeta();
    this.persistProgress(profile.id);
    return profile;
  }

  renameClass(id: string, name: string): boolean {
    const profile = this.classes.find((c) => c.id === id);
    if (!profile) return false;
    profile.name = name.trim() || profile.name;
    profile.updatedAt = new Date().toISOString();
    this.persistMeta();
    return true;
  }

  setActiveClass(id: string): boolean {
    if (!this.classes.some((c) => c.id === id)) return false;
    this.activeClassId = id;
    this.persistMeta();
    return true;
  }

  deleteClass(id: string): boolean {
    if (id === DEFAULT_CLASS_ID) return false;
    if (!this.classes.some((c) => c.id === id)) return false;
    this.classes = this.classes.filter((c) => c.id !== id);
    this.progress.delete(id);
    if (this.activeClassId === id) {
      this.activeClassId = DEFAULT_CLASS_ID;
    }
    if (this.storage) {
      try {
        this.storage.removeItem(STORAGE_KEYS.progressPrefix + id);
      } catch {
        /* ignore */
      }
    }
    void idbDeleteProgress(id);
    this.persistMeta();
    return true;
  }

  getProgress(classId: string): ClassProgress {
    const existing = this.progress.get(classId);
    if (!existing) return emptyProgress(classId);
    return migrateClassProgress(classId, existing);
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

  savePendingEgg(input: {
    classId: string;
    sceneId: string;
    sessionSeed: string;
    mode: Extract<SessionMode, "discovery" | "hatch">;
    egg: EggProgress;
  }): { ok: boolean; error?: string; pending: PendingEggSave } {
    const pending = buildPendingEggSave(input);
    const current = this.getProgress(input.classId);
    this.progress.set(input.classId, { ...current, pendingEgg: pending });
    const result = this.persistProgress(input.classId);
    return { ...result, pending };
  }

  clearPendingEgg(classId: string): { ok: boolean; error?: string } {
    const current = this.getProgress(classId);
    this.progress.set(classId, { ...current, pendingEgg: null });
    return this.persistProgress(classId);
  }

  /**
   * Discard unfinished egg — only clears when eggId matches (or any if omitted).
   */
  discardPendingEgg(
    classId: string,
    eggId?: string,
  ): { ok: boolean; error?: string; cleared: boolean } {
    const current = this.getProgress(classId);
    if (!current.pendingEgg) {
      return { ok: true, cleared: false };
    }
    if (eggId && current.pendingEgg.egg.eggId !== eggId) {
      return { ok: true, cleared: false };
    }
    this.progress.set(classId, { ...current, pendingEgg: null });
    const result = this.persistProgress(classId);
    return { ...result, cleared: result.ok };
  }

  recordDiscovery(
    classId: string,
    entry: DiscoveredCreature,
  ): { ok: boolean; error?: string } {
    const current = this.getProgress(classId);
    if (current.discoveries.some((d) => d.creatureId === entry.creatureId)) {
      return { ok: true };
    }
    this.progress.set(classId, {
      ...current,
      discoveries: [...current.discoveries, entry],
    });
    return this.persistProgress(classId);
  }

  completeHatch(input: {
    classId: string;
    egg: EggProgress;
    sceneId: string;
    sessionSeed: string;
  }): CompleteHatchResult & { persistOk?: boolean; persistError?: string } {
    const current = this.getProgress(input.classId);
    const { progress, result } = applyCompleteHatch(current, input);
    this.progress.set(input.classId, progress);
    const persisted = this.persistProgress(input.classId);
    if (!persisted.ok) {
      return {
        ok: false,
        error: persisted.error ?? "save failed",
        persistOk: false,
        persistError: persisted.error,
      };
    }
    if (!result.ok) return result;
    return { ...result, persistOk: true };
  }

  /** Awaited hatch commit for UI retry path. */
  async completeHatchAsync(input: {
    classId: string;
    egg: EggProgress;
    sceneId: string;
    sessionSeed: string;
  }): Promise<CompleteHatchResult & { persistOk?: boolean; persistError?: string }> {
    const current = this.getProgress(input.classId);
    const { progress, result } = applyCompleteHatch(current, input);
    this.progress.set(input.classId, progress);
    const persisted = await this.persistProgressAsync(input.classId);
    if (!persisted.ok) {
      return {
        ok: false,
        error: persisted.error ?? "save failed",
        persistOk: false,
        persistError: persisted.error,
      };
    }
    if (!result.ok) return result;
    return { ...result, persistOk: true };
  }

  commitHabitatGrowth(input: {
    classId: string;
    sceneId: string;
    sessionSeed: string;
    effectiveQuietSeconds: number;
    decorOrder: string[];
  }): {
    ok: boolean;
    error?: string;
    unlockedNow: string[];
    deltaSeconds: number;
  } {
    const current = this.getProgress(input.classId);
    const grown = applyHabitatGrowth(current, input);
    this.progress.set(input.classId, grown.progress);
    const persisted = this.persistProgress(input.classId);
    return {
      ok: persisted.ok,
      error: persisted.error,
      unlockedNow: grown.unlockedNow,
      deltaSeconds: grown.deltaSeconds,
    };
  }
}

export * from "./progress";
