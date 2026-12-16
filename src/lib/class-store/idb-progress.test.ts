import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  idbDeleteProgress,
  idbGetProgressResult,
  idbPutProgress,
  migrateProgressFromLocalStorage,
} from "./idb-progress";
import { migrateClassProgress } from "./progress";
import { STORAGE_KEYS } from "./storage-keys";
import { ClassStore } from "./storage";

function installLocalStorage(): void {
  const map = new Map<string, string>();
  const ls: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.get(key) ?? null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: ls,
    configurable: true,
  });
}

installLocalStorage();

async function clearIdb(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("shycritters.progress.v1");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe("IndexedDB progress (fake-indexeddb)", () => {
  beforeEach(async () => {
    installLocalStorage();
    await clearIdb();
  });

  it("distinguishes missing record from successful empty read", async () => {
    const missing = await idbGetProgressResult("default");
    expect(missing.ok).toBe(true);
    if (missing.ok) {
      expect(missing.found).toBe(false);
      expect(missing.progress).toBeNull();
    }
  });

  it("awaits put and reads back revision-safe snapshots", async () => {
    const progress = migrateClassProgress("default", {
      hatches: [
        {
          eggId: "egg_1",
          creatureId: "leaf-fox",
          kind: "hatch",
          variant: "gold",
          sceneId: "forest",
          sessionSeed: "s",
          completedAt: "2026-01-01T00:00:00.000Z",
          source: "hatch",
        },
      ],
      revision: 3,
    });
    const put = await idbPutProgress(progress);
    expect(put.ok).toBe(true);
    const got = await idbGetProgressResult("default");
    expect(got.ok && got.found).toBe(true);
    if (got.ok && got.found) {
      expect(got.progress.hatches).toHaveLength(1);
      // migrate + resident backfill may bump revision above the stored value.
      expect(got.progress.revision).toBeGreaterThanOrEqual(3);
      expect(
        got.progress.habitats.find((h) => h.sceneId === "forest")?.residents,
      ).toHaveLength(1);
    }
  });

  it("only clears localStorage after successful IDB migration put", async () => {
    const key = STORAGE_KEYS.progressPrefix + "default";
    localStorage.setItem(
      key,
      JSON.stringify(
        migrateClassProgress("default", {
          pendingEgg: {
            version: 1,
            classId: "default",
            sceneId: "forest",
            sessionSeed: "old",
            mode: "hatch",
            egg: {
              eggId: "egg_ls",
              kind: "hatch",
              present: true,
              stagePercent: 20,
              effectiveSeconds: 10,
              targetSeconds: 100,
              variant: "gold",
              rewardCreatureId: "moss-dragon",
              revealState: "none",
              completed: false,
            },
            savedAt: "2026-01-01T00:00:00.000Z",
          },
        }),
      ),
    );

    const report = await migrateProgressFromLocalStorage(["default"]);
    expect(report.failed).toHaveLength(0);
    expect(report.clearedLocal).toContain("default");
    expect(localStorage.getItem(key)).toBeNull();

    const got = await idbGetProgressResult("default");
    expect(got.ok && got.found).toBe(true);
    if (got.ok && got.found) {
      expect(got.progress.pendingEgg?.egg.eggId).toBe("egg_ls");
    }
  });

  it("does not overwrite richer IDB progress with older localStorage", async () => {
    const idbProgress = migrateClassProgress("default", {
      hatches: [
        {
          eggId: "egg_new",
          creatureId: "leaf-fox",
          kind: "hatch",
          variant: "gold",
          sceneId: "forest",
          sessionSeed: "new",
          completedAt: "2026-02-01T00:00:00.000Z",
          source: "hatch",
        },
      ],
      revision: 5,
    });
    await idbPutProgress(idbProgress);

    localStorage.setItem(
      STORAGE_KEYS.progressPrefix + "default",
      JSON.stringify(
        migrateClassProgress("default", {
          discoveries: [],
          hatches: [],
          revision: 1,
        }),
      ),
    );

    const report = await migrateProgressFromLocalStorage(["default"]);
    expect(report.skippedNewerIdb).toContain("default");
    expect(report.clearedLocal).toContain("default");

    const got = await idbGetProgressResult("default");
    expect(got.ok && got.found && got.progress.hatches[0]?.eggId).toBe(
      "egg_new",
    );
  });

  it("ClassStore serializes writes and awaits durable hatch commit", async () => {
    const store = new ClassStore();
    // Production path (not syncProgressOnly) using fake-indexeddb.
    store.loadFromLocalStorage();
    const hydrated = await store.hydrateProgress();
    expect(hydrated.status).toBe("ready");

    const egg = {
      eggId: "egg_async",
      kind: "hatch" as const,
      present: true,
      stagePercent: 100 as const,
      effectiveSeconds: 60,
      targetSeconds: 60,
      variant: "gold" as const,
      rewardCreatureId: "cloud-bunny",
      revealState: "none" as const,
      completed: true,
    };

    const first = await store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s1",
    });
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.persistOk).toBe(true);

    const second = await store.completeHatch({
      classId: "default",
      egg,
      sceneId: "forest",
      sessionSeed: "s1",
    });
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.alreadyCompleted).toBe(true);
    expect(store.getHabitat("default", "forest").residents).toHaveLength(1);

    // Discard after end-style pending save + reload
    await store.savePendingEgg({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "s2",
      mode: "discovery",
      egg: { ...egg, eggId: "egg_pending", completed: false, stagePercent: 20 },
    });
    const discarded = await store.discardPendingEgg("default", "egg_pending");
    expect(discarded.ok && discarded.cleared).toBe(true);

    const store2 = new ClassStore();
    store2.loadFromLocalStorage();
    await store2.hydrateProgress();
    expect(store2.getPendingEgg("default")).toBeNull();
  });

  it("deleted class rejects resurrecting async writes", async () => {
    const store = new ClassStore();
    store.loadFromLocalStorage();
    await store.hydrateProgress();
    const created = await store.createClass("Temp");
    expect("id" in created).toBe(true);
    if ("error" in created) throw new Error(created.error);

    await store.savePendingEgg({
      classId: created.id,
      sceneId: "forest",
      sessionSeed: "x",
      mode: "hatch",
      egg: {
        eggId: "egg_temp",
        kind: "hatch",
        present: true,
        stagePercent: 0,
        effectiveSeconds: 0,
        targetSeconds: 60,
        variant: "blue",
        rewardCreatureId: "leaf-fox",
        revealState: "none",
        completed: false,
      },
    });

    const del = await store.deleteClass(created.id);
    expect(del.ok).toBe(true);

    // Late persist for deleted id is a no-op success.
    const late = await store.persistProgressAsync(created.id);
    expect(late.ok).toBe(true);
    const gone = await idbGetProgressResult(created.id);
    expect(gone.ok && gone.found).toBe(false);

    await idbDeleteProgress("default");
  });

  it("serialized writes keep the newest revision", async () => {
    const store = new ClassStore();
    store.loadFromLocalStorage();
    await store.hydrateProgress();

    const p1 = store.savePendingEgg({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "a",
      mode: "hatch",
      egg: {
        eggId: "egg_r1",
        kind: "hatch",
        present: true,
        stagePercent: 0,
        effectiveSeconds: 1,
        targetSeconds: 100,
        variant: "gold",
        rewardCreatureId: "leaf-fox",
        revealState: "none",
        completed: false,
      },
    });
    const p2 = store.savePendingEgg({
      classId: "default",
      sceneId: "forest",
      sessionSeed: "a",
      mode: "hatch",
      egg: {
        eggId: "egg_r1",
        kind: "hatch",
        present: true,
        stagePercent: 20,
        effectiveSeconds: 25,
        targetSeconds: 100,
        variant: "gold",
        rewardCreatureId: "leaf-fox",
        revealState: "none",
        completed: false,
      },
    });
    const [a, b] = await Promise.all([p1, p2]);
    expect(a.ok && b.ok).toBe(true);
    expect(store.getPendingEgg("default")?.egg.effectiveSeconds).toBe(25);

    const reloaded = new ClassStore();
    reloaded.loadFromLocalStorage();
    await reloaded.hydrateProgress();
    expect(reloaded.getPendingEgg("default")?.egg.effectiveSeconds).toBe(25);
  });

  it("keeps IDB codex/decor on same-revision conflict with hatch-heavy LS", async () => {
    const idbProgress = migrateClassProgress("default", {
      revision: 5,
      discoveries: [
        {
          creatureId: "leaf-fox",
          discoveredAt: "2026-01-01T00:00:00.000Z",
          source: "discovery",
          sessionSeed: "a",
        },
      ],
      habitats: [
        {
          classId: "default",
          sceneId: "forest",
          effectiveSecondsRemainder: 400,
          unlockedDecorIds: ["rock", "grass", "berry-bush"],
          residents: [],
          committedQuietBySeed: { s1: 600 },
        },
      ],
      hatches: [],
    });
    await idbPutProgress(idbProgress);

    localStorage.setItem(
      STORAGE_KEYS.progressPrefix + "default",
      JSON.stringify(
        migrateClassProgress("default", {
          revision: 5,
          hatches: [
            {
              eggId: "egg_ls_1",
              creatureId: "cloud-bunny",
              kind: "hatch",
              variant: "gold",
              sceneId: "forest",
              sessionSeed: "ls",
              completedAt: "2026-01-01T00:00:00.000Z",
              source: "hatch",
            },
            {
              eggId: "egg_ls_2",
              creatureId: "moss-dragon",
              kind: "hatch",
              variant: "blue",
              sceneId: "forest",
              sessionSeed: "ls",
              completedAt: "2026-01-01T00:00:00.000Z",
              source: "hatch",
            },
          ],
        }),
      ),
    );

    const report = await migrateProgressFromLocalStorage(["default"]);
    expect(report.skippedNewerIdb).toContain("default");
    expect(report.failed).toHaveLength(0);

    const got = await idbGetProgressResult("default");
    expect(got.ok && got.found).toBe(true);
    if (got.ok && got.found) {
      expect(got.progress.discoveries).toHaveLength(1);
      expect(
        got.progress.habitats.find((h) => h.sceneId === "forest")
          ?.unlockedDecorIds,
      ).toEqual(["rock", "grass", "berry-bush"]);
      expect(got.progress.hatches).toHaveLength(0);
    }
  });

  it("migration put/abort failure keeps original localStorage", async () => {
    const key = STORAGE_KEYS.progressPrefix + "default";
    const lsBody = migrateClassProgress("default", {
      pendingEgg: {
        version: 1,
        classId: "default",
        sceneId: "forest",
        sessionSeed: "fail",
        mode: "hatch",
        egg: {
          eggId: "egg_fail",
          kind: "hatch",
          present: true,
          stagePercent: 0,
          effectiveSeconds: 0,
          targetSeconds: 60,
          variant: "gold",
          rewardCreatureId: "leaf-fox",
          revealState: "none",
          completed: false,
        },
        savedAt: "2026-01-01T00:00:00.000Z",
      },
    });
    localStorage.setItem(key, JSON.stringify(lsBody));

    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function putAborting(
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore["put"]>
    ) {
      const req = originalPut.apply(this, args);
      queueMicrotask(() => {
        try {
          this.transaction.abort();
        } catch {
          /* already finished */
        }
      });
      return req;
    };

    try {
      const report = await migrateProgressFromLocalStorage(["default"]);
      expect(report.failed.length).toBeGreaterThan(0);
      expect(report.clearedLocal).not.toContain("default");
      expect(localStorage.getItem(key)).not.toBeNull();
      expect(JSON.parse(localStorage.getItem(key)!).pendingEgg.egg.eggId).toBe(
        "egg_fail",
      );
    } finally {
      IDBObjectStore.prototype.put = originalPut;
    }
  });

  it("ephemeral mode never writes IndexedDB and never reports Saved", async () => {
    const store = new ClassStore();
    store.loadFromLocalStorage();
    await store.hydrateProgress();

    // Seed durable progress first.
    await store.completeHatch({
      classId: "default",
      egg: {
        eggId: "egg_durable",
        kind: "hatch",
        present: true,
        stagePercent: 100,
        effectiveSeconds: 60,
        targetSeconds: 60,
        variant: "gold",
        rewardCreatureId: "leaf-fox",
        revealState: "none",
        completed: true,
      },
      sceneId: "forest",
      sessionSeed: "durable",
    });
    expect(store.getHabitat("default", "forest").residents).toHaveLength(1);

    store.enterEphemeralMode({ seedProgress: "empty" });
    expect(store.getHydrationStatus()).toBe("ephemeral");
    expect(store.getHabitat("default", "forest").residents).toHaveLength(0);

    await store.completeHatch({
      classId: "default",
      egg: {
        eggId: "egg_eph",
        kind: "hatch",
        present: true,
        stagePercent: 100,
        effectiveSeconds: 60,
        targetSeconds: 60,
        variant: "blue",
        rewardCreatureId: "cloud-bunny",
        revealState: "none",
        completed: true,
      },
      sceneId: "forest",
      sessionSeed: "eph",
    });
    expect(store.getHabitat("default", "forest").residents).toHaveLength(1);
    expect(store.getPersistStatus()).toBe("idle");

    // Durable IDB still has only the pre-ephemeral hatch.
    const durable = await idbGetProgressResult("default");
    expect(durable.ok && durable.found).toBe(true);
    if (durable.ok && durable.found) {
      expect(durable.progress.hatches.map((h) => h.eggId)).toEqual([
        "egg_durable",
      ]);
    }
  });

  it("deleteClass drains the write queue so in-flight puts cannot resurrect", async () => {
    const store = new ClassStore();
    store.loadFromLocalStorage();
    await store.hydrateProgress();
    const created = await store.createClass("Race Class");
    expect("id" in created).toBe(true);
    if ("error" in created) throw new Error(created.error);

    const savePromise = store.savePendingEgg({
      classId: created.id,
      sceneId: "forest",
      sessionSeed: "race",
      mode: "hatch",
      egg: {
        eggId: "egg_race",
        kind: "hatch",
        present: true,
        stagePercent: 0,
        effectiveSeconds: 0,
        targetSeconds: 60,
        variant: "gold",
        rewardCreatureId: "leaf-fox",
        revealState: "none",
        completed: false,
      },
    });
    const deletePromise = store.deleteClass(created.id);
    const [saved, deleted] = await Promise.all([savePromise, deletePromise]);
    expect(saved.ok).toBe(true);
    expect(deleted.ok).toBe(true);

    const gone = await idbGetProgressResult(created.id);
    expect(gone.ok && gone.found).toBe(false);
  });

  it("createClass / renameClass restore state when meta persist fails", async () => {
    const failingStorage: Storage = {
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
        throw new Error("meta write failed");
      },
    };
    const syncStore = new ClassStore();
    syncStore.setStorageForTests(failingStorage);
    const created = await syncStore.createClass("Boom");
    expect("error" in created).toBe(true);
    expect(syncStore.listClasses()).toHaveLength(1);

    const rename = syncStore.renameClass("default", "Renamed");
    expect(rename.ok).toBe(false);
    expect(syncStore.listClasses()[0]?.name).toBe("My Class");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

