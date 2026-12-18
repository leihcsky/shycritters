"use client";

/**
 * Full-viewport meadow canvas. The engine owns the frame loop;
 * this component only pushes props across and never setStates per frame.
 */

import { useEffect, useRef } from "react";
import type { FeedbackMode } from "@/lib/types/creatures";
import {
  MEADOW_VIEW_HEIGHT,
  MEADOW_VIEW_WIDTH,
  createMeadowEngine,
  speciesIndexForCreatureId,
  type MeadowEngine,
  type MeadowFeedback,
  type MeadowInstance,
} from "@/lib/meadow-engine";
import styles from "./classroom.module.css";

export interface MeadowSceneInstance {
  creatureId: string;
  instanceId: string;
}

export interface MeadowSceneProps {
  paused?: boolean;
  feedbackMode: FeedbackMode;
  loud: boolean;
  reducedMotion: boolean;
  instances: readonly MeadowSceneInstance[];
  maxVisible?: number;
  /** Called about once a second with rolling paint FPS. */
  onFps?: (fps: number) => void;
}

function engineFeedback(loud: boolean, mode: FeedbackMode): MeadowFeedback {
  if (!loud) return "calm";
  if (mode === "gentle") return "gentle";
  if (mode === "sleepy") return "sleepy";
  return "noise";
}

function toEngineInstances(instances: readonly MeadowSceneInstance[]): MeadowInstance[] {
  const mapped: MeadowInstance[] = [];
  for (const inst of instances) {
    const speciesIndex = speciesIndexForCreatureId(inst.creatureId);
    if (speciesIndex < 0) continue;
    mapped.push({
      speciesIndex,
      instanceId: inst.instanceId,
      entering: true,
    });
  }
  return mapped;
}

function instanceKey(instances: readonly MeadowSceneInstance[]): string {
  return instances.map((inst) => `${inst.instanceId}\0${inst.creatureId}`).join("\n");
}

export function MeadowScene({
  paused = false,
  feedbackMode,
  loud,
  reducedMotion,
  instances,
  maxVisible,
  onFps,
}: MeadowSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MeadowEngine | null>(null);
  const propsRef = useRef({
    paused,
    feedbackMode,
    loud,
    reducedMotion,
    instances,
    maxVisible,
    onFps,
  });
  propsRef.current = {
    paused,
    feedbackMode,
    loud,
    reducedMotion,
    instances,
    maxVisible,
    onFps,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createMeadowEngine(canvas, {
      reducedMotion,
      maxVisible,
    });
    engineRef.current = engine;
    let alive = true;
    const apply = () => {
      const latest = propsRef.current;
      engine.setReducedMotion(latest.reducedMotion);
      engine.setPaused(latest.paused);
      engine.setFeedback(engineFeedback(latest.loud, latest.feedbackMode));
      engine.setMaxVisible(latest.maxVisible ?? 40);
      engine.syncInstances(toEngineInstances(latest.instances));
    };
    engine
      .start()
      .then(() => {
        if (!alive) return;
        apply();
      })
      .catch(() => undefined);
    const fpsTimer = window.setInterval(() => {
      const latest = propsRef.current;
      const stats = engine.getStats();
      if (stats.fps > 0) latest.onFps?.(stats.fps);
      canvas.dataset.fps = stats.fps > 0 ? stats.fps.toFixed(1) : "";
      canvas.dataset.drawn = String(stats.visible);
    }, 1000);
    return () => {
      alive = false;
      window.clearInterval(fpsTimer);
      engine.stop();
      if (engineRef.current === engine) engineRef.current = null;
    };
    // The engine lives for the canvas mount. Later prop changes use the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rosterKey = instanceKey(instances);
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setReducedMotion(reducedMotion);
    engine.setPaused(paused);
    engine.setFeedback(engineFeedback(loud, feedbackMode));
    engine.setMaxVisible(maxVisible ?? 40);
    engine.syncInstances(toEngineInstances(propsRef.current.instances));
  }, [paused, feedbackMode, loud, reducedMotion, rosterKey, maxVisible]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.meadowCanvas}
      width={MEADOW_VIEW_WIDTH}
      height={MEADOW_VIEW_HEIGHT}
      aria-label="Whispering meadow"
      data-testid="meadow-canvas"
      data-instance-count={instances.length}
      data-max-visible={maxVisible ?? 40}
    />
  );
}
