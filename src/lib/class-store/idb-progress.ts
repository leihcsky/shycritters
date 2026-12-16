/**
 * IndexedDB persistence for ClassProgress — single source of truth for
 * progress blobs. Settings / class list remain in localStorage.
 * On first open, migrates legacy localStorage progress keys then removes them.
 */

import type { ClassProgress } from "@/lib/types/class";
import { migrateClassProgress } from "./progress";
import { STORAGE_KEYS } from "./storage-keys";

const DB_NAME = "shycritters.progress.v1";
const DB_VERSION = 1;
const STORE = "classProgress";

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
    req.onerror = () => reject(req.error ?? new Error("idb open failed"));
  });
}

export async function idbGetProgress(
  classId: string,
): Promise<ClassProgress | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(classId);
      req.onsuccess = () => {
        const raw = req.result;
        resolve(raw ? migrateClassProgress(classId, raw) : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function idbPutProgress(
  progress: ClassProgress,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(progress);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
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
): Promise<{ ok: boolean; error?: string }> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(classId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "idb delete failed",
    };
  }
}

/** One-time migrate localStorage progress → IndexedDB, then clear LS keys. */
export async function migrateProgressFromLocalStorage(
  classIds: string[],
): Promise<void> {
  if (typeof localStorage === "undefined") return;
  for (const classId of classIds) {
    const key = STORAGE_KEYS.progressPrefix + classId;
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const existing = await idbGetProgress(classId);
      if (!existing || (existing.hatches.length === 0 && !existing.pendingEgg)) {
        const migrated = migrateClassProgress(classId, JSON.parse(raw));
        await idbPutProgress(migrated);
      }
      localStorage.removeItem(key);
    } catch {
      // Leave LS key if migration fails — sync path can still read it.
    }
  }
}
