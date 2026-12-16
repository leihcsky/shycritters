"use client";

import type {
  AssetQuality,
  EggProgress,
  SceneManifest,
  SessionCreatureInstance,
} from "@/lib/types";
import styles from "./classroom.module.css";

export interface ViewportResident {
  residentId: string;
  name: string;
  spriteUrl: string;
  x: number;
  y: number;
  facing: 1 | -1;
  motion: SessionCreatureInstance["motion"];
  /** Noise feedback — visual only; never removes the resident */
  hidden?: boolean;
  resting?: boolean;
  motionPaused?: boolean;
  placeholder?: boolean;
}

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
  /** Temporary session discoveries — independent from permanent residents */
  creatures: Array<
    SessionCreatureInstance & {
      name: string;
      spriteUrl: string;
      placeholder: boolean;
      quality?: AssetQuality;
    }
  >;
  residents?: ViewportResident[];
  decor?: ViewportDecor[];
  egg?: {
    progress: EggProgress;
    spriteUrl: string;
    placeholder?: boolean;
  } | null;
  reducedMotion: boolean;
  habitatFullyGrown?: boolean;
}

function motionClass(motion: SessionCreatureInstance["motion"]): string {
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

function eggStageClass(stagePercent: number): string {
  if (stagePercent >= 100) return styles.eggStage100;
  if (stagePercent >= 80) return styles.eggStage80;
  if (stagePercent >= 50) return styles.eggStage50;
  if (stagePercent >= 20) return styles.eggStage20;
  return styles.eggStage0;
}

export function SceneViewport({
  scene,
  creatures,
  residents = [],
  decor = [],
  egg,
  reducedMotion,
  habitatFullyGrown = false,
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

      {residents.map((resident) => {
        const classes = [
          styles.creature,
          styles.resident,
          motionClass(resident.motion),
          resident.hidden ? styles.creatureHidden : "",
          resident.motionPaused || reducedMotion ? styles.creaturePaused : "",
          resident.resting ? styles.creatureResting : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div
            key={`resident-${resident.residentId}`}
            className={classes}
            style={{
              left: `${resident.x * 100}%`,
              top: `${resident.y * 100}%`,
            }}
            title={`${resident.name} (habitat resident)`}
          >
            {resident.placeholder ? (
              <span className={styles.placeholderBadge}>DEV</span>
            ) : null}
            <div style={{ transform: `scaleX(${resident.facing})` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.creatureImg}
                src={resident.spriteUrl}
                alt={resident.name}
                draggable={false}
              />
            </div>
          </div>
        );
      })}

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

      {creatures.map((creature) => {
        const classes = [
          styles.creature,
          motionClass(creature.motion),
          creature.hidden ? styles.creatureHidden : "",
          creature.motionPaused || reducedMotion ? styles.creaturePaused : "",
          creature.resting ? styles.creatureResting : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div
            key={creature.instanceId}
            className={classes}
            style={{
              left: `${creature.x * 100}%`,
              top: `${creature.y * 100}%`,
            }}
          >
            {creature.placeholder ? (
              <span className={styles.placeholderBadge}>DEV</span>
            ) : null}
            <div style={{ transform: `scaleX(${creature.facing})` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.creatureImg}
                src={creature.spriteUrl}
                alt={creature.name}
                draggable={false}
              />
            </div>
          </div>
        );
      })}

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
