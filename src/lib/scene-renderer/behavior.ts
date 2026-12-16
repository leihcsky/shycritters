/**
 * Creature Behavior Engine — locomotion (position) decoupled from body CSS loops.
 * Designed for rAF + DOM transforms; does not require React re-renders each frame.
 */

import type { ActivityZone } from "@/lib/types/assets";
import type {
  CreatureDefinition,
  FeedbackMode,
  MovementType,
} from "@/lib/types/creatures";
import { FOREST_ZONE_LAYOUT, zoneFor } from "./layout";

export type BehaviorKind =
  | "idle"
  | "observe"
  | "walk"
  | "hop"
  | "fly"
  | "turn"
  | "hide"
  | "rest";

export interface ActorSpawn {
  id: string;
  creatureId: string;
  def: CreatureDefinition;
  /** Optional starting position (normalized). */
  x?: number;
  y?: number;
  /** Stable individual scale variance (±). */
  scaleJitter?: number;
  layer: "resident" | "discovery";
  spriteUrl?: string;
  placeholder?: boolean;
}

export interface ActorRenderState {
  id: string;
  creatureId: string;
  name: string;
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  zIndex: number;
  behavior: BehaviorKind;
  bodyMotion: "walk" | "hop" | "bob" | "fly" | "idle";
  hidden: boolean;
  resting: boolean;
  motionPaused: boolean;
  layer: "resident" | "discovery";
  groundAnchorY: number;
  spriteUrl?: string;
  placeholder?: boolean;
}

interface InternalActor {
  id: string;
  creatureId: string;
  name: string;
  def: CreatureDefinition;
  x: number;
  y: number;
  facing: 1 | -1;
  targetX: number;
  targetY: number;
  speed: number;
  scale: number;
  behavior: BehaviorKind;
  behaviorUntil: number;
  hopPhase: number;
  layer: "resident" | "discovery";
  spriteUrl?: string;
  placeholder?: boolean;
}

export interface BehaviorEngineOptions {
  reducedMotion?: boolean;
  feedbackMode?: FeedbackMode;
  loud?: boolean;
  /** Soft max actors actually simulated/drawn */
  maxVisible?: number;
}

const POND_AVOID = { x: 0.38, y: 0.58, w: 0.24, h: 0.16 };

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash01(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function randRange(seed: string, salt: string, min: number, max: number): number {
  return min + hash01(`${seed}:${salt}`) * (max - min);
}

function zoneRect(zone: ActivityZone) {
  return zoneFor(zone);
}

function avoidPond(x: number, y: number, zone: ActivityZone): { x: number; y: number } {
  if (zone === "mid-air" || zone === "high-air" || zone === "low-air") {
    return { x, y };
  }
  const inPond =
    x >= POND_AVOID.x &&
    x <= POND_AVOID.x + POND_AVOID.w &&
    y >= POND_AVOID.y &&
    y <= POND_AVOID.y + POND_AVOID.h;
  if (!inPond) return { x, y };
  // Push toward nearest horizontal shore.
  const mid = POND_AVOID.x + POND_AVOID.w / 2;
  return {
    x: x < mid ? POND_AVOID.x - 0.02 : POND_AVOID.x + POND_AVOID.w + 0.02,
    y,
  };
}

function pickPointInZone(
  zone: ActivityZone,
  seed: string,
  salt: string,
  slotIndex = 0,
): { x: number; y: number } {
  const rect = zoneRect(zone);
  const cols = 5;
  const rows = 3;
  const col = slotIndex % cols;
  const row = Math.floor(slotIndex / cols) % rows;
  const jitterX = (hash01(`${seed}:${salt}:x`) - 0.5) * 0.06;
  const jitterY = (hash01(`${seed}:${salt}:y`) - 0.5) * 0.05;
  let x =
    rect.x +
    0.08 +
    ((col + 0.5) / cols) * (rect.width - 0.16) +
    jitterX;
  let y =
    rect.y +
    0.12 +
    ((row + 0.5) / rows) * (rect.height - 0.24) +
    jitterY;
  ({ x, y } = avoidPond(x, y, zone));
  return {
    x: clamp(x, rect.x + 0.04, rect.x + rect.width - 0.04),
    y: clamp(y, rect.y + 0.08, rect.y + rect.height - 0.08),
  };
}

function depthScale(y: number): number {
  // Far (smaller y) → smaller; near ground → larger.
  return lerp(0.72, 1.18, clamp((y - 0.15) / 0.75, 0, 1));
}

function zFromY(y: number, layer: "resident" | "discovery"): number {
  const base = Math.round(10 + y * 80);
  return layer === "discovery" ? base + 2 : base;
}

function bodyMotionFor(
  movement: MovementType,
  behavior: BehaviorKind,
): ActorRenderState["bodyMotion"] {
  if (behavior === "idle" || behavior === "observe" || behavior === "turn") {
    return "idle";
  }
  if (behavior === "rest") return "idle";
  switch (movement) {
    case "fly":
      return "fly";
    case "hop":
    case "short-hop":
      return "hop";
    case "ground-walk":
    case "slow-walk":
      return "walk";
    default:
      return "idle";
  }
}

function pickNextBehavior(
  actor: InternalActor,
  now: number,
  seed: string,
): void {
  const [idleMin, idleMax] = actor.def.idleDurationRange;
  const roll = hash01(`${seed}:${actor.id}:${Math.floor(now)}`);
  const movement = actor.def.movementType;

  if (roll < 0.22) {
    actor.behavior = "observe";
    actor.behaviorUntil = now + randRange(seed, `${actor.id}:obs`, idleMin, idleMax);
    return;
  }
  if (roll < 0.32) {
    actor.behavior = "idle";
    actor.behaviorUntil = now + randRange(seed, `${actor.id}:idle`, idleMin * 0.6, idleMax * 0.8);
    return;
  }
  if (roll < 0.4) {
    actor.behavior = "turn";
    actor.facing = actor.facing === 1 ? -1 : 1;
    actor.behaviorUntil = now + 0.35;
    return;
  }

  const dest = pickPointInZone(
    actor.def.activityZone,
    seed,
    `${actor.id}:dest:${Math.floor(now * 10)}`,
  );
  actor.targetX = dest.x;
  actor.targetY = dest.y;
  const [spdMin, spdMax] = actor.def.movementSpeedRange;
  actor.speed = randRange(seed, `${actor.id}:spd:${now}`, spdMin, spdMax);

  if (movement === "fly") {
    actor.behavior = "fly";
  } else if (movement === "hop" || movement === "short-hop") {
    actor.behavior = "hop";
    actor.hopPhase = 0;
  } else {
    actor.behavior = "walk";
  }
  actor.behaviorUntil = now + 8;
}

export class CreatureBehaviorEngine {
  private actors = new Map<string, InternalActor>();
  private seed = "world";
  private time = 0;
  private reducedMotion = false;
  private feedbackMode: FeedbackMode = "shy";
  private loud = false;
  private maxVisible = 24;

  setSeed(seed: string): void {
    this.seed = seed;
  }

  configure(opts: BehaviorEngineOptions): void {
    if (opts.reducedMotion != null) this.reducedMotion = opts.reducedMotion;
    if (opts.feedbackMode != null) this.feedbackMode = opts.feedbackMode;
    if (opts.loud != null) this.loud = opts.loud;
    if (opts.maxVisible != null) this.maxVisible = opts.maxVisible;
  }

  /** Sync actor set (add/remove). Preserves motion state for existing ids. */
  sync(spawns: ActorSpawn[]): void {
    const keep = new Set(spawns.map((s) => s.id));
    for (const id of [...this.actors.keys()]) {
      if (!keep.has(id)) this.actors.delete(id);
    }
    for (const spawn of spawns) {
      if (this.actors.has(spawn.id)) {
        const existing = this.actors.get(spawn.id)!;
        existing.spriteUrl = spawn.spriteUrl;
        existing.placeholder = spawn.placeholder;
        existing.name = spawn.def.name;
        continue;
      }
      const jitter =
        spawn.scaleJitter ??
        (hash01(`${this.seed}:${spawn.id}:scale`) - 0.5) * 0.08;
      const start =
        spawn.x != null && spawn.y != null
          ? avoidPond(spawn.x, spawn.y, spawn.def.activityZone)
          : pickPointInZone(
              spawn.def.activityZone,
              this.seed,
              `spawn:${spawn.id}`,
              this.actors.size,
            );
      const [spdMin, spdMax] = spawn.def.movementSpeedRange;
      const actor: InternalActor = {
        id: spawn.id,
        creatureId: spawn.creatureId,
        name: spawn.def.name,
        def: spawn.def,
        x: start.x,
        y: start.y,
        facing: hash01(`${spawn.id}:face`) > 0.5 ? 1 : -1,
        targetX: start.x,
        targetY: start.y,
        speed: randRange(this.seed, `${spawn.id}:spd0`, spdMin, spdMax),
        scale: spawn.def.baseScale * (1 + jitter),
        behavior: "idle",
        behaviorUntil: this.time + randRange(this.seed, `${spawn.id}:t0`, 0.4, 2.2),
        hopPhase: 0,
        layer: spawn.layer,
        spriteUrl: spawn.spriteUrl,
        placeholder: spawn.placeholder,
      };
      this.actors.set(spawn.id, actor);
      pickNextBehavior(actor, this.time + 0.01, this.seed);
    }
  }

  tick(dtSec: number): ActorRenderState[] {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.time += dt;

    const list = [...this.actors.values()].slice(0, this.maxVisible);
    for (const actor of list) {
      this.tickActor(actor, dt);
    }
    return list.map((a) => this.toRender(a));
  }

  snapshot(): ActorRenderState[] {
    return [...this.actors.values()]
      .slice(0, this.maxVisible)
      .map((a) => this.toRender(a));
  }

  private tickActor(actor: InternalActor, dt: number): void {
    if (this.loud) {
      if (this.feedbackMode === "shy") {
        actor.behavior = "hide";
        return;
      }
      if (this.feedbackMode === "sleepy") {
        actor.behavior = "rest";
        return;
      }
      // gentle — pause locomotion
      return;
    }

    if (actor.behavior === "hide" || actor.behavior === "rest") {
      // Recovered from loud — resume natural cycle.
      actor.behavior = "idle";
      actor.behaviorUntil = this.time + 0.6;
    }

    if (this.reducedMotion) {
      actor.behavior = "idle";
      return;
    }

    if (this.time >= actor.behaviorUntil) {
      if (
        actor.behavior === "walk" ||
        actor.behavior === "hop" ||
        actor.behavior === "fly"
      ) {
        // Arrived or timed out → observe briefly
        actor.behavior = "observe";
        actor.behaviorUntil =
          this.time +
          randRange(
            this.seed,
            `${actor.id}:after`,
            actor.def.idleDurationRange[0] * 0.5,
            actor.def.idleDurationRange[1] * 0.7,
          );
      } else {
        pickNextBehavior(actor, this.time, this.seed);
      }
    }

    if (actor.behavior === "turn") {
      return;
    }

    if (
      actor.behavior !== "walk" &&
      actor.behavior !== "hop" &&
      actor.behavior !== "fly"
    ) {
      return;
    }

    const dx = actor.targetX - actor.x;
    const dy = actor.targetY - actor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.008) {
      actor.behaviorUntil = this.time;
      return;
    }

    if (Math.abs(dx) > 0.002) {
      const nextFacing: 1 | -1 = dx >= 0 ? 1 : -1;
      if (nextFacing !== actor.facing && actor.behavior !== "hop") {
        actor.behavior = "turn";
        actor.facing = nextFacing;
        actor.behaviorUntil = this.time + 0.28;
        return;
      }
      actor.facing = nextFacing;
    }

    let step = actor.speed * dt;
    if (actor.behavior === "hop") {
      actor.hopPhase += dt * 2.4;
      // Move in bursts matching hop cadence
      step *= 0.35 + 0.65 * Math.max(0, Math.sin(actor.hopPhase * Math.PI));
    }
    if (actor.def.movementType === "short-hop") {
      step *= 0.85;
    }

    const t = Math.min(1, step / dist);
    actor.x = lerp(actor.x, actor.targetX, t);
    actor.y = lerp(actor.y, actor.targetY, t);
    const safe = avoidPond(actor.x, actor.y, actor.def.activityZone);
    actor.x = safe.x;
    actor.y = safe.y;
  }

  private toRender(actor: InternalActor): ActorRenderState {
    const loud = this.loud;
    const hidden = loud && this.feedbackMode === "shy";
    const resting = loud && this.feedbackMode === "sleepy";
    const motionPaused =
      this.reducedMotion ||
      (loud && this.feedbackMode === "gentle") ||
      actor.behavior === "observe" ||
      actor.behavior === "idle" ||
      actor.behavior === "turn";

    const scale = actor.scale * depthScale(actor.y);
    let behavior: BehaviorKind = actor.behavior;
    if (hidden) behavior = "hide";
    else if (resting) behavior = "rest";

    return {
      id: actor.id,
      creatureId: actor.creatureId,
      name: actor.name,
      x: actor.x,
      y: actor.y,
      facing: actor.facing,
      scale,
      zIndex: zFromY(actor.y, actor.layer),
      behavior,
      bodyMotion: bodyMotionFor(actor.def.movementType, behavior),
      hidden,
      resting,
      motionPaused,
      layer: actor.layer,
      groundAnchorY: actor.def.groundAnchor.y,
      spriteUrl: actor.spriteUrl,
      placeholder: actor.placeholder,
    };
  }
}

/** Production soft cap — raised from Phase 4A's 8 after density review. */
export const DEFAULT_MAX_VISIBLE_ACTORS = 16;

/** Dev density presets for ?phase4a=dN fixtures */
export const DENSITY_PRESETS = [5, 10, 20, 40, 60] as const;

export function zoneBoundsForTests(): typeof FOREST_ZONE_LAYOUT {
  return FOREST_ZONE_LAYOUT;
}
