"use client";

import type { ReactNode } from "react";
import type {
  AssetQuality,
  EggProgress,
  SceneManifest,
} from "@/lib/types";
import styles from "./classroom.module.css";

export interface ViewportDecor {
  id: string;
  url: string;
  x: number;
  y: number;
  zIndex: number;
  name: string;
}

interface SceneViewportProps {
  scene: SceneManifest;
  decor?: ViewportDecor[];
  egg?: {
    progress: EggProgress;
    spriteUrl: string;
    placeholder?: boolean;
  } | null;
  reducedMotion: boolean;
  habitatFullyGrown?: boolean;
  /** Living creature layer (rAF behavior engine) */
  children?: ReactNode;
}

function eggStageClass(stagePercent: number): string {
  if (stagePercent >= 100) return styles.eggStage100;
  if (stagePercent >= 80) return styles.eggStage80;
  if (stagePercent >= 50) return styles.eggStage50;
  if (stagePercent >= 20) return styles.eggStage20;
  return styles.eggStage0;
}

export function SceneViewport({
  scene,
  decor = [],
  egg,
  reducedMotion,
  habitatFullyGrown = false,
  children,
}: SceneViewportProps) {
  return (
    <div className={styles.viewport} aria-label={`${scene.displayName} scene`}>
      <div
        className={styles.sceneLayer}
        style={{
          backgroundImage: `url(${scene.background.url})`,
          animationPlayState: reducedMotion ? "paused" : "running",
        }}
        role="img"
        aria-label={
          scene.background.placeholder
            ? "DEV PLACEHOLDER forest background"
            : scene.displayName
        }
      />
      <div className={styles.sceneTint} />

      {decor.map((item) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`decor-${item.id}`}
          className={styles.habitatDecor}
          src={item.url}
          alt={item.name}
          style={{
            left: `${item.x * 100}%`,
            top: `${item.y * 100}%`,
            zIndex: item.zIndex,
          }}
          draggable={false}
        />
      ))}

      {children}

      {egg?.progress.present ? (
        <div
          className={[
            styles.egg,
            eggStageClass(egg.progress.stagePercent),
            reducedMotion ? styles.eggPaused : "",
            egg.progress.completed ? styles.eggHatched : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ left: "50%", top: "68%" }}
          aria-label={`Mysterious egg ${egg.progress.stagePercent}%`}
        >
          {egg.placeholder ? (
            <span className={styles.placeholderBadge}>DEV</span>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.eggImg}
            src={egg.spriteUrl}
            alt=""
            draggable={false}
          />
          <div className={styles.eggProgress} aria-hidden>
            {egg.progress.stagePercent}%
          </div>
        </div>
      ) : null}

      {scene.occluders.map((occluder) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={occluder.id}
          className={styles.occluder}
          src={occluder.url}
          alt=""
          style={{
            left: `${(occluder.x ?? 0.32) * 100}%`,
            top: `${(occluder.y ?? 0.78) * 100}%`,
            zIndex: occluder.zIndex,
            width: "clamp(64px, 9vw, 128px)",
          }}
          draggable={false}
        />
      ))}

      {habitatFullyGrown ? (
        <div className={styles.habitatGrownBadge} role="status">
          Habitat fully grown
        </div>
      ) : null}
    </div>
  );
}

/** Kept for type consumers that still import ViewportResident */
export interface ViewportResident {
  residentId: string;
  name: string;
  spriteUrl: string;
  x: number;
  y: number;
  facing: 1 | -1;
  motion: "walk" | "hop" | "bob" | "fly" | "idle";
  hidden?: boolean;
  resting?: boolean;
  motionPaused?: boolean;
  placeholder?: boolean;
  quality?: AssetQuality;
}
