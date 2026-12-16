"use client";

import { useState } from "react";
import type { ClassProfile } from "@/lib/types";
import { DEFAULT_CLASS_ID, SUGGESTED_CLASS_LIMIT } from "@/lib/types";
import styles from "./classroom.module.css";

interface ClassPanelProps {
  classes: ClassProfile[];
  activeClassId: string;
  sessionActive: boolean;
  onCreate: (name: string) => { ok: boolean; error?: string };
  onRename: (id: string, name: string) => boolean;
  onSwitch: (id: string) => { ok: boolean; error?: string };
  onDelete: (id: string) => { ok: boolean; error?: string };
}

export function ClassPanel({
  classes,
  activeClassId,
  sessionActive,
  onCreate,
  onRename,
  onSwitch,
  onDelete,
}: ClassPanelProps) {
  const [newName, setNewName] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div>
      <p className={styles.hint}>
        Classes are local only — no student names. Progress, eggs, codex, and
        habitat are isolated per class.
      </p>
      {sessionActive ? (
        <p className={styles.hint}>
          End or pause is required before switching classes so progress is not
          written to the wrong class.
        </p>
      ) : null}

      <ul className={styles.classList}>
        {classes.map((c) => (
          <li key={c.id} className={styles.classRow}>
            <div>
              <strong>{c.name}</strong>
              {c.id === activeClassId ? (
                <span className={styles.hint}> · active</span>
              ) : null}
            </div>
            <div className={styles.revealActions}>
              {c.id !== activeClassId ? (
                <button
                  type="button"
                  className={styles.btn}
                  disabled={sessionActive}
                  onClick={() => {
                    const result = onSwitch(c.id);
                    setMessage(
                      result.ok
                        ? `Switched to ${c.name}.`
                        : result.error ?? "Could not switch class.",
                    );
                  }}
                >
                  Switch
                </button>
              ) : null}
              <button
                type="button"
                className={styles.btn}
                onClick={() => {
                  setRenameId(c.id);
                  setRenameValue(c.name);
                  setDeleteId(null);
                }}
              >
                Rename
              </button>
              {c.id !== DEFAULT_CLASS_ID ? (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnDanger}`}
                  disabled={sessionActive && c.id === activeClassId}
                  onClick={() => {
                    setDeleteId(c.id);
                    setRenameId(null);
                  }}
                >
                  Delete
                </button>
              ) : null}
            </div>
            {renameId === c.id ? (
              <div className={styles.field}>
                <input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  aria-label="Rename class"
                />
                <div className={styles.revealActions}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    onClick={() => {
                      onRename(c.id, renameValue);
                      setRenameId(null);
                      setMessage("Class renamed.");
                    }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => setRenameId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
            {deleteId === c.id ? (
              <div className={styles.field}>
                <p className={styles.hint}>
                  Delete {c.name} and all of its progress? This cannot be undone.
                </p>
                <div className={styles.revealActions}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnDanger}`}
                    onClick={() => {
                      const result = onDelete(c.id);
                      setDeleteId(null);
                      setMessage(
                        result.ok
                          ? "Class deleted."
                          : result.error ?? "Could not delete class.",
                      );
                    }}
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => setDeleteId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <div className={styles.field}>
        <label htmlFor="new-class">New class</label>
        <input
          id="new-class"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Period 2"
          disabled={classes.length >= SUGGESTED_CLASS_LIMIT}
        />
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          disabled={classes.length >= SUGGESTED_CLASS_LIMIT}
          onClick={() => {
            const result = onCreate(newName);
            if (result.ok) {
              setNewName("");
              setMessage("Class created.");
            } else {
              setMessage(result.error ?? "Could not create class.");
            }
          }}
        >
          Create
        </button>
        <p className={styles.hint}>
          Suggested limit: {SUGGESTED_CLASS_LIMIT} classes.
        </p>
      </div>

      {message ? <p className={styles.hint}>{message}</p> : null}
    </div>
  );
}
