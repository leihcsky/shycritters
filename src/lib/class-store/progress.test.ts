import { describe, expect, it } from "vitest";
import {
  applyCompleteHatch,
  applyHabitatGrowth,
  buildPendingEggSave,
  classKnownCreatureIds,
  migrateClassProgress,
  migratePendingEgg,
  syncResidentsFromHatches,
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
    expect(migrated.version).toBe(4);
    expect(migrated.discoveries[0]?.count).toBe(1);
    expect(migrated.discoveries[0]?.discoveredAt).toBe(
      "2026-01-01T00:00:00.000Z",
    );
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

  it("backfills residents from Phase 2.1 hatch history without duplicates", () => {
    const migrated = migrateClassProgress("default", {
      hatches: [
        {
          eggId: "egg_old",
          creatureId: "cloud-bunny",
          kind: "hatch",
          variant: "gold",
          sceneId: "forest",
          sessionSeed: "s",
          completedAt: "2026-01-01T00:00:00.000Z",
          source: "hatch",
        },
      ],
      habitats: [],
    });
    const habitat = migrated.habitats.find((h) => h.sceneId === "forest");
    expect(habitat?.residents).toHaveLength(1);
    expect(habitat?.residents[0]?.eggId).toBe("egg_old");
    const again = syncResidentsFromHatches(migrated);
    expect(again.habitats.find((h) => h.sceneId === "forest")?.residents).toHaveLength(
      1,
    );
  });
});

describe("completeHatch idempotency", () => {
  it("records hatch once, adds resident, clears only matching pending", () => {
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
    expect(
      first.progress.habitats.find((h) => h.sceneId === "forest")?.residents,
    ).toHaveLength(1);

    const second = applyCompleteHatch(first.progress, {
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(second.result.ok).toBe(true);
    if (!second.result.ok) throw new Error("expected ok");
    expect(second.result.alreadyCompleted).toBe(true);
    expect(second.progress.hatches).toHaveLength(1);
    expect(
      second.progress.habitats.find((h) => h.sceneId === "forest")?.residents,
    ).toHaveLength(1);
  });

  it("completing Egg A does not clear pending Egg B", () => {
    const pendingB = buildPendingEggSave({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "seed-b",
      mode: "hatch",
      egg: sampleEgg({ eggId: "egg_B", rewardCreatureId: "moss-dragon" }),
    });
    const progress = migrateClassProgress("default", { pendingEgg: pendingB });
    const result = applyCompleteHatch(progress, {
      egg: sampleEgg({
        eggId: "egg_A",
        completed: true,
        stagePercent: 100,
        rewardCreatureId: "leaf-fox",
      }),
      sceneId: "forest",
      sessionSeed: "seed-a",
    });
    expect(result.progress.pendingEgg?.egg.eggId).toBe("egg_B");
    expect(result.progress.hatches.some((h) => h.eggId === "egg_A")).toBe(true);
  });
});

describe("habitat growth", () => {
  it("unlocks decor every 600s without double-counting same session seed", () => {
    let progress = migrateClassProgress("default", null);
    const decorOrder = ["rock", "grass", "berry-bush", "termite-mound"];

    const first = applyHabitatGrowth(progress, {
      sceneId: "forest",
      sessionSeed: "sess1",
      effectiveQuietSeconds: 600,
      decorOrder,
    });
    expect(first.deltaSeconds).toBe(600);
    expect(first.unlockedNow).toEqual(["rock"]);
    progress = first.progress;

    const replay = applyHabitatGrowth(progress, {
      sceneId: "forest",
      sessionSeed: "sess1",
      effectiveQuietSeconds: 600,
      decorOrder,
    });
    expect(replay.deltaSeconds).toBe(0);
    expect(replay.unlockedNow).toEqual([]);

    const more = applyHabitatGrowth(progress, {
      sceneId: "forest",
      sessionSeed: "sess1",
      effectiveQuietSeconds: 1250,
      decorOrder,
    });
    expect(more.deltaSeconds).toBe(650);
    expect(more.unlockedNow).toEqual(["grass"]);
    expect(
      more.progress.habitats.find((h) => h.sceneId === "forest")
        ?.effectiveSecondsRemainder,
    ).toBe(50);
  });
});

describe("ClassStore hatch persistence", () => {
  function memoryStorage() {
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
    return { memory, fakeStorage };
  }

  it("autosaves pending egg and restores after reload", async () => {
    const { memory, fakeStorage } = memoryStorage();
    const store = new ClassStore();
    store.setStorageForTests(fakeStorage);
    const egg = sampleEgg({ effectiveSeconds: 55, stagePercent: 20 });
    const saved = await store.savePendingEgg({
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
    expect(pending?.mode).toBe("hatch");
  });

  it("End → Discard → Refresh does not resurrect discarded egg", async () => {
    const { fakeStorage } = memoryStorage();
    const store = new ClassStore();
    store.setStorageForTests(fakeStorage);
    const egg = sampleEgg({ eggId: "egg_discard" });
    await store.savePendingEgg({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "s",
      mode: "discovery",
      egg,
    });
    const discarded = await store.discardPendingEgg("default", "egg_discard");
    expect(discarded.ok).toBe(true);
    expect(discarded.cleared).toBe(true);

    const reloaded = new ClassStore();
    reloaded.setStorageForTests(fakeStorage);
    reloaded.loadFromLocalStorage();
    expect(reloaded.getPendingEgg("default")).toBeNull();
  });

  it("completeHatch is idempotent across store calls", async () => {
    const store = new ClassStore();
    store.setStorageForTests(memoryStorage().fakeStorage);
    const egg = sampleEgg({ completed: true, stagePercent: 100 });
    const first = await store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    const second = await store.completeHatch({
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
    expect(store.getHabitat("default", "forest").residents).toHaveLength(1);
  });

  it("surfaces storage failure from completeHatch and supports retry", async () => {
    let fail = true;
    const memory = new Map<string, string>();
    const store = new ClassStore();
    store.setStorageForTests({
      length: 0,
      clear() {},
      getItem(key) {
        return memory.get(key) ?? null;
      },
      key() {
        return null;
      },
      removeItem(key) {
        memory.delete(key);
      },
      setItem(key, value) {
        if (fail) throw new Error("quota exceeded");
        memory.set(key, value);
      },
    });
    const egg = sampleEgg({ completed: true, stagePercent: 100 });
    const first = await store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(first.ok).toBe(false);
    if (!first.ok) expect(first.error).toMatch(/quota exceeded/);

    fail = false;
    const retry = await store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(retry.ok).toBe(true);
    if (retry.ok) expect(retry.alreadyCompleted).toBe(true);
    expect(store.getProgress("default").hatches).toHaveLength(1);
  });

  it("isolates pending eggs across classes", async () => {
    const store = new ClassStore();
    store.setStorageForTests(memoryStorage().fakeStorage);
    const created = await store.createClass("Period 2");
    if ("error" in created) throw new Error(created.error);
    await store.savePendingEgg({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "a",
      mode: "hatch",
      egg: sampleEgg({ eggId: "egg_default" }),
    });
    await store.savePendingEgg({
      classId: created.id,
      sceneId: "forest",
      sessionSeed: "b",
      mode: "discovery",
      egg: sampleEgg({ eggId: "egg_other", rewardCreatureId: "sky-chirper" }),
    });
    expect(store.getPendingEgg("default")?.egg.eggId).toBe("egg_default");
    expect(store.getPendingEgg(created.id)?.egg.eggId).toBe("egg_other");
  });

  it("exposes class history for reward pool preference", async () => {
    const store = new ClassStore();
    store.setStorageForTests(memoryStorage().fakeStorage);
    await store.recordDiscovery("default", {
      creatureId: "leaf-fox",
      discoveredAt: "2026-01-01T00:00:00.000Z",
      source: "discovery",
      sessionSeed: "a",
    });
    await store.completeHatch({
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

  it("increments repeat discovery counts without rewriting first-find fields", async () => {
    const store = new ClassStore();
    store.setStorageForTests(memoryStorage().fakeStorage);
    await store.recordDiscovery("default", {
      creatureId: "leaf-fox",
      discoveredAt: "2026-01-01T00:00:00.000Z",
      source: "discovery",
      sessionSeed: "a",
    });
    await store.recordDiscovery("default", {
      creatureId: "leaf-fox",
      discoveredAt: "2026-01-04T00:00:00.000Z",
      source: "discovery",
      sessionSeed: "b",
    });
    const row = store.getProgress("default").discoveries[0];
    expect(row?.count).toBe(2);
    expect(row?.discoveredAt).toBe("2026-01-01T00:00:00.000Z");
    expect(row?.source).toBe("discovery");
    expect(row?.sessionSeed).toBe("a");
    expect(row?.lastDiscoveredAt).toBe("2026-01-04T00:00:00.000Z");
  });

  it("does not double-count an idempotent hatch replay", () => {
    const progress = migrateClassProgress("default", {
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "s1",
          count: 1,
        },
      ],
    });
    const egg = sampleEgg({ completed: true, stagePercent: 100 });
    const first = applyCompleteHatch(progress, {
      egg,
      sceneId: "forest",
      sessionSeed: "s",
      completedAt: "2026-01-02T00:00:00.000Z",
    });
    expect(first.progress.discoveries[0]?.count).toBe(2);
    expect(first.progress.discoveries[0]?.source).toBe("discovery");
    const second = applyCompleteHatch(first.progress, {
      egg,
      sceneId: "forest",
      sessionSeed: "s",
    });
    expect(second.result.ok).toBe(true);
    if (!second.result.ok) throw new Error("expected ok");
    expect(second.result.alreadyCompleted).toBe(true);
    expect(second.progress.discoveries[0]?.count).toBe(2);
    expect(second.progress.hatches).toHaveLength(1);
    expect(
      second.progress.habitats.find((h) => h.sceneId === "forest")?.residents,
    ).toHaveLength(1);
  });

  it("keeps a locked pending-egg reward across migration", () => {
    const migrated = migrateClassProgress("default", {
      version: 3,
      discoveries: [],
      hatches: [],
      habitats: [],
      pendingEgg: {
        version: 1,
        classId: "default",
        sceneId: "forest",
        sessionSeed: "seed-a",
        mode: "hatch",
        savedAt: "2026-01-01T00:00:00.000Z",
        egg: sampleEgg({ rewardCreatureId: "moss-dragon" }),
      },
    });
    expect(migrated.pendingEgg?.egg.rewardCreatureId).toBe("moss-dragon");
    expect(migrated.version).toBe(4);
  });
});
