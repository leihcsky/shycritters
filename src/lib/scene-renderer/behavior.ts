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
  /** Ground contact shadow (flyers omit). */
  air: boolean;
  /** 0–1 hop lift for shadow squash. */
  hopLift: number;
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
  /** Resume locomotion kind after a turn completes. */
  resumeBehavior: BehaviorKind | null;
  /** Stable slot for zone distribution. */
  slotIndex: number;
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
const SOFT_SEP_DIST = 0.078;
const SOFT_SEP_STRENGTH = 0.07;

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

function isAirZone(zone: ActivityZone): boolean {
  return zone === "mid-air" || zone === "high-air" || zone === "low-air";
}

function avoidPond(x: number, y: number, zone: ActivityZone): { x: number; y: number } {
  if (isAirZone(zone)) {
    return { x, y };
  }
  const inPond =
    x >= POND_AVOID.x &&
    x <= POND_AVOID.x + POND_AVOID.w &&
    y >= POND_AVOID.y &&
    y <= POND_AVOID.y + POND_AVOID.h;
  if (!inPond) return { x, y };
  // Push toward nearest horizontal shore — keep Y stable to avoid teleports.
  const mid = POND_AVOID.x + POND_AVOID.w / 2;
  return {
    x: x < mid ? POND_AVOID.x - 0.02 : POND_AVOID.x + POND_AVOID.w + 0.02,
    y,
  };
}

function pathCrossesPond(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  zone: ActivityZone,
): boolean {
  if (isAirZone(zone)) return false;
  // Sample a few points along the segment.
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const x = lerp(x0, x1, t);
    const y = lerp(y0, y1, t);
    if (
      x >= POND_AVOID.x &&
      x <= POND_AVOID.x + POND_AVOID.w &&
      y >= POND_AVOID.y &&
      y <= POND_AVOID.y + POND_AVOID.h
    ) {
      return true;
    }
  }
  return false;
}

export function pickPointInZone(
  zone: ActivityZone,
  seed: string,
  salt: string,
  slotIndex = 0,
): { x: number; y: number } {
  const rect = zoneRect(zone);
  // Golden-ratio scattering keeps destinations spread even with many actors.
  const gx = (slotIndex * 0.6180339887 + hash01(`${seed}:${salt}:gx`)) % 1;
  const gy = (slotIndex * 0.3819660113 + hash01(`${seed}:${salt}:gy`)) % 1;
  const jitterX = (hash01(`${seed}:${salt}:x`) - 0.5) * 0.04;
  const jitterY = (hash01(`${seed}:${salt}:y`) - 0.5) * 0.035;
  let x = rect.x + 0.06 + gx * (rect.width - 0.12) + jitterX;
  let y = rect.y + 0.1 + gy * (rect.height - 0.2) + jitterY;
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

function locomotionFor(movement: MovementType): BehaviorKind {
  if (movement === "fly") return "fly";
  if (movement === "hop" || movement === "short-hop") return "hop";
  return "walk";
}

function minDistToOthers(
  x: number,
  y: number,
  selfId: string,
  others: InternalActor[],
): number {
  let min = Infinity;
  for (const o of others) {
    if (o.id === selfId) continue;
    const d = Math.hypot(o.x - x, (o.y - y) * 1.15);
    if (d < min) min = d;
  }
  return min;
}

function pickNextBehavior(
  actor: InternalActor,
  now: number,
  seed: string,
  peers: InternalActor[],
): void {
  const [idleMin, idleMax] = actor.def.idleDurationRange;
  const roll = hash01(`${seed}:${actor.id}:${Math.floor(now)}`);
  const movement = actor.def.movementType;

  if (roll < 0.22) {
    actor.behavior = "observe";
    actor.resumeBehavior = null;
    actor.behaviorUntil = now + randRange(seed, `${actor.id}:obs`, idleMin, idleMax);
    return;
  }
  if (roll < 0.32) {
    actor.behavior = "idle";
    actor.resumeBehavior = null;
    actor.behaviorUntil = now + randRange(seed, `${actor.id}:idle`, idleMin * 0.6, idleMax * 0.8);
    return;
  }
  if (roll < 0.4) {
    actor.behavior = "turn";
    actor.facing = actor.facing === 1 ? -1 : 1;
    actor.resumeBehavior = null;
    actor.behaviorUntil = now + 0.35;
    return;
  }

  // Prefer destinations that stay distributed and don't cross the pond abruptly.
  let dest = pickPointInZone(
    actor.def.activityZone,
    seed,
    `${actor.id}:dest:${Math.floor(now * 10)}`,
    actor.slotIndex,
  );
  let bestScore = minDistToOthers(dest.x, dest.y, actor.id, peers);
  for (let attempt = 1; attempt <= 5; attempt++) {
    const candidate = pickPointInZone(
      actor.def.activityZone,
      seed,
      `${actor.id}:dest:${Math.floor(now * 10)}:${attempt}`,
      actor.slotIndex + attempt * 2,
    );
    if (pathCrossesPond(actor.x, actor.y, candidate.x, candidate.y, actor.def.activityZone)) {
      continue;
    }
    const score = minDistToOthers(candidate.x, candidate.y, actor.id, peers);
    if (score > bestScore) {
      bestScore = score;
      dest = candidate;
    }
    if (score >= SOFT_SEP_DIST * 1.4) break;
  }
  // Same-side pond preference if still crossing.
  if (pathCrossesPond(actor.x, actor.y, dest.x, dest.y, actor.def.activityZone)) {
    const mid = POND_AVOID.x + POND_AVOID.w / 2;
    const sameSide = actor.x < mid;
    dest = {
      x: sameSide
        ? clamp(dest.x, 0.05, POND_AVOID.x - 0.03)
        : clamp(dest.x, POND_AVOID.x + POND_AVOID.w + 0.03, 0.95),
      y: dest.y,
    };
    dest = avoidPond(dest.x, dest.y, actor.def.activityZone);
  }

  actor.targetX = dest.x;
  actor.targetY = dest.y;
  const [spdMin, spdMax] = actor.def.movementSpeedRange;
  actor.speed = randRange(seed, `${actor.id}:spd:${now}`, spdMin, spdMax);

  actor.behavior = locomotionFor(movement);
  actor.resumeBehavior = null;
  if (actor.behavior === "hop") actor.hopPhase = 0;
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
    let nextSlot = this.actors.size;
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
      const slotIndex =
        Math.floor(hash01(`${this.seed}:${spawn.id}:slot`) * 15) || nextSlot;
      nextSlot += 1;
      const start =
        spawn.x != null && spawn.y != null
          ? avoidPond(spawn.x, spawn.y, spawn.def.activityZone)
          : pickPointInZone(
              spawn.def.activityZone,
              this.seed,
              `spawn:${spawn.id}`,
              slotIndex,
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
        resumeBehavior: null,
        slotIndex,
        layer: spawn.layer,
        spriteUrl: spawn.spriteUrl,
        placeholder: spawn.placeholder,
      };
      this.actors.set(spawn.id, actor);
      pickNextBehavior(actor, this.time + 0.01, this.seed, [...this.actors.values()]);
    }
  }

  tick(dtSec: number): ActorRenderState[] {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.time += dt;

    const list = [...this.actors.values()].slice(0, this.maxVisible);
    for (const actor of list) {
      this.tickActor(actor, dt, list);
    }
    this.softSeparate(list);
    return list.map((a) => this.toRender(a));
  }

  snapshot(): ActorRenderState[] {
    return [...this.actors.values()]
      .slice(0, this.maxVisible)
      .map((a) => this.toRender(a));
  }

  private softSeparate(list: InternalActor[]): void {
    if (this.loud || this.reducedMotion) return;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]!;
        const b = list[j]!;
        // Only soft-separate within similar bands (ground vs air).
        const aAir = isAirZone(a.def.activityZone);
        const bAir = isAirZone(b.def.activityZone);
        if (aAir !== bAir) continue;
        const dx = a.x - b.x;
        const dy = (a.y - b.y) * 1.2;
        const d = Math.hypot(dx, dy);
        if (d >= SOFT_SEP_DIST || d < 1e-5) continue;
        const push = ((SOFT_SEP_DIST - d) / SOFT_SEP_DIST) * SOFT_SEP_STRENGTH;
        const nx = dx / d;
        const ny = dy / d;
        a.x = clamp(a.x + nx * push, 0.04, 0.96);
        a.y = clamp(a.y + ny * push * 0.85, 0.08, 0.94);
        b.x = clamp(b.x - nx * push, 0.04, 0.96);
        b.y = clamp(b.y - ny * push * 0.85, 0.08, 0.94);
        const sa = avoidPond(a.x, a.y, a.def.activityZone);
        const sb = avoidPond(b.x, b.y, b.def.activityZone);
        a.x = sa.x;
        a.y = sa.y;
        b.x = sb.x;
        b.y = sb.y;
      }
    }
  }

  private tickActor(
    actor: InternalActor,
    dt: number,
    peers: InternalActor[],
  ): void {
    if (this.loud) {
      if (this.feedbackMode === "shy") {
        actor.behavior = "hide";
        actor.resumeBehavior = null;
        return;
      }
      if (this.feedbackMode === "sleepy") {
        actor.behavior = "rest";
        actor.resumeBehavior = null;
        return;
      }
      // gentle — pause locomotion
      return;
    }

    if (actor.behavior === "hide" || actor.behavior === "rest") {
      // Recovered from loud — resume natural cycle.
      actor.behavior = "idle";
      actor.resumeBehavior = null;
      actor.behaviorUntil = this.time + 0.6;
    }

    if (this.reducedMotion) {
      actor.behavior = "idle";
      actor.resumeBehavior = null;
      return;
    }

    if (this.time >= actor.behaviorUntil) {
      if (actor.behavior === "turn") {
        // Continue toward existing target after facing change.
        const resume =
          actor.resumeBehavior ?? locomotionFor(actor.def.movementType);
        actor.behavior = resume;
        actor.resumeBehavior = null;
        if (actor.behavior === "hop") actor.hopPhase = 0;
        actor.behaviorUntil = this.time + 6;
      } else if (
        actor.behavior === "walk" ||
        actor.behavior === "hop" ||
        actor.behavior === "fly"
      ) {
        actor.behavior = "observe";
        actor.resumeBehavior = null;
        actor.behaviorUntil =
          this.time +
          randRange(
            this.seed,
            `${actor.id}:after`,
            actor.def.idleDurationRange[0] * 0.5,
            actor.def.idleDurationRange[1] * 0.7,
          );
      } else {
        pickNextBehavior(actor, this.time, this.seed, peers);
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
        actor.resumeBehavior = actor.behavior;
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
    let nx = lerp(actor.x, actor.targetX, t);
    let ny = lerp(actor.y, actor.targetY, t);

    // If the step would enter the pond, slide along shore instead of flipping sides.
    if (pathCrossesPond(actor.x, actor.y, nx, ny, actor.def.activityZone)) {
      const mid = POND_AVOID.x + POND_AVOID.w / 2;
      const shoreX =
        actor.x < mid ? POND_AVOID.x - 0.02 : POND_AVOID.x + POND_AVOID.w + 0.02;
      nx = lerp(actor.x, shoreX, Math.min(1, step / Math.abs(shoreX - actor.x || 0.01)));
      ny = actor.y;
      // Retarget to same side so we don't keep lunging across.
      if (pathCrossesPond(actor.x, actor.y, actor.targetX, actor.targetY, actor.def.activityZone)) {
        actor.targetX =
          actor.x < mid
            ? Math.min(actor.targetX, POND_AVOID.x - 0.04)
            : Math.max(actor.targetX, POND_AVOID.x + POND_AVOID.w + 0.04);
      }
    }

    const safe = avoidPond(nx, ny, actor.def.activityZone);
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

    const hopLift =
      actor.behavior === "hop"
        ? Math.max(0, Math.sin(actor.hopPhase * Math.PI))
        : 0;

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
      air: isAirZone(actor.def.activityZone) || actor.def.movementType === "fly",
      hopLift,
    };
  }
}

/** Production soft cap for meadow on-screen actors (cumulative discoveries are separate). */
export const DEFAULT_MAX_VISIBLE_ACTORS = 40;

/** Dev density presets for ?phase4a=dN fixtures */
export const DENSITY_PRESETS = [5, 10, 20, 40, 60] as const;

export function zoneBoundsForTests(): typeof FOREST_ZONE_LAYOUT {
  return FOREST_ZONE_LAYOUT;
}
