"use client";

import type { SceneManifest, SessionCreatureInstance } from "@/lib/types";
import styles from "./classroom.module.css";

interface SceneViewportProps {
  scene: SceneManifest;
  creatures: Array<
    SessionCreatureInstance & { name: string; spriteUrl: string; placeholder: boolean }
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
            left: "32%",
            top: "78%",
            zIndex: occluder.zIndex,
          }}
          draggable={false}
        />
      ))}
    </div>
  );
}
