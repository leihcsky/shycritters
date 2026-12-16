import { describe, expect, it } from "vitest";
import {
  applyCompleteHatch,
  buildPendingEggSave,
  classKnownCreatureIds,
  migrateClassProgress,
  migratePendingEgg,
} from "./progress";
import { ClassStore, STORAGE_KEYS } from "./storage";
import type { EggProgress } from "@/lib/types/session";

function sampleEgg(overrides?: Partial<EggProgress>): EggProgress {
  return {
    eggId: "egg_test_1",
    kind: "hatch",
    present: true,
    stagePercent: 50,
    effectiveSeconds: 120,
    targetSeconds: 300,
    variant: "gold",
    rewardCreatureId: "leaf-fox",
    revealState: "none",
    completed: false,
    ...overrides,
  };
}

describe("progress migration", () => {
  it("migrates old progress without hatches / pendingEgg", () => {
    const migrated = migrateClassProgress("default", {
      classId: "default",
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "s1",
        },
      ],
      habitats: [],
    });
    expect(migrated.version).toBe(2);
    expect(migrated.hatches).toEqual([]);
    expect(migrated.pendingEgg).toBeNull();
    expect(migrated.discoveries).toHaveLength(1);
  });

  it("migrates legacy pending egg and restores locked reward fields", () => {
    const pending = migratePendingEgg("default", {
      classId: "default",
      sceneId: "forest",
      sessionSeed: "seed-a",
      egg: {
        eggId: "egg_legacy",
        kind: "fusion",
        present: true,
        stagePercent: 20,
        effectiveSeconds: 40,
        targetSeconds: 300,
        variant: "star",
        rewardCreatureId: "moss-dragon",
        completed: false,
      },
      savedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(pending?.mode).toBe("discovery");
    expect(pending?.egg.rewardCreatureId).toBe("moss-dragon");
    expect(pending?.egg.variant).toBe("star");
    expect(pending?.egg.targetSeconds).toBe(300);
    expect(pending?.egg.effectiveSeconds).toBe(40);
    expect(pending?.egg.eggId).toBe("egg_legacy");
  });
});

describe("completeHatch idempotency", () => {
  it("records hatch once and clears pending egg", () => {
    const egg = sampleEgg({ completed: true, stagePercent: 100 });
    const progress = migrateClassProgress("default", {
      pendingEgg: buildPendingEggSave({
        classId: "default",
        sceneId: "forest",
        sessionSeed: "s",
        mode: "hatch",
        egg: sampleEgg(),
      }),
    });

    const first = applyCompleteHatch(progress, {
      egg,
      sceneId: "forest",
      sessionSeed: "s",
      completedAt: "2026-01-02T00:00:00.000Z",
    });
    expect(first.result.ok).toBe(true);
    if (!first.result.ok) throw new Error("expected ok");
    expect(first.result.alreadyCompleted).toBe(false);
    expect(first.progress.hatches).toHaveLength(1);
    expect(first.progress.pendingEgg).toBeNull();
    expect(first.progress.discoveries[0]?.creatureId).toBe("leaf-fox");
    expect(first.progress.discoveries[0]?.source).toBe("hatch");

    const second = applyCompleteHatch(first.progress, {
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(second.result.ok).toBe(true);
    if (!second.result.ok) throw new Error("expected ok");
    expect(second.result.alreadyCompleted).toBe(true);
    expect(second.progress.hatches).toHaveLength(1);
  });

  it("keeps hatch events separate from prior discovery of same species", () => {
    const progress = migrateClassProgress("default", {
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "old",
        },
      ],
    });
    const result = applyCompleteHatch(progress, {
      egg: sampleEgg({ completed: true, stagePercent: 100 }),
      sceneId: "forest",
      sessionSeed: "new",
    });
    expect(result.progress.discoveries).toHaveLength(1);
    expect(result.progress.hatches).toHaveLength(1);
    expect(result.progress.hatches[0]?.eggId).toBe("egg_test_1");
  });
});

describe("ClassStore hatch persistence", () => {
  it("autosaves pending egg and restores after reload", () => {
    const memory = new Map<string, string>();
    const fakeStorage: Storage = {
      get length() {
        return memory.size;
      },
      clear() {
        memory.clear();
      },
      getItem(key) {
        return memory.get(key) ?? null;
      },
      key(index) {
        return [...memory.keys()][index] ?? null;
      },
      removeItem(key) {
        memory.delete(key);
      },
      setItem(key, value) {
        memory.set(key, value);
      },
    };

    const store = new ClassStore();
    store.setStorageForTests(fakeStorage);
    const egg = sampleEgg({ effectiveSeconds: 55, stagePercent: 20 });
    const saved = store.savePendingEgg({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "persist-seed",
      mode: "hatch",
      egg,
    });
    expect(saved.ok).toBe(true);
    expect(memory.has(STORAGE_KEYS.progressPrefix + "default")).toBe(true);

    const reloaded = new ClassStore();
    reloaded.setStorageForTests(fakeStorage);
    reloaded.loadFromLocalStorage();
    const pending = reloaded.getPendingEgg("default");
    expect(pending?.egg.eggId).toBe(egg.eggId);
    expect(pending?.egg.rewardCreatureId).toBe(egg.rewardCreatureId);
    expect(pending?.egg.variant).toBe(egg.variant);
    expect(pending?.egg.targetSeconds).toBe(egg.targetSeconds);
    expect(pending?.egg.effectiveSeconds).toBe(55);
    expect(pending?.mode).toBe("hatch");
    expect(pending?.sceneId).toBe("forest");
  });

  it("completeHatch is idempotent across store calls", () => {
    const store = new ClassStore();
    store.setStorageForTests({
      length: 0,
      clear() {},
      getItem() {
        return null;
      },
      key() {
        return null;
      },
      removeItem() {},
      setItem() {},
    });
    const egg = sampleEgg({ completed: true, stagePercent: 100 });
    const first = store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    const second = store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.alreadyCompleted).toBe(false);
      expect(second.alreadyCompleted).toBe(true);
    }
    expect(store.getProgress("default").hatches).toHaveLength(1);
  });

  it("surfaces storage failure from completeHatch", () => {
    const store = new ClassStore();
    store.setStorageForTests({
      length: 0,
      clear() {},
      getItem() {
        return null;
      },
      key() {
        return null;
      },
      removeItem() {},
      setItem() {
        throw new Error("quota exceeded");
      },
    });
    const result = store.completeHatch({
      classId: "default",
      egg: sampleEgg({ completed: true, stagePercent: 100 }),
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/quota exceeded/);
    }
  });

  it("exposes class history for reward pool preference", () => {
    const store = new ClassStore();
    store.setStorageForTests({
      length: 0,
      clear() {},
      getItem() {
        return null;
      },
      key() {
        return null;
      },
      removeItem() {},
      setItem() {},
    });
    store.recordDiscovery("default", {
      creatureId: "leaf-fox",
      discoveredAt: "2026-01-01T00:00:00.000Z",
      source: "discovery",
      sessionSeed: "a",
    });
    store.completeHatch({
      classId: "default",
      egg: sampleEgg({
        eggId: "egg_2",
        rewardCreatureId: "cloud-bunny",
        completed: true,
        stagePercent: 100,
      }),
      sceneId: "forest",
      sessionSeed: "b",
    });
    const known = store.knownCreatureIds("default");
    expect(known).toContain("leaf-fox");
    expect(known).toContain("cloud-bunny");
    expect(classKnownCreatureIds(store.getProgress("default")).sort()).toEqual(
      [...known].sort(),
    );
  });
});
