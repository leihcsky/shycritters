"use client";

import styles from "./classroom.module.css";

interface FloatingPanelProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function FloatingPanel({
  title,
  open,
  onClose,
  children,
}: FloatingPanelProps) {
  if (!open) return null;

  return (
    <aside
      className={`${styles.panel} ${styles.panelRight}`}
      role="dialog"
      aria-modal="false"
      aria-label={title}
    >
      <button
        type="button"
        className={`${styles.btn} ${styles.panelClose}`}
        onClick={onClose}
        aria-label={`Close ${title}`}
      >
        Close
      </button>
      <h2 className={styles.panelTitle}>{title}</h2>
      {children}
    </aside>
  );
}
