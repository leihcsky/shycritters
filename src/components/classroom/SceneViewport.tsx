"use client";

import type { AssetQuality, SceneManifest, SessionCreatureInstance } from "@/lib/types";
import styles from "./classroom.module.css";

interface SceneViewportProps {
  scene: SceneManifest;
  creatures: Array<
    SessionCreatureInstance & {
      name: string;
      spriteUrl: string;
      placeholder: boolean;
      quality?: AssetQuality;
    }
  >;
  reducedMotion: boolean;
}

export function SceneViewport({
  scene,
  creatures,
  reducedMotion,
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

      {creatures.map((creature) => (
        <div
          key={creature.instanceId}
          className={`${styles.creature} ${creature.hidden ? styles.creatureHidden : ""}`}
          style={{
            left: `${creature.x * 100}%`,
            top: `${creature.y * 100}%`,
            animationPlayState: reducedMotion ? "paused" : "running",
          }}
        >
          {creature.placeholder ? (
            <span className={styles.placeholderBadge}>DEV</span>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={creature.spriteUrl} alt={creature.name} draggable={false} />
        </div>
      ))}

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
    </div>
  );
}
