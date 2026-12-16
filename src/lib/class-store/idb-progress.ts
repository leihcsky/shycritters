/**
 * IndexedDB persistence for ClassProgress — single source of truth for
 * progress blobs. Settings / class list remain in localStorage.
 */

import type { ClassProgress } from "@/lib/types/class";
import { migrateClassProgress } from "./progress";
import { STORAGE_KEYS } from "./storage-keys";

const DB_NAME = "shycritters.progress.v1";
const DB_VERSION = 1;
const STORE = "classProgress";

export type IdbiGetResult =
  | { ok: true; found: true; progress: ClassProgress }
  | { ok: true; found: false; progress: null }
  | { ok: false; error: string };

export type IdbiWriteResult = { ok: boolean; error?: string };

export type MigrationReport = {
  migrated: string[];
  skippedNewerIdb: string[];
  failed: Array<{ classId: string; error: string }>;
  /** LS keys removed only after a successful IDB put in this run */
  clearedLocal: string[];
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "classId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("idb open failed"));
    req.onblocked = () =>
      reject(new Error("idb open blocked"));
  });
}

async function withDb<T>(fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await openDb();
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}

function runTransaction<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  exec: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    let requestResult: T | undefined;
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    try {
      const req = exec(store);
      if (req) {
        req.onsuccess = () => {
          requestResult = req.result;
        };
        req.onerror = () => {
          reject(req.error ?? new Error("idb request failed"));
        };
      }
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve(requestResult);
    tx.onabort = () =>
      reject(tx.error ?? new Error("idb transaction aborted"));
    tx.onerror = () =>
      reject(tx.error ?? new Error("idb transaction error"));
  });
}

/** Distinguish missing record vs read/open failure. */
export async function idbGetProgressResult(
  classId: string,
): Promise<IdbiGetResult> {
  try {
    const raw = await withDb((db) =>
      runTransaction<ClassProgress | undefined>(db, "readonly", (store) =>
        store.get(classId),
      ),
    );
    if (raw == null) {
      return { ok: true, found: false, progress: null };
    }
    return {
      ok: true,
      found: true,
      progress: migrateClassProgress(classId, raw),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "idb read failed",
    };
  }
}

/** @deprecated prefer idbGetProgressResult — null conflates missing and error */
export async function idbGetProgress(
  classId: string,
): Promise<ClassProgress | null> {
  const result = await idbGetProgressResult(classId);
  if (!result.ok) return null;
  return result.progress;
}

export async function idbPutProgress(
  progress: ClassProgress,
): Promise<IdbiWriteResult> {
  try {
    await withDb(async (db) => {
      await runTransaction(db, "readwrite", (store) => {
        store.put(progress);
      });
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "idb save failed",
    };
  }
}

export async function idbDeleteProgress(
  classId: string,
): Promise<IdbiWriteResult> {
  try {
    await withDb(async (db) => {
      await runTransaction(db, "readwrite", (store) => {
        store.delete(classId);
      });
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "idb delete failed",
    };
  }
}

function progressRicher(a: ClassProgress, b: ClassProgress): boolean {
  if ((a.revision ?? 0) !== (b.revision ?? 0)) {
    return (a.revision ?? 0) > (b.revision ?? 0);
  }
  if (a.hatches.length !== b.hatches.length) {
    return a.hatches.length > b.hatches.length;
  }
  if (Boolean(a.pendingEgg) !== Boolean(b.pendingEgg)) {
    return Boolean(a.pendingEgg);
  }
  const aRes = a.habitats.reduce((n, h) => n + h.residents.length, 0);
  const bRes = b.habitats.reduce((n, h) => n + h.residents.length, 0);
  return aRes > bRes;
}

/**
 * Migrate localStorage progress → IndexedDB.
 * Deletes an LS key only after a successful IDB put in this run.
 * Never overwrites a richer/newer IDB record with older LS data.
 */
export async function migrateProgressFromLocalStorage(
  classIds: string[],
): Promise<MigrationReport> {
  const report: MigrationReport = {
    migrated: [],
    skippedNewerIdb: [],
    failed: [],
    clearedLocal: [],
  };
  if (typeof localStorage === "undefined") return report;

  for (const classId of classIds) {
    const key = STORAGE_KEYS.progressPrefix + classId;
    const raw = localStorage.getItem(key);
    if (!raw) continue;

    let lsProgress: ClassProgress;
    try {
      lsProgress = migrateClassProgress(classId, JSON.parse(raw));
    } catch (err) {
      report.failed.push({
        classId,
        error: err instanceof Error ? err.message : "corrupt localStorage",
      });
      continue;
    }

    const idbResult = await idbGetProgressResult(classId);
    if (!idbResult.ok) {
      report.failed.push({ classId, error: idbResult.error });
      continue;
    }

    let toWrite: ClassProgress;
    if (!idbResult.found) {
      toWrite = lsProgress;
    } else if (progressRicher(idbResult.progress, lsProgress)) {
      // Keep IDB; rewrite same snapshot so we can safely clear LS after put ok.
      toWrite = idbResult.progress;
      report.skippedNewerIdb.push(classId);
    } else {
      toWrite = lsProgress;
    }

    const put = await idbPutProgress(toWrite);
    if (!put.ok) {
      report.failed.push({
        classId,
        error: put.error ?? "idb put failed during migration",
      });
      continue;
    }

    try {
      localStorage.removeItem(key);
      report.clearedLocal.push(classId);
      if (!report.skippedNewerIdb.includes(classId)) {
        report.migrated.push(classId);
      }
    } catch (err) {
      report.failed.push({
        classId,
        error:
          err instanceof Error
            ? `idb ok but LS clear failed: ${err.message}`
            : "idb ok but LS clear failed",
      });
    }
  }

  return report;
}
