"use client";

/**
 * rAF-driven creature layer — locomotion via transforms, body motion via CSS.
 * Avoids re-rendering the React tree every frame.
 */

import { useEffect, useRef } from "react";
import type { FeedbackMode } from "@/lib/types/creatures";
import {
  CreatureBehaviorEngine,
  type ActorRenderState,
  type ActorSpawn,
} from "@/lib/scene-renderer/behavior";
import styles from "./classroom.module.css";

const BASE_WIDTH_VW = 9.5;

function motionClass(motion: ActorRenderState["bodyMotion"]): string {
  switch (motion) {
    case "walk":
      return styles.motionWalk;
    case "hop":
      return styles.motionHop;
    case "bob":
      return styles.motionBob;
    case "fly":
      return styles.motionFly;
    default:
      return styles.motionIdle;
  }
}

export interface LivingCreaturesProps {
  spawns: ActorSpawn[];
  seed: string;
  reducedMotion: boolean;
  feedbackMode: FeedbackMode;
  loud: boolean;
  maxVisible: number;
  /** Pause locomotion (e.g. session paused) but keep last poses */
  paused?: boolean;
}

export function LivingCreatures({
  spawns,
  seed,
  reducedMotion,
  feedbackMode,
  loud,
  maxVisible,
  paused = false,
}: LivingCreaturesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CreatureBehaviorEngine | null>(null);
  const nodeMapRef = useRef(new Map<string, HTMLDivElement>());
  const lastTsRef = useRef<number | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  if (!engineRef.current) {
    engineRef.current = new CreatureBehaviorEngine();
  }

  // Sync actors when spawn list identity/contents change.
  useEffect(() => {
    const engine = engineRef.current!;
    engine.setSeed(seed);
    engine.configure({ reducedMotion, feedbackMode, loud, maxVisible });
    engine.sync(spawns);
    // Immediate paint so first frame isn't empty.
    applyDom(engine.snapshot(), nodeMapRef.current, rootRef.current);
  }, [spawns, seed, reducedMotion, feedbackMode, loud, maxVisible]);

  useEffect(() => {
    const engine = engineRef.current!;
    let raf = 0;
    const loop = (ts: number) => {
      const last = lastTsRef.current;
      lastTsRef.current = ts;
      const dt = last == null ? 0.016 : Math.min(0.05, (ts - last) / 1000);
      engine.configure({
        reducedMotion,
        feedbackMode,
        loud,
        maxVisible,
      });
      const states = pausedRef.current
        ? engine.snapshot()
        : engine.tick(dt);
      applyDom(states, nodeMapRef.current, rootRef.current);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(raf);
      lastTsRef.current = null;
    };
  }, [reducedMotion, feedbackMode, loud, maxVisible]);

  return (
    <div
      ref={rootRef}
      className={`${styles.livingLayer} ${paused ? styles.livingPaused : ""}`}
      aria-hidden={false}
      data-living-creatures="true"
      data-paused={paused ? "true" : "false"}
    />
  );
}

function applyDom(
  states: ActorRenderState[],
  nodeMap: Map<string, HTMLDivElement>,
  root: HTMLDivElement | null,
): void {
  if (!root) return;
  const seen = new Set<string>();

  for (const actor of states) {
    seen.add(actor.id);
    let node = nodeMap.get(actor.id);
    if (!node) {
      node = document.createElement("div");
      node.dataset.actorId = actor.id;
      const shadow = document.createElement("span");
      shadow.className = styles.creatureShadow;
      shadow.setAttribute("aria-hidden", "true");
      const badge = document.createElement("span");
      badge.className = styles.placeholderBadge;
      badge.hidden = true;
      badge.textContent = "DEV";
      const flip = document.createElement("div");
      flip.className = styles.creatureFlip;
      const img = document.createElement("img");
      img.className = styles.creatureImg;
      img.alt = actor.name;
      img.draggable = false;
      flip.appendChild(img);
      node.appendChild(shadow);
      node.appendChild(badge);
      node.appendChild(flip);
      root.appendChild(node);
      nodeMap.set(actor.id, node);
    }

    const img = node.querySelector("img");
    if (img && actor.spriteUrl && img.getAttribute("src") !== actor.spriteUrl) {
      img.src = actor.spriteUrl;
      img.alt = actor.name;
    }
    const badge = node.querySelector(`.${styles.placeholderBadge}`) as
      | HTMLSpanElement
      | null;
    if (badge) badge.hidden = !actor.placeholder;

    const width = `clamp(${56 * actor.scale}px, ${BASE_WIDTH_VW * actor.scale}vw, ${140 * actor.scale}px)`;
    node.style.left = `${actor.x * 100}%`;
    node.style.top = `${actor.y * 100}%`;
    node.style.zIndex = String(actor.zIndex);
    node.style.width = width;
    node.style.setProperty("--anchor-y", String(actor.groundAnchorY));

    // Contact shadow: softer when hopping, scaled with body size.
    const shadowScale = Math.max(0.35, 1 - actor.hopLift * 0.55);
    const shadowOpacity = Math.max(0.22, 0.68 - actor.hopLift * 0.4);
    node.style.setProperty("--shadow-scale", shadowScale.toFixed(3));
    node.style.setProperty("--shadow-opacity", shadowOpacity.toFixed(3));
    node.style.setProperty(
      "--shadow-width",
      (0.85 + actor.scale * 0.2).toFixed(3),
    );
    node.dataset.air = actor.air ? "true" : "false";

    const classes = [
      styles.creature,
      styles.livingCreature,
      actor.layer === "resident" ? styles.resident : "",
      motionClass(actor.bodyMotion),
      actor.hidden ? styles.creatureHidden : "",
      actor.motionPaused ? styles.creaturePaused : "",
      actor.resting ? styles.creatureResting : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (node.className !== classes) node.className = classes;

    const flip = node.querySelector(`.${styles.creatureFlip}`) as HTMLElement | null;
    if (flip) {
      flip.style.transform = `scaleX(${actor.facing})`;
    }
  }

  for (const [id, node] of nodeMap) {
    if (!seen.has(id)) {
      node.remove();
      nodeMap.delete(id);
    }
  }
}
