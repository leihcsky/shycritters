import {
  DEFAULT_CLASS_ID,
  DEFAULT_CLASS_NAME,
  SUGGESTED_CLASS_LIMIT,
  type ClassProfile,
  type ClassProgress,
  type AppSettings,
  DEFAULT_SETTINGS,
} from "@/lib/types";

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
  return {
    classId,
    discoveries: [],
    habitats: [],
    pendingEgg: null,
  };
}

/** In-memory store used until IndexedDB wiring (Phase 3). Persists via localStorage when available. */
export class ClassStore {
  private classes: ClassProfile[] = [createDefaultClass()];
  private activeClassId = DEFAULT_CLASS_ID;
  private settings: AppSettings = { ...DEFAULT_SETTINGS };
  private progress = new Map<string, ClassProgress>([
    [DEFAULT_CLASS_ID, emptyProgress(DEFAULT_CLASS_ID)],
  ]);

  loadFromLocalStorage(): void {
    if (typeof localStorage === "undefined") return;
    try {
      const rawClasses = localStorage.getItem(STORAGE_KEYS.classes);
      if (rawClasses) {
        this.classes = JSON.parse(rawClasses) as ClassProfile[];
      }
      const active = localStorage.getItem(STORAGE_KEYS.activeClassId);
      if (active) this.activeClassId = active;
      const rawSettings = localStorage.getItem(STORAGE_KEYS.settings);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings) as Partial<AppSettings> & {
          defaultMuted?: boolean;
        };
        const { defaultMuted, ...rest } = parsed;
        this.settings = {
          ...DEFAULT_SETTINGS,
          ...rest,
          // Migrate Phase 1 mic-mute flag → SFX mute
          defaultSfxMuted:
            rest.defaultSfxMuted ??
            (typeof defaultMuted === "boolean" ? defaultMuted : DEFAULT_SETTINGS.defaultSfxMuted),
        };
      }
      for (const profile of this.classes) {
        const raw = localStorage.getItem(STORAGE_KEYS.progressPrefix + profile.id);
        if (raw) {
          this.progress.set(profile.id, JSON.parse(raw) as ClassProgress);
        } else if (!this.progress.has(profile.id)) {
          this.progress.set(profile.id, emptyProgress(profile.id));
        }
      }
    } catch {
      // Corrupt storage — keep defaults; UI can surface a save-failure toast later.
    }
  }

  persist(): { ok: boolean; error?: string } {
    if (typeof localStorage === "undefined") {
      return { ok: false, error: "localStorage unavailable" };
    }
    try {
      localStorage.setItem(STORAGE_KEYS.classes, JSON.stringify(this.classes));
      localStorage.setItem(STORAGE_KEYS.activeClassId, this.activeClassId);
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(this.settings));
      for (const [classId, progress] of this.progress) {
        localStorage.setItem(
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
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEYS.progressPrefix + id);
    }
    this.persist();
    return true;
  }

  getProgress(classId: string): ClassProgress {
    const existing = this.progress.get(classId);
    if (!existing) return emptyProgress(classId);
    return {
      ...existing,
      pendingEgg: existing.pendingEgg ?? null,
      discoveries: [...existing.discoveries],
      habitats: [...existing.habitats],
    };
  }

  getPendingEgg(classId: string): ClassProgress["pendingEgg"] {
    return this.getProgress(classId).pendingEgg;
  }

  setPendingEgg(
    classId: string,
    pending: ClassProgress["pendingEgg"],
  ): { ok: boolean; error?: string } {
    const current = this.getProgress(classId);
    this.progress.set(classId, { ...current, pendingEgg: pending });
    return this.persist();
  }

  clearPendingEgg(classId: string): { ok: boolean; error?: string } {
    return this.setPendingEgg(classId, null);
  }

  recordDiscovery(
    classId: string,
    entry: ClassProgress["discoveries"][number],
  ): void {
    const current = this.getProgress(classId);
    if (current.discoveries.some((d) => d.creatureId === entry.creatureId)) {
      return;
    }
    this.progress.set(classId, {
      ...current,
      discoveries: [...current.discoveries, entry],
    });
    this.persist();
  }
}
