"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import styles from "./classroom.module.css";

export type TooltipPlacement = "top" | "bottom" | "auto";

interface HudTooltipProps {
  label: string;
  /** Preferred placement; auto flips by available space. */
  placement?: TooltipPlacement;
  /** When false, tooltip is forced closed (e.g. HUD auto-hidden). */
  enabled?: boolean;
  children: ReactNode;
  className?: string;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  /** Extra aria-label override (defaults to label). */
  ariaLabel?: string;
}

type Coords = { left: number; top: number; placement: "top" | "bottom" };

function resolvePlacement(
  preferred: TooltipPlacement,
  rect: DOMRect,
  tipH: number,
): "top" | "bottom" {
  const gap = 8;
  const spaceAbove = rect.top;
  const spaceBelow = window.innerHeight - rect.bottom;
  if (preferred === "top") {
    return spaceAbove >= tipH + gap || spaceAbove >= spaceBelow ? "top" : "bottom";
  }
  if (preferred === "bottom") {
    return spaceBelow >= tipH + gap || spaceBelow >= spaceAbove
      ? "bottom"
      : "top";
  }
  // auto: prefer whichever has more room, bias by button vertical half
  const mid = rect.top + rect.height / 2;
  if (mid < window.innerHeight * 0.45) return "bottom";
  if (mid > window.innerHeight * 0.55) return "top";
  return spaceBelow >= spaceAbove ? "bottom" : "top";
}

export function HudTooltipButton({
  label,
  placement = "auto",
  enabled = true,
  children,
  className = "",
  primary,
  danger,
  disabled,
  onClick,
  ariaLabel,
}: HudTooltipProps) {
  const tipId = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);

  const measure = useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const tipH = tipRef.current?.offsetHeight ?? 28;
    const tipW = Math.max(tipRef.current?.offsetWidth ?? 80, 48);
    const place = resolvePlacement(placement, rect, tipH);
    const gap = 8;
    const viewW =
      window.visualViewport?.width ?? document.documentElement.clientWidth;
    let left = rect.left + rect.width / 2 - tipW / 2;
    left = Math.min(Math.max(8, left), Math.max(8, viewW - tipW - 8));
    let top =
      place === "top" ? rect.top - tipH - gap : rect.bottom + gap;
    top = Math.min(
      Math.max(8, top),
      (window.visualViewport?.height ?? window.innerHeight) - tipH - 8,
    );
    setCoords({ left, top, placement: place });
  }, [placement]);

  useLayoutEffect(() => {
    if (!open || !enabled) {
      setCoords(null);
      return;
    }
    measure();
    const onScroll = () => measure();
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, enabled, measure, label]);

  const show = () => {
    if (!enabled || disabled) return;
    setOpen(true);
  };
  const hide = () => setOpen(false);

  const tip =
    mounted && open && enabled && coords
      ? createPortal(
          <span
            ref={tipRef}
            id={tipId}
            role="tooltip"
            className={`${styles.hudTooltipPortal} ${
              coords.placement === "top"
                ? styles.hudTooltipAbove
                : styles.hudTooltipBelow
            }`}
            style={{ left: coords.left, top: coords.top }}
          >
            {label}
          </span>,
          document.body,
        )
      : mounted && open && enabled
        ? createPortal(
            <span
              ref={tipRef}
              id={tipId}
              role="tooltip"
              className={styles.hudTooltipPortal}
              style={{
                position: "fixed",
                left: -9999,
                top: -9999,
                opacity: 0,
              }}
            >
              {label}
            </span>,
            document.body,
          )
        : null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`${styles.hudBtn} ${primary ? styles.hudBtnPrimary : ""} ${
          danger ? styles.hudBtnDanger : ""
        } ${className}`}
        onClick={onClick}
        aria-label={ariaLabel ?? label}
        aria-describedby={open ? tipId : undefined}
        disabled={disabled}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onPointerDown={() => {
          // Touch: briefly show; blur/leave will clear.
          show();
        }}
      >
        {children}
      </button>
      {tip}
    </>
  );
}
