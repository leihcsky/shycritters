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
  buildPendingEggSave,
  classKnownCreatureIds,
  migrateClassProgress,
  type CompleteHatchResult,
} from "./progress";

export const STORAGE_KEYS = {
  settings: "shycritters.settings.v1",
  classes: "shycritters.classes.v1",
  activeClassId: "shycritters.activeClassId.v1",
  progressPrefix: "shycritters.progress.v1.",
} as const;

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

/** In-memory store used until IndexedDB wiring (Phase 3). Persists via localStorage when available. */
export class ClassStore {
  private classes: ClassProfile[] = [createDefaultClass()];
  private activeClassId = DEFAULT_CLASS_ID;
  private settings: AppSettings = { ...DEFAULT_SETTINGS };
  private progress = new Map<string, ClassProgress>([
    [DEFAULT_CLASS_ID, emptyProgress(DEFAULT_CLASS_ID)],
  ]);
  /** Optional inject for tests */
  private storage: Storage | null =
    typeof localStorage !== "undefined" ? localStorage : null;

  /** Test helper — inject a mock Storage */
  setStorageForTests(storage: Storage | null): void {
    this.storage = storage;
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
            (typeof defaultMuted === "boolean" ? defaultMuted : DEFAULT_SETTINGS.defaultSfxMuted),
        };
      }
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
      // Corrupt storage — keep defaults; UI can surface a save-failure toast later.
    }
  }

  persist(): { ok: boolean; error?: string } {
    if (!this.storage) {
      return { ok: false, error: "localStorage unavailable" };
    }
    try {
      this.storage.setItem(STORAGE_KEYS.classes, JSON.stringify(this.classes));
      this.storage.setItem(STORAGE_KEYS.activeClassId, this.activeClassId);
      this.storage.setItem(STORAGE_KEYS.settings, JSON.stringify(this.settings));
      for (const [classId, progress] of this.progress) {
        this.storage.setItem(
          STORAGE_KEYS.progressPrefix + classId,
          JSON.stringify(progress),
        );
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "save failed",
      };
    }
  }

  /** Persist only one class progress blob (used by hatch autosave). */
  persistProgress(classId: string): { ok: boolean; error?: string } {
    if (!this.storage) {
      return { ok: false, error: "localStorage unavailable" };
    }
    try {
      const progress = this.getProgress(classId);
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
    this.persist();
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
    this.persist();
    return profile;
  }

  renameClass(id: string, name: string): boolean {
    const profile = this.classes.find((c) => c.id === id);
    if (!profile) return false;
    profile.name = name.trim() || profile.name;
    profile.updatedAt = new Date().toISOString();
    this.persist();
    return true;
  }

  setActiveClass(id: string): boolean {
    if (!this.classes.some((c) => c.id === id)) return false;
    this.activeClassId = id;
    this.persist();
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
      this.storage.removeItem(STORAGE_KEYS.progressPrefix + id);
    }
    this.persist();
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

  /**
   * Save unfinished egg immediately (create / stage / pause / end / hide).
   * Callers should throttle periodic saves — do not invoke every gameplay tick.
   */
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

  recordDiscovery(classId: string, entry: DiscoveredCreature): { ok: boolean; error?: string } {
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

  /**
   * Unified hatch completion — updates hatches + discoveries + clears pending
   * in one progress snapshot, then persists once.
   */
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
}

export * from "./progress";
