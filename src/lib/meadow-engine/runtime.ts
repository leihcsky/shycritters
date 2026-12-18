/**
 * Phase 4A.5 meadow runtime.
 *
 * Drawing is ported from public/phase-4a4/meadow.js.
 * Herd placement, roam, refuge, and depth-sorted paint are ported from
 * public/phase-4a4/lab.js. Demo page controls (calm/loud buttons, shuffle,
 * density) are not part of this module.
 */

import {
  SPECIES_ART_IDS,
  isFixedHabitatSpecies,
} from "./species";

export const MEADOW_VIEW_WIDTH = 1600;
export const MEADOW_VIEW_HEIGHT = 900;

const DEFAULT_ART_BASE = "/phase-4a4/art";
const DEFAULT_MAX_VISIBLE = 40;

const pi = Math.PI;
const { sin, cos, abs } = Math;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const random = (min: number, max: number) => min + Math.random() * (max - min);

export type MeadowFeedback = "calm" | "noise" | "gentle" | "sleepy";

export interface MeadowEngineOptions {
  /** Directory containing `<artId>.webp`. Default `/phase-4a4/art`. */
  artBaseUrl?: string;
  reducedMotion?: boolean;
  /** Cap on actors kept from syncInstances. Default 40. */
  maxVisible?: number;
}

export interface MeadowInstance {
  speciesIndex: number;
  instanceId: string;
  /** When false, a new actor appears in place. Otherwise it enters from a refuge. */
  entering?: boolean;
}

export interface MeadowStats {
  /** Actors still kept (not marked leaving). */
  visible: number;
  /** Actors created since start(), including ones that have already left. */
  totalSpawned: number;
  /** Rolling paint FPS over the last ~1s window. */
  fps: number;
}

export interface MeadowEngine {
  start(): Promise<void>;
  stop(): void;
  setPaused(paused: boolean): void;
  setReducedMotion(on: boolean): void;
  /**
   * Classroom feedback for the herd.
   * `noise` hides (shy), `gentle` freezes locomotion, `sleepy` rests on a
   * slower clock, `calm` recovers from a hide.
   */
  setFeedback(mode: MeadowFeedback): void;
  /** Applied the next time syncInstances runs. */
  setMaxVisible(max: number): void;
  syncInstances(instances: readonly MeadowInstance[]): void;
  clearHerd(): void;
  getStats(): MeadowStats;
}

interface MeadowActor {
  instanceId: string;
  id: string;
  i: number;
  x: number;
  y: number;
  home: number;
  hy: number;
  k: number;
  base: number;
  delay: number;
  duration: number;
  r: number;
  left: number;
  right: number;
  step: number;
  p: number;
  dir: number;
  clock: number;
  phase: number;
  pos: number;
  foot: number;
  motion: number;
  bearWeight?: number;
  alert: number;
  stride: number;
  wait: number;
  speed: number;
  target: number;
  hold: number;
  free: boolean;
  leaving: boolean;
  /** Armed by the staggered loud queue — shows ! then flees. */
  fleeArmed: boolean;
  fleeArmedAt: number;
}

interface SpeciesProto {
  id: string;
  x: number;
  y: number;
  home: number;
  k: number;
  base: number;
  delay: number;
  duration: number;
  i: number;
  dir: number;
}

interface Placement {
  x: number;
  y: number;
  left: number;
  right: number;
  k: number;
  r: number;
}

type StrideSpec = [number, number, number, Array<[number, number]>];

const STRIDE_SPECS: Record<string, StrideSpec> = {
  moss_moose: [
    199,
    55,
    155,
    [
      [53, 270],
      [78, 269],
      [158, 270],
      [179, 270],
    ],
  ],
  woodland_wolf: [
    165,
    133,
    219,
    [
      [134, 195],
      [162, 190],
      [226, 195],
      [249, 192],
    ],
  ],
  raccoon: [
    159,
    87,
    178,
    [
      [91, 183],
      [124, 179],
      [178, 183],
      [204, 179],
    ],
  ],
  badger: [
    151,
    92,
    180,
    [
      [92, 177],
      [122, 172],
      [187, 176],
      [211, 171],
    ],
  ],
};

/** Collision half-widths from lab.js, one per species index. */
const WIDTHS = [
  108, 89, 50, 90, 60, 51, 82, 73, 66, 57, 49, 29, 65, 43, 44, 41, 34, 32,
];

/** Foot lines: [laneY, minX, maxX]. Pond, rocks, and bushes stay clear. */
const FIELD: Array<[number, number, number]> = [
  [502, 274, 1560],
  [586, 44, 874],
  [668, 300, 927],
  [753, 310, 518],
  [756, 766, 1300],
  [828, 254, 525],
  [824, 772, 1328],
  [541, 1200, 1550],
];

const SKY: Array<[number, number, number]> = [
  [182, 150, 1160],
  [279, 175, 1530],
  [359, 370, 1480],
];

const SCENERY_IDS = ["bear_walk", "meadow", "rock", "flowers", "reeds", "bush"];

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached) return cached;
  const pending = (async () => {
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  })();
  imageCache.set(url, pending);
  pending.catch(() => {
    if (imageCache.get(url) === pending) imageCache.delete(url);
  });
  return pending;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function normalizeMax(max: number | undefined): number {
  if (max == null || !Number.isFinite(max)) return DEFAULT_MAX_VISIBLE;
  return Math.max(0, Math.floor(max));
}

/**
 * Draw-cap helper: keep the newest unique instances so hatch/discovery
 * rewards stay on stage. Session lists and resident data are not mutated.
 */
export function latestVisibleMeadowInstances<T extends { instanceId: string }>(
  instances: readonly T[],
  maxVisible: number,
): T[] {
  const seen = new Set<string>();
  const incoming: T[] = [];
  for (const inst of instances) {
    if (seen.has(inst.instanceId)) continue;
    seen.add(inst.instanceId);
    incoming.push(inst);
  }
  const cap = Math.max(0, Math.floor(maxVisible));
  const start = Math.max(0, incoming.length - cap);
  return incoming.slice(start);
}

function isAirSpecies(index: number): boolean {
  return index === 5 || index === 10 || index === 11;
}

function habitatGroup(index: number): number {
  if (isAirSpecies(index)) return 1;
  if (isFixedHabitatSpecies(index)) return 2;
  return 0;
}

// Lateral sequence: hind, same-side fore, opposite hind, opposite fore.
// Distance is measured in unscaled sprite pixels. The support paw cancels
// body travel exactly, including slow starts and variable frame durations.
const bearCycle = 156;
const support = 0.62;

function pawAt(phase: number, fore: boolean, far: boolean): {
  x: number;
  y: number;
  lift: number;
  roll: number;
  stance: boolean;
} {
  const u = (phase + 2 - (far ? 0.5 : 0) - (fore ? 0.19 : 0)) % 1;
  const q = clamp((u - support) / (1 - support));
  const lift = sin(pi * q) ** 2;
  const advance = bearCycle * (support / 2 - u + ease(q));
  return {
    x: (fore ? 205 : 52) + advance,
    y: (far ? 169 : 175) - lift * (fore ? 28 : 24),
    lift,
    roll: lift * (0.19 + 0.37 * cos(pi * q)),
    stance: u <= support,
  };
}

function stepMotion(a: MeadowActor, old: number, dt: number): void {
  const i = a.i;
  const dx = a.pos - old;
  if (abs(dx) > 0.002 && i !== 2 && i !== 10 && i !== 16) a.dir = Math.sign(dx);
  if (i === 6) {
    a.stride = bearCycle / 2;
    a.motion = abs(dx) > 0.001 ? 1 : 0;
    a.bearWeight =
      (a.bearWeight || 0) + (a.motion - (a.bearWeight || 0)) * clamp(dt * 12);
    a.step = (a.step + abs(dx) / (a.k * bearCycle)) % 1;
    return;
  }
  a.stride =
    i === 7
      ? 41
      : i === 14
        ? 17
        : i >= 8
          ? 24
          : i === 0
            ? 77
            : i === 1
              ? 41
              : i === 4
                ? 133
                : 55;
  a.step += abs(dx) / (a.k * a.stride * (i === 4 ? 1 : 2));
  a.motion = clamp(abs(dx) / Math.max(0.001, dt) / 28);
}

type EarlyRow = [string, number, number, number, number, number, number, number];
type ResidentRow = [string, number, number, number, number, number, number, number, number];

const EARLY: EarlyRow[] = [
  ["firefly_deer", 415, 532, -160, 0.88, 275, 1.0, 3.35],
  ["moss_dragon", 784, 576, 1010, 0.75, 185, 0.84, 1.7],
  ["pond_frog", 1290, 674, 1220, 0.47, 164, 0.25, 0.72],
  ["leaf_fox", 487, 729, 135, 0.83, 177, 0.61, 2.22],
  ["cloud_bunny", 964, 792, 1480, 0.64, 185, 0.15, 2.05],
  ["sky_chirper", 885, 291, 1740, 0.51, 199, 0.35, 2.9],
];

const EARLY_K = [0.78, 0.8, 0.88, 0.8, 0.81, 0.88];

const RESIDENTS: ResidentRow[] = [
  ["forest_bear", 206, 623, -115, 0.49, 175, 1.43, 3.0, 113],
  ["moss_moose", 1118, 508, 1740, 0.57, 272, 1.66, 3.25, 83],
  ["woodland_wolf", 1454, 551, 1710, 0.52, 195, 0.93, 1.8, 44],
  ["raccoon", 488, 615, 186, 0.48, 184, 1.36, 2.4, 77],
  ["forest_owl", 255, 225, -105, 0.4, 198, 1.42, 2.78, 103],
  ["butterfly", 1353, 321, 1625, 0.3, 164, 0.04, 1.75, 91],
  ["badger", 1219, 773, 1457, 0.46, 177, 1.18, 1.76, 46],
  ["squirrel", 341, 810, -80, 0.425, 189, 0.46, 2.1, 0],
  ["hedgehog", 770, 763, 623, 0.39, 162, 1.53, 2.14, 21],
  ["chipmunk", 830, 673, 1020, 0.4, 170, 0.3, 1.62, 63],
  ["mushroom_sprite", 469, 798, 625, 0.36, 205, 0.72, 1.8, 0],
  ["woodpecker", 153, 513, -73, 0.32, 205, 0.23, 1.83, 0],
];

function buildProtos(): SpeciesProto[] {
  const protos: SpeciesProto[] = [];
  EARLY.forEach((row, i) => {
    const [id, x, y, home, k, base, delay, duration] = row;
    if (SPECIES_ART_IDS[i] !== id) {
      throw new Error(`meadow species order mismatch at ${i}`);
    }
    protos.push({
      id,
      x,
      y,
      home,
      k: k * EARLY_K[i]!,
      base,
      delay,
      duration,
      i,
      dir: i === 1 || i === 4 ? -1 : 1,
    });
  });
  RESIDENTS.forEach((row, n) => {
    const i = n + 6;
    const [id, x, y, home, k, base, delay, duration] = row;
    if (SPECIES_ART_IDS[i] !== id) {
      throw new Error(`meadow species order mismatch at ${i}`);
    }
    protos.push({
      id,
      x,
      y,
      home,
      k,
      base,
      delay,
      duration,
      i,
      dir: n === 1 || n === 2 || n === 6 ? -1 : 1,
    });
  });
  return protos;
}

const PROTOS = buildProtos();

export function createMeadowEngine(
  canvas: HTMLCanvasElement,
  options: MeadowEngineOptions = {},
): MeadowEngine {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("meadow canvas has no 2d context");
  const c = context;

  const artBaseUrl = (options.artBaseUrl ?? DEFAULT_ART_BASE).replace(/\/$/, "");
  const art: Record<string, HTMLImageElement> = {};
  const cleanups: Array<() => void> = [];

  let herd: MeadowActor[] = [];
  let totalSpawned = 0;
  let t = 0;
  /** Scenery clock. Creature drawing keeps using `t`, which pauses during gentle. */
  let sceneT = 0;
  let changed = 0;
  let prev = 0;
  let paused = false;
  let reduced = options.reducedMotion ?? prefersReducedMotion();
  let feedback: MeadowFeedback = "calm";
  /** Draw-mode string read by the ported meadow cues (`noise` / `calm` / `recover`). */
  let mode = "calm";
  let maxVisible = normalizeMax(options.maxVisible);
  let artReady = false;
  let grove: HTMLCanvasElement | null = null;
  let raf = 0;
  let stopped = true;
  let fps = 0;
  let fpsFrames = 0;
  let fpsWindowStart = 0;
  let startToken = 0;
  let loadPromise: Promise<void> | null = null;
  let dirty = true;
  /** Seconds until the next calm animal is armed to flee while loud. */
  let nextFleeIn = 0;

  const count = 18;

  function artUrl(id: string): string {
    return `${artBaseUrl}/${id}.webp`;
  }

  function ensureBitmap(): void {
    if (canvas.width !== MEADOW_VIEW_WIDTH) canvas.width = MEADOW_VIEW_WIDTH;
    if (canvas.height !== MEADOW_VIEW_HEIGHT) canvas.height = MEADOW_VIEW_HEIGHT;
  }

  function ellipse(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    stroke = false,
  ): void {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, pi * 2);
    if (stroke) {
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function prop(id: string, x: number, y: number, w: number, lean = 0): void {
    const im = art[id];
    if (!im) return;
    const h = (w * im.height) / im.width;
    c.save();
    c.translate(x, y);
    c.rotate(lean);
    c.drawImage(im, -w / 2, -h, w, h);
    c.restore();
  }

  // Separate moving joints from the painted torso using local clipping paths.
  function part(
    im: HTMLImageElement,
    path: string | null,
    x = 0,
    y = 0,
    angle = 0,
    sx = 1,
    sy = 1,
  ): void {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(sx, sy);
    c.translate(-x, -y);
    if (path) c.clip(new Path2D(path));
    c.drawImage(im, 0, 0);
    c.restore();
  }

  function limb(
    x: number,
    y: number,
    kx: number,
    ky: number,
    fx: number,
    fy: number,
    w: number,
    color: string,
    tip: string,
  ): void {
    c.lineCap = "round";
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(kx, ky);
    c.stroke();
    c.lineWidth = w * 0.65;
    c.beginPath();
    c.moveTo(kx, ky);
    c.lineTo(fx, fy);
    c.stroke();
    c.lineWidth = w * 0.54;
    c.strokeStyle = tip;
    c.beginPath();
    c.moveTo(fx, fy);
    c.lineTo(fx + w * 0.37, fy + 1);
    c.stroke();
  }

  function quadruped(a: MeadowActor, im: HTMLImageElement, breath: number, alert: number): void {
    const deer = a.i === 0;
    const dragon = a.i === 1;
    const cycle = a.step * 2 * pi;
    const weight = a.motion;
    const legs = deer
      ? [
          [68, 188],
          [156, 197],
          [59, 185],
          [150, 193],
        ]
      : dragon
        ? [
            [134, 145],
            [208, 148],
            [118, 145],
            [189, 148],
          ]
        : [
            [134, 133],
            [223, 126],
            [116, 133],
            [205, 128],
          ];
    function pair(j: number): void {
      for (let l = j; l < j + 2; l++) {
        const leg = legs[l];
        if (!leg) continue;
        const [x, y] = leg;
        const hind = l % 2 === 0;
        const u = (a.step + (l === 1 || l === 2 ? 0.5 : 0)) % 1;
        const sweep = (u < 0.5 ? 0.5 - 2 * u : 2 * u - 1.5) * a.stride * weight;
        const lift = Math.max(0, -sin(u * 2 * pi)) * weight;
        const foot = x + sweep + (hind ? -8 : 5);
        const floor = a.base - 4 - lift * (deer ? 21 : 13);
        const tint = deer
          ? ["#b98150", "#dfa763"]
          : dragon
            ? ["#818c48", "#a6ae61"]
            : ["#ad5b2a", "#da7e37"];
        limb(
          x,
          y,
          (x + foot) / 2 + (hind ? -10 : 3) + lift * 8,
          (y + floor) / 2,
          foot,
          floor,
          deer ? 13 : 18,
          tint[j / 2] ?? tint[0]!,
          dragon ? "#757b3d" : "#805331",
        );
      }
    }
    pair(0);
    c.save();
    c.translate(0, -abs(sin(cycle)) * weight * 3 - breath);
    if (deer) {
      part(im, "M0 0H260V215L196 214L175 198L159 210L84 203L56 213L0 213Z");
      for (let n = 0; n < 4; n++) {
        ellipse(
          117 + n * 26,
          42 + sin(t + n * 2) * 13,
          2.4,
          2.4,
          "rgba(255,249,169," + (0.55 + 0.4 * sin(3 * t + n)) + ")",
        );
      }
    } else if (dragon) {
      part(
        im,
        "M0 95L113 98L166 117L198 73L217 10H320V159L217 159L185 165L158 161L110 162L94 200H0Z",
      );
      part(
        im,
        "M35 0H183L188 121L109 114L35 97Z",
        165,
        111,
        0.09 * sin(t * 3) + alert * 0.29,
      );
    } else {
      part(
        im,
        "M0 60H110L135 99L100 200H0Z",
        114,
        110,
        0.15 * sin(t * 2.4 + (a.phase || 0)) + 0.13 * alert,
      );
      part(im, "M102 0H320V151L230 150L194 141L137 149L100 145Z");
    }
    c.restore();
    pair(2);
  }

  // Each creature listens once after it is armed — then flees.
  function listen(a: MeadowActor, x: number, y: number): void {
    if (!a.fleeArmed || a.p > 0 || reduced) return;
    const u = (t - a.fleeArmedAt) / 0.9;
    if (u <= 0 || u >= 1) return;
    const level = ease(u * 6) * ease((1 - u) * 5);
    const size = level * (1 + 0.14 * sin(pi * clamp(u * 3)));
    c.save();
    c.translate(x, y - 5 * sin(pi * u));
    c.scale(size, size);
    c.rotate(0.13 * sin(pi * u * 2));
    c.fillStyle = "#fffcdf";
    c.strokeStyle = "#ae642e";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 19, 0, pi * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#b15120";
    c.beginPath();
    c.roundRect(-3.3, -12, 6.6, 15, 3);
    c.fill();
    ellipse(0, 9, 3.4, 3.4, "#b15120");
    // Paired leaves echo the meadow instead of an alarm light.
    c.rotate(-0.48);
    ellipse(6, -20, 8, 4, "#417747");
    c.rotate(0.93);
    ellipse(-6, -20, 7, 4, "#80a83c");
    c.restore();
  }

  function detail(a: MeadowActor, x: number, y: number): void {
    if (reduced) return;
    const { i, k, dir, p } = a;
    if (i === 2 && p > 0.56 && p < 0.99) {
      const u = (p - 0.56) / 0.43;
      for (let j = -3; j <= 3; j++) {
        if (!j) continue;
        ellipse(
          1220 + j * 19 * u,
          627 - (42 + 14 * cos(j * 2)) * 4 * u * (1 - u),
          3,
          5 * (1 - u) + 1,
          "#e0ffff",
        );
      }
    }
    if (mode === "noise" || p > 0) return;
    const cycle = (t + (a.phase || 0) - changed + (mode === "recover" ? 20 : 0)) % 32;
    c.save();
    c.translate(x + [68, 95, 0, 73, 54, 44][i]! * k * dir, y - (a.base - 32) * k);
    if (i === 1 && cycle > 2 && cycle < 3.1) {
      const u = (cycle - 2) / 1.1;
      c.globalAlpha = 0.87 * (1 - u);
      for (let j = 0; j < 5; j++) {
        ellipse(
          dir * (32 + u * 64 + cos(j * 4) * 13),
          16 - u * 43 + sin(j * 4) * 9,
          5 + 10 * u,
          5 + 10 * u,
          "#fff9dc",
        );
      }
    }
    if (i === 3 && cycle > 3.2 && cycle < 4.9) {
      const u = (cycle - 3.2) / 1.7;
      c.globalAlpha = sin(pi * u);
      c.translate(0, -12 - u * 41);
      c.fillStyle = "#ee805f";
      c.fill(new Path2D("M0 10C-30 -10 -7 -19 0 -9C7 -19 30 -10 0 10"));
    }
    if (i === 0 && t < 1.9) {
      c.globalAlpha = sin((pi * t) / 1.9);
      c.fillStyle = "#fffade";
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate(j * 22 - 22, -12 - 13 * sin(j + t));
        c.fill(new Path2D("M0 -12Q1 -1 8 0Q1 1 0 12Q-1 1 -8 0Q-1 -1 0 -12"));
        c.restore();
      }
    }
    c.restore();
  }

  function drawActor(a: MeadowActor): void {
    const { i, id, k, base, p } = a;
    const im = art[id];
    if (!im) return;
    const s = t + i * 1.72 + (a.phase || 0);
    const alert = a.alert;
    if (p >= 1) return;

    let x = a.pos;
    let y = a.y;
    let hop = 0;
    const breath = sin(s * 2.4) * 1.6;
    if (i === 5) y += 39 * sin(s * 0.88) - p * (a.free ? 46 : 128);
    if (i === 4) {
      const phase = (a.pos - 964) / 86;
      const local = phase - Math.floor(phase);
      const jump = clamp((local - 0.12) / 0.76);
      x += 86 * (jump - local) * a.motion;
      hop = 4 * jump * (1 - jump) * 49 * a.motion;
    }
    if (i === 2) {
      hop = sin(pi * clamp(p * 1.55)) * 75;
      y -= p * 50;
    }
    if (!a.free && i === 1) y += p * 34;
    if (!a.free && (i === 3 || i === 4)) y += p * 20;
    if (i !== 5 && i !== 2) {
      ellipse(
        x,
        y,
        k * im.width * 0.335 * (1 - hop / 155),
        k * 9,
        "rgba(73,79,30," + 0.21 * (1 - p) + ")",
      );
    }
    c.save();
    if (i === 2) {
      c.beginPath();
      c.rect(0, 0, 1600, 674 - 50 * p);
      c.clip();
    }
    detail(a, x, y - hop);
    listen(
      a,
      x + [72, 82, 0, 80, 55, 42][i]! * k * a.dir,
      y - hop - (base - 32) * k - 38,
    );
    c.translate(x, y - hop);
    c.scale(k * a.dir, k);
    if (!a.free && i === 1) c.scale(1, 1 - 0.34 * ease((p - 0.58) / 0.42));
    c.translate(-im.width / 2, -base);
    if (i === 2) {
      // Leave the sunning rock on the bank when the frog dives.
      c.translate(0, 150 * p ** 4);
      part(
        im,
        "M0 0H270V154L179 154L170 161H102L80 152H0Z",
        140,
        150,
        0,
        1 + breath * 0.012,
        1 + breath * 0.016 + alert * 0.07,
      );
    } else if (i === 4) {
      const stretch = hop / 49;
      c.translate(126, 185);
      c.scale(1 + stretch * 0.09, 1 - stretch * 0.07 + alert * 0.06 + breath * 0.007);
      c.translate(-126, -185);
      part(im, "M0 89L120 89L155 76L188 68L280 65V230H0Z");
      part(
        im,
        "M60 0H193L184 75L140 87L76 85Z",
        164,
        80,
        0.1 * sin(3 * s) + 0.48 * alert - stretch * 0.23,
      );
    } else if (i === 5) {
      const beat = sin(14 * s) * (0.62 + 0.38 * cos(2 * s));
      part(im, "M0 134L99 123L132 105L164 70L245 59V235H0Z");
      part(
        im,
        "M0 0H140L144 99L114 127L56 140L0 108Z",
        125,
        115,
        0.56 * beat,
        1,
        0.8 + 0.2 * cos(s * 14),
      );
    } else {
      c.translate(0, base);
      c.scale(1, 1 + alert * 0.035);
      c.translate(0, -base);
      quadruped(a, im, breath, alert);
      if (
        i === 0 &&
        mode !== "noise" &&
        !p &&
        t - changed > 15 &&
        a.motion === 0 &&
        !reduced &&
        a.clock % 12 > 3.2 &&
        a.clock % 12 < 4.12
      ) {
        ellipse(193, 98, 7.5, 7.5, "#dba064");
        c.strokeStyle = "#613d24";
        c.lineWidth = 2.7;
        c.stroke(new Path2D("M188 98Q193 104 198 98"));
      }
    }
    c.restore();
  }

  function stride(a: MeadowActor, im: HTMLImageElement): void {
    const spec = STRIDE_SPECS[a.id];
    if (!spec) return;
    const [cut, back, front, feet] = spec;
    const w = a.motion;
    // Rotate the original painted legs about their hip and shoulder.
    for (let j = 0; j < 4; j++) {
      const phase = 2 * pi * (a.step + (j === 0 || j === 3 ? 0 : 0.5));
      const start =
        j === 0 ? back - 21 : ((feet[j - 1]?.[0] ?? 0) + (feet[j]?.[0] ?? 0)) / 2;
      const end =
        j === 3 ? im.width : ((feet[j]?.[0] ?? 0) + (feet[j + 1]?.[0] ?? 0)) / 2;
      const pivot = j < 2 ? back : front;
      part(
        im,
        "M" + start + " " + (cut - 4) + "H" + end + "V310H" + start + "Z",
        pivot,
        cut - 4,
        -w * cos(phase) * (a.i === 7 ? 0.31 : 0.44),
        1,
        1 - 0.21 * w * Math.max(0, -sin(phase)),
      );
    }
    part(
      im,
      "M0 0H340V" + cut + "H" + (back - 21) + "V300H0Z",
      im.width / 2,
      cut,
      0,
      1,
      1 + 0.012 * sin(t * 2 + a.i) + a.alert * 0.045,
    );
  }

  // Join two rounded sections with their external tangents. Radius is measured
  // across the bone, so the leg retains its volume at every stride angle.
  function bearLeg(
    shape: Path2D,
    x: number,
    y: number,
    r: number,
    X: number,
    Y: number,
    R: number,
  ): void {
    const angle = Math.atan2(Y - y, X - x);
    const d = Math.hypot(X - x, Y - y);
    const half = Math.acos(Math.min(1, (r - R) / Math.max(0.001, d)));
    shape.moveTo(x + r * cos(angle + half), y + r * sin(angle + half));
    shape.arc(x, y, r, angle + half, angle + 2 * pi - half);
    shape.arc(X, Y, R, angle - half, angle + half);
    shape.closePath();
  }

  function walkBear(a: MeadowActor, im: HTMLImageElement): void {
    const phase = a.step % 1;
    const move = a.bearWeight || 0;
    const bob = move * 2.7 * cos(phase * 4 * pi);
    const pitch = 0.018 * move * sin(phase * 4 * pi) - 0.032 * a.alert;
    function limbPair(far: boolean): void {
      for (const fore of [false, true]) {
        const shape = new Path2D();
        const paw = pawAt(phase, fore, far);
        const base = far ? 169 : 175;
        const ankleX = paw.x + (fore ? 1 : -7) - 6 * paw.lift * move;
        const ankleY = base - 11 + (paw.y - base) * move;
        const hip = fore ? 204 : 56;
        const jointY = (fore ? 87 : 81) + bob + (hip - 134) * pitch;
        const reach = ankleX - hip;
        const kneeX = hip + 0.42 * reach + (fore ? -1 : 1) * (7 + 7 * paw.lift * move);
        const kneeY = jointY + 0.49 * (ankleY - jointY);
        const hockX = ankleX - 0.29 * reach + (fore ? 0 : -3);
        const hockY = ankleY - 17;
        bearLeg(shape, hip, jointY, fore ? 32 : 40, kneeX, kneeY, fore ? 22 : 26);
        bearLeg(shape, kneeX, kneeY, fore ? 22 : 26, hockX, hockY, 20);
        bearLeg(shape, hockX, hockY, 20, ankleX, ankleY - 5, 16);

        c.save();
        c.clip(shape);
        // Rotate the coat with each leg. Sample only solid torso pixels,
        // keeping the original brush marks at their painted scale.
        c.save();
        c.translate(hip, jointY);
        c.rotate(-Math.atan2(reach, ankleY - jointY));
        c.fillStyle = "#a6693b";
        c.fillRect(-110, -75, 220, 220);
        c.drawImage(im, 44, 22, 149, 83, -74, -34, 149, 83);
        c.scale(1, -1);
        c.drawImage(im, 44, 22, 149, 83, -74, -131, 149, 83);
        c.restore();
        c.translate(hip, jointY + 16);
        const shade = c.createLinearGradient(0, 0, 0, 62);
        shade.addColorStop(0, far ? "#351b0c61" : "#60260b00");
        shade.addColorStop(1, far ? "#32180c80" : "#60260b33");
        c.fillStyle = shade;
        c.fillRect(-185, -90, 395, 180);
        c.restore();
        c.save();
        c.translate(ankleX, ankleY);
        c.rotate(paw.roll * move);
        c.fillStyle = far ? "#754425" : "#95592f";
        c.fill(
          new Path2D("M-16 -3 Q-19 10 -8 11 L21 11 Q31 10 25 2 Q22 -3 13 -4 L7 -7Z"),
        );
        c.strokeStyle = far ? "#5a331c" : "#754020";
        c.lineWidth = 1.7;
        c.stroke(new Path2D("M13 5Q16 6 16 10M19 5Q22 6 22 9"));
        c.restore();
      }
    }
    limbPair(true);
    limbPair(false);
    // Render the uninterrupted original shoulder and hip over both leg roots.
    c.save();
    c.translate(134, 80 + bob);
    c.rotate(pitch);
    c.scale(1, 1 + 0.009 * sin(a.clock * 2));
    c.translate(-134, -80);
    part(
      im,
      "M0 0H320V89H253 Q219 107 187 119 C153 129 112 138 81 125 Q21 109 14 79 L0 79Z",
    );
    c.restore();
  }

  // Arc away from the trunk, skim across the meadow edge and brake before gripping bark.
  function flight(a: MeadowActor, im: HTMLImageElement): void {
    const p = a.p;
    const rise = ease(p / 0.56);
    const spread = ease(p / 0.16);
    const x = 151 - 236 * p;
    const y = 485 - 67 * rise + 18 * sin(pi * p * 2) + 7 * spread * sin(p * 11);
    listen(a, 137, 422);
    c.save();
    c.translate(x, y);
    c.scale(0.32 * a.dir, 0.32);
    c.rotate(0.8 * spread + 0.11 * sin(p * 9) * spread);
    c.translate(-71, -117);
    part(
      im,
      "M0 0H138V240H0Z",
      94,
      151,
      (1 - spread) * 0.17 * Math.min(0, sin(t * 17)) * Math.max(0, sin(t * 2)),
    );
    if (spread > 0) {
      c.translate(75, 110);
      c.rotate(0.75 * spread + 1.06 * sin(t * 21) * spread);
      c.scale(1, 1 + 0.35 * spread);
      c.fillStyle = "#524940";
      c.fill(
        new Path2D("M0 0 Q-30 -24 -101 28 Q-93 32 -80 29 Q-85 37 -74 35 Q-24 34 0 0"),
      );
      c.strokeStyle = "#8a7d69";
      c.lineWidth = 3;
      c.stroke(new Path2D("M-18 6 L-75 22 M-24 12 L-62 25"));
    }
    c.restore();
  }

  function resident(n: number, individual?: MeadowActor): void {
    if (n >= count) return;
    const a = individual;
    if (!a) return;
    const { id, k, p, dir, base } = a;
    const im = n === 6 ? art.bear_walk : art[id];
    if (!im) return;
    const s = a.clock + n;
    let x = a.pos;
    let y = a.y;
    let angle = 0;
    let sy = 1 + 0.015 * sin(s * 2) + a.alert * 0.05;
    if (p >= 1) return;
    if (n === 17) return flight(a, im);
    if (n === 10) y += 29 * sin(s * 1.24) - p * 62;
    if (n === 11) y += 31 * sin(s * 2) + 13 * sin(s * 4.1) - p * (a.free ? 48 : 195);
    if (!a.free && n === 9) {
      y += 132 * p * p;
      if (p > 0.35) x += 70 * sin(pi * clamp((p - 0.35) / 0.65));
    }
    if (n === 12) y += 34 * p;
    if (n === 13) y -= abs(sin(p * pi * 6)) * 25;
    if (!a.free && n === 14) y += p * 21;
    if (!a.free && n === 15) y -= p * 74;
    if (n === 16) y -= (a.free ? 0 : p * 2) + abs(sin(p * pi * 4)) * 15;
    if (!p && !a.motion && !a.alert) {
      // Different rest poses between patrols.
      const pulse = Math.max(0, sin(s * 1.46)) ** 3;
      if (n === 7) angle = 0.065 * pulse;
      if (n === 8) {
        angle = -0.1 * pulse;
        sy += 0.04 * pulse;
      }
      if (n === 9) {
        angle = 0.045 * sin(6 * s) * pulse;
        sy -= 0.08 * pulse;
      }
      if (n === 12) {
        angle = 0.12 * pulse;
        sy -= 0.07 * pulse;
      }
    }
    if (n === 14) y -= 2 * a.motion * abs(sin(2 * pi * a.step));
    if (n === 15) y -= sin(pi * (a.step % 1)) * 12 * a.motion;
    if (n !== 10 && n !== 11 && n !== 17) {
      ellipse(x, y, im.width * k * 0.315, 6, "rgba(75,85,29," + 0.18 * (1 - p) + ")");
    }
    listen(a, x, y - (base - 32) * k - 34);
    c.save();
    c.translate(x, y);
    c.scale(dir * k, k);
    c.rotate(angle);
    c.scale(1, sy);
    c.translate(-im.width / 2, -base);
    switch (n) {
      case 7:
      case 8:
      case 9:
      case 12:
        stride(a, im);
        break;
      case 10: {
        const beat = sin(t * 6.2 + (a.phase || 0)) * 0.56;
        part(im, "M0 0H112V158H0Z", 108, 125, beat);
        part(im, "M180 0H295V158H180Z", 182, 125, -beat);
        part(im, "M100 0H190V240H100Z", 145, 130, 0.07 * sin(s * 2));
        break;
      }
      case 11:
        part(
          im,
          null,
          112,
          98,
          0.18 * sin(s * 4),
          0.64 + 0.36 * cos(t * 17 + (a.phase || 0)),
          1,
        );
        break;
      case 13:
        part(im, "M0 0H110V220H0Z", 102, 150, 0.14 * sin(s * 3));
        part(im, "M100 0H260V220H100Z", 135, 172, 0.045 * sin(s * 11));
        break;
      case 16:
        part(im, "M0 120H245V240H0Z");
        part(im, "M0 0H245V134H0Z", 122, 120, 0.065 * sin(s * 2.2));
        break;
      case 6:
        walkBear(a, im);
        break;
      default:
        part(im, null, im.width / 2, base, 0.045 * sin(s * 3) - a.motion * 0.07);
    }
    c.restore();
  }

  // Sample the trees once per visit. The centre of the valley stays clear.
  function makeGrove(): HTMLCanvasElement {
    const layer = document.createElement("canvas");
    layer.width = 1600;
    layer.height = 530;
    const g = layer.getContext("2d");
    if (!g) return layer;
    const rand = Math.random;
    for (const [x, y, h, w] of [
      [339, 432, 44, 1.2],
      [588, 416, 29, 0.74],
      [1070, 425, 36, 1.25],
      [1310, 457, 71, 0.76],
      [1402, 451, 45, 1.15],
      [1532, 420, 28, 0.69],
    ] as Array<[number, number, number, number]>) {
      g.save();
      g.translate(x + rand() * 34 - 17, y + rand() * 7);
      g.scale((w * h) / 60, (h * (0.9 + 0.2 * rand())) / 60);
      g.fillStyle = "#83954755";
      g.beginPath();
      g.ellipse(7, 0, 27, 2.2, 0, 0, pi * 2);
      g.fill();
      // Tapered trunk, forked boughs and separate sprays of sunlit leaves.
      const lean = rand() * 5 - 2.5;
      g.transform(1, 0, lean / 60, 1, 0, 0);
      g.fillStyle = "#704628";
      g.fill(new Path2D("M-4 0 Q-1 -1 -2 -14 L0 -34 Q1 -8 2 -3 L4 0Z"));
      g.lineCap = "round";
      const fans: Array<[number, number, number]> = [
        [-26, -29, 10],
        [25, -30, 11],
        [-11, -34, 9],
        [12, -38, 9],
        [-18, -44, 9],
        [0, -51, 12],
        [14, -48, 7],
      ];
      for (const fan of fans) {
        fan[0] += rand() * 4 - 2;
        fan[1] += rand() * 4 - 2;
        const [tx, ty, r] = fan;
        g.strokeStyle = "#694521";
        g.lineWidth = 1.45;
        g.beginPath();
        g.moveTo(0, -12);
        g.quadraticCurveTo(tx * 0.26, -21, tx, ty);
        g.stroke();
        g.lineWidth = 0.82;
        for (const j of [-1, 1]) {
          g.beginPath();
          g.moveTo(tx * 0.595, ty * 0.49 - 10);
          g.lineTo(tx + j * r * 0.67, ty - 1);
          g.stroke();
        }
      }
      for (const [tx, ty, r] of fans) {
        for (const [dy, color] of [
          [2, "#477520"],
          [0, "#76a420"],
          [-2, "#a3c51a"],
          [-4, "#d3e333"],
        ] as Array<[number, string]>) {
          g.fillStyle = color;
          for (let j = 0; j < 24; j++) {
            const dx = (rand() * 2 - 1) * (1 + dy * 0.055);
            g.beginPath();
            g.ellipse(
              tx + dx * r,
              ty + dy + dx * dx * 3 - rand() * 3,
              1.6 + rand() * 1.9,
              1.2 + rand() * 1.65,
              rand() * 1.5 - 0.75,
              0,
              pi * 2,
            );
            g.fill();
          }
        }
      }
      g.restore();
    }
    return layer;
  }

  function locate(a: MeadowActor, dt: number): void {
    const old = a.pos;
    a.pos = a.x + (a.home - a.x) * a.p;
    a.foot = a.y + (a.hy - a.y) * a.p;
    stepMotion(a, old, dt);
  }

  function place(i: number): Placement {
    const proto = PROTOS[i]!;
    const width = WIDTHS[i] ?? 40;
    if (isFixedHabitatSpecies(i)) {
      return {
        x: proto.x,
        y: proto.y,
        left: proto.x,
        right: proto.x,
        k: proto.k,
        r: width,
      };
    }
    const lanes = isAirSpecies(i) ? SKY : FIELD;
    let best = -Infinity;
    let chosen: Placement | undefined;
    for (let j = 0; j < 150; j++) {
      const lane = lanes[j % lanes.length]!;
      const [laneY, l, h] = lane;
      const y = laneY + random(-13, 13);
      const scale =
        random(0.91, 1.04) *
        (isAirSpecies(i) ? 0.94 : 0.72 + (0.31 * (y - 490)) / 340) *
        (herd.length >= 24 ? 0.83 : 1);
      const r = width * scale;
      const left = l + r;
      const right = h - r;
      if (right - left < 18 || (!isAirSpecies(i) && width > 64 && y > 790)) continue;
      const x = random(left, right);
      let score = 270;
      for (const a of herd) {
        const dx = abs(x - a.x);
        const dy = abs(y - a.y);
        const gap = Math.hypot(dx, dy) - r - a.r;
        score = Math.min(score, gap - (a.i === i ? Math.max(0, 150 - dx - dy) : 0));
      }
      score += random(0, 14);
      if (score > best) {
        best = score;
        chosen = { x, y, left, right, k: proto.k * scale, r };
      }
    }
    if (chosen) return chosen;
    return {
      x: proto.x,
      y: proto.y,
      left: proto.x - 40,
      right: proto.x + 40,
      k: proto.k,
      r: width,
    };
  }

  function refuge(a: MeadowActor, enter = false): void {
    if (isFixedHabitatSpecies(a.i)) return;
    const options: Array<[number, number]> = [
      [-125, a.y],
      [1725, a.y],
    ];
    if (!isAirSpecies(a.i) && a.r < 58 && a.i !== 0 && a.i !== 1 && a.i !== 7 && a.y > 660) {
      options.push([130, 742], [1480, 796]);
    }
    if ((a.i === 14 || a.i === 16 || a.i === 15) && a.y > 685) options.push([625, 786]);
    // Never send a ground actor across the pond.
    if (Math.abs(a.y - 668) < 14) options.splice(1);
    let best = Infinity;
    for (const [x, y] of options) {
      const crowd = herd.filter(
        (b) => b !== a && b.home === x && abs(b.hy - y) < 58,
      ).length;
      const cost =
        abs(a.x - x) + abs(y - a.y) * 2 + crowd * 90 + random(0, enter ? 330 : 55);
      if (cost < best) {
        best = cost;
        a.home = x;
        a.hy = y;
      }
    }
    a.duration = Math.max(
      1.2,
      Math.min(5.8, abs(a.home - a.x) / (isAirSpecies(a.i) ? 260 : 185)),
    );
  }

  function roam(a: MeadowActor, dt: number): void {
    if (isFixedHabitatSpecies(a.i)) return;
    if (a.wait > 0) {
      a.wait -= dt;
      return;
    }
    if (abs(a.target - a.x) < 0.3) {
      a.target = random(a.left, a.right);
      a.wait = isAirSpecies(a.i) ? 0 : random(1.4, 6.8);
      return;
    }
    const x =
      a.x + Math.sign(a.target - a.x) * Math.min(abs(a.target - a.x), a.speed * dt);
    for (const b of herd) {
      if (
        b === a ||
        habitatGroup(a.i) !== habitatGroup(b.i) ||
        abs(a.y - b.y) >= (isAirSpecies(a.i) ? 88 : Math.max(72, (a.r + b.r) * 0.81))
      ) {
        continue;
      }
      if (abs(x - b.x) < a.r + b.r + 12 && abs(x - b.x) < abs(a.x - b.x)) {
        a.target = a.x;
        a.wait = random(0.4, 1.5);
        return;
      }
    }
    a.x = x;
  }

  function dropFinishedLeavers(): void {
    if (feedback === "noise") return;
    herd = herd.filter((a) => !(a.leaving && a.p >= 1));
  }

  function armFlee(a: MeadowActor): void {
    if (a.fleeArmed || a.leaving || a.p > 0.05) return;
    refuge(a);
    a.fleeArmed = true;
    a.fleeArmedAt = t;
    a.hold = 0.9;
    a.duration = Math.min(Math.max(1.15, a.duration * 0.7), 1.75);
  }

  function advance(dt: number): void {
    if (reduced) {
      for (const a of herd) {
        a.p = feedback === "noise" || a.leaving ? 1 : 0;
        a.alert = feedback === "noise" ? 1 : 0;
        a.fleeArmed = feedback === "noise";
        a.motion = 0;
        locate(a, 0);
        a.motion = 0;
      }
      herd = herd.filter((a) => !a.leaving);
      if (mode === "recover") mode = "calm";
      return;
    }

    dropFinishedLeavers();
    if (feedback === "gentle") return;

    // While loud: arm one animal at a time (! cue, then cover) — never clear the whole meadow at once.
    if (feedback === "noise") {
      nextFleeIn -= dt;
      if (nextFleeIn <= 0) {
        const calm = herd.filter(
          (a) => !a.leaving && !a.fleeArmed && a.p < 0.05,
        );
        if (calm.length) {
          armFlee(calm[Math.floor(Math.random() * calm.length)]!);
          nextFleeIn = calm.length > 4 ? 1.7 : 2.3;
        }
      }
    }

    const sleepy = feedback === "sleepy";
    for (const a of herd) {
      a.clock += dt;
      a.alert =
        a.fleeArmed && feedback === "noise" && a.p < 0.2
          ? ease((t - a.fleeArmedAt) * 4) * (1 - ease(a.p * 4))
          : 0;
      if (sleepy && !a.leaving) {
        if (a.p > 0) a.p = clamp(a.p - dt / a.duration);
        locate(a, dt);
        continue;
      }
      const intoCover = a.leaving || (feedback === "noise" && a.fleeArmed);
      if (a.hold > 0) a.hold -= dt;
      else if (intoCover || a.p > 0) {
        // Loud + armed → into cover after !; calm → drip back after staggered hold.
        a.p = clamp(a.p + ((intoCover ? 1 : -1) * dt) / a.duration);
        if (a.p <= 0.001) {
          a.p = 0;
          a.fleeArmed = false;
        }
      } else roam(a, dt);
      locate(a, dt);
    }
    if (mode === "recover" && feedback === "calm" && herd.every((a) => a.p === 0 || a.leaving)) {
      mode = "calm";
    }
  }

  function transition(next: MeadowFeedback): void {
    if (next === "noise") {
      nextFleeIn = 0.2;
      for (const a of herd) {
        if (a.p < 0.05) a.fleeArmed = false;
      }
      // Arm the first critter right away so teachers see ! → flee quickly.
      const first = herd.filter((a) => !a.leaving && !a.fleeArmed && a.p < 0.05);
      if (first.length) {
        armFlee(first[Math.floor(Math.random() * first.length)]!);
        nextFleeIn = 1.8;
      }
    } else if (next === "calm") {
      nextFleeIn = 0;
      // Cancel pending ! cues; animals already in cover drip back one after another.
      let rank = 0;
      for (const a of herd) {
        if (a.p < 0.05 && a.fleeArmed) {
          a.fleeArmed = false;
          a.hold = 0;
          a.alert = 0;
          continue;
        }
        a.fleeArmed = a.p > 0.05;
        if (a.p > 0.05) {
          a.hold = 0.45 + rank * 0.9 + random(0, 0.45);
          rank += 1;
        } else {
          a.hold = 0;
        }
        a.alert = 0;
      }
    } else {
      nextFleeIn = 0;
      for (const a of herd) {
        a.hold = 0;
        a.alert = 0;
        if (a.p < 0.05) a.fleeArmed = false;
      }
    }
    if (reduced) {
      for (const a of herd) {
        a.p = next === "noise" || a.leaving ? 1 : 0;
        a.alert = next === "noise" ? 1 : 0;
        a.fleeArmed = next === "noise";
        a.motion = 0;
        locate(a, 0);
        a.motion = 0;
      }
      herd = herd.filter((a) => !a.leaving);
    }
  }

  function paintActor(a: MeadowActor): void {
    const pose: MeadowActor = { ...a, y: a.foot };
    if (a.i < 6) drawActor(pose);
    else resident(a.i, pose);
  }

  function paint(): void {
    if (!art.meadow || !grove) return;
    c.drawImage(art.meadow, 0, 0, 1600, 900);
    c.save();
    c.globalAlpha = 0.85;
    c.drawImage(grove, 0, 0);
    c.restore();
    const sway = 0.024 * sin(sceneT * 1.4);
    prop("flowers", 627, 485, 54, sway);
    prop("flowers", 1485, 526, 84, -sway);
    for (let j = 0; j < 3; j++) {
      const u = (sceneT * 0.42 + j / 3) % 1;
      ellipse(
        1210,
        627,
        12 + 83 * u,
        3 + 10 * u,
        "rgba(255,255,240," + 0.44 * (1 - u) + ")",
        true,
      );
    }
    const queue: Array<[number, () => void]> = herd.map((a) => [a.foot, () => paintActor(a)]);
    // Pond-side rock stays on the bank (left of the water) so lily pads stay visible.
    for (const [id, x, y, w, lean] of [
      ["rock", 860, 623, 300, 0],
      ["flowers", 756, 623, 100, sway],
      ["reeds", 1440, 679, 183, sway],
      ["bush", 130, 790, 375, sway * 0.35],
      ["flowers", 277, 791, 145, -sway],
      ["rock", 625, 810, 278, 0],
      ["bush", 1480, 845, 348, -sway * 0.5],
      ["flowers", 1342, 845, 115, sway],
      ["flowers", 660, 841, 102, sway],
      ["rock", 40, 937, 363, 0],
      ["flowers", 198, 937, 217, sway],
      ["flowers", 1556, 953, 268, -sway],
    ] as Array<[string, number, number, number, number]>) {
      queue.push([y, () => prop(id, x, y, w, lean)]);
    }
    // Lily pads share the pond foot line so bank rocks never bury them in z-order.
    if (art.pond_frog) {
      queue.push([
        669,
        () => {
          c.drawImage(art.pond_frog!, 0, 155, 269, 41, 1234, 669, 112, 18);
        },
      ]);
    }
    queue.sort((a, b) => a[0] - b[0]).forEach((entry) => entry[1]());
    dirty = false;
  }

  function refresh(): void {
    if (!artReady || stopped) return;
    if (reduced) advance(0);
    paint();
  }

  function frame(now: number): void {
    if (stopped) return;
    if (paused) {
      raf = 0;
      return;
    }
    if (!fpsWindowStart) fpsWindowStart = now;
    fpsFrames += 1;
    if (now - fpsWindowStart >= 1000) {
      fps = (fpsFrames * 1000) / (now - fpsWindowStart);
      fpsFrames = 0;
      fpsWindowStart = now;
    }
    const dt = prev ? Math.min(0.055, (now - prev) / 1000) : 0.016;
    prev = now;
    if (!reduced) {
      const scale = feedback === "sleepy" ? 0.65 : 1;
      const step = dt * scale;
      sceneT += step;
      // Gentle pauses creature cycles; flowers and ripples keep the scenery clock.
      if (feedback !== "gentle") t += step;
      advance(step);
      paint();
    } else if (dirty) {
      advance(0);
      paint();
    }
    if (!stopped && !paused) raf = requestAnimationFrame(frame);
  }

  function kick(): void {
    if (stopped || paused || raf) return;
    raf = requestAnimationFrame(frame);
  }

  function validInstance(inst: MeadowInstance): boolean {
    return (
      !!inst &&
      typeof inst.instanceId === "string" &&
      Number.isInteger(inst.speciesIndex) &&
      inst.speciesIndex >= 0 &&
      inst.speciesIndex < PROTOS.length
    );
  }

  function addInstance(inst: MeadowInstance): void {
    const proto = PROTOS[inst.speciesIndex];
    if (!proto) return;
    const slot = place(inst.speciesIndex);
    const fromEdge = inst.entering !== false && !reduced && feedback !== "gentle";
    const a: MeadowActor = {
      instanceId: inst.instanceId,
      id: proto.id,
      i: proto.i,
      x: slot.x,
      y: slot.y,
      home: proto.home,
      hy: slot.y,
      k: slot.k,
      base: proto.base,
      delay: random(0.08, 1.8),
      duration: proto.duration,
      r: slot.r,
      left: slot.left,
      right: slot.right,
      step: Math.random(),
      p: fromEdge ? 1 : 0,
      dir: proto.dir,
      clock: random(0, 30),
      phase: random(0, 30),
      pos: slot.x,
      foot: slot.y,
      motion: 0,
      alert: 0,
      stride: 55,
      wait: random(0, 5),
      speed: random(32, 72) * (isAirSpecies(proto.i) ? 2 : 1),
      target: slot.x,
      hold: 0,
      free: true,
      leaving: false,
      fleeArmed: false,
      fleeArmedAt: 0,
    };
    refuge(a, true);
    if (feedback === "noise") {
      // Join already in cover while the room is loud — no mass re-arm.
      a.p = 1;
      a.fleeArmed = true;
      a.alert = reduced ? 1 : 0;
    }
    locate(a, 0);
    a.motion = 0;
    herd.push(a);
    totalSpawned += 1;
  }

  function markLeaving(a: MeadowActor): void {
    if (a.leaving) return;
    a.leaving = true;
    refuge(a);
    if (reduced) {
      a.p = 1;
      locate(a, 0);
      a.motion = 0;
    }
  }

  async function loadArt(): Promise<void> {
    const ids = [...SCENERY_IDS, ...SPECIES_ART_IDS];
    await Promise.all(
      ids.map(async (id) => {
        art[id] = await loadImage(artUrl(id));
      }),
    );
  }

  function start(): Promise<void> {
    const token = ++startToken;
    stopped = false;
    if (!loadPromise) {
      loadPromise = loadArt().catch((error: unknown) => {
        loadPromise = null;
        throw error;
      });
    }
    return loadPromise.then(() => {
      if (token !== startToken || stopped) return;
      ensureBitmap();
      if (!grove) grove = makeGrove();
      artReady = true;
      dirty = true;
      refresh();
      kick();
    });
  }

  function stop(): void {
    startToken += 1;
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    for (const cleanup of cleanups) cleanup();
    cleanups.length = 0;
  }

  function setPaused(next: boolean): void {
    if (paused === next) return;
    paused = next;
    if (!paused) {
      prev = 0;
      dirty = true;
      kick();
    }
  }

  function setReducedMotion(on: boolean): void {
    if (reduced === on) return;
    reduced = on;
    changed = t;
    dirty = true;
    if (reduced) {
      for (const a of herd) {
        a.p = feedback === "noise" || a.leaving ? 1 : 0;
        a.alert = feedback === "noise" ? 1 : 0;
        a.motion = 0;
        locate(a, 0);
        a.motion = 0;
      }
      herd = herd.filter((a) => !a.leaving);
    }
    refresh();
    kick();
  }

  function setFeedback(next: MeadowFeedback): void {
    if (next === feedback) return;
    const prevFeedback = feedback;
    feedback = next;
    changed = t;
    if (next === "noise") mode = "noise";
    else if (next === "calm") {
      mode = prevFeedback === "noise" || herd.some((a) => a.p > 0) ? "recover" : "calm";
    } else mode = next;
    transition(next);
    dirty = true;
    refresh();
  }

  function setMaxVisible(max: number): void {
    maxVisible = normalizeMax(max);
  }

  function syncInstances(instances: readonly MeadowInstance[]): void {
    const valid: MeadowInstance[] = [];
    for (const inst of instances) {
      if (!validInstance(inst)) continue;
      valid.push(inst);
    }
    // Keep the newest instances when over the draw cap so discovery/hatch
    // rewards stay visible without deleting session or resident data.
    const prelim = latestVisibleMeadowInstances(valid, maxVisible);
    // Frog and woodpecker stay on one fixed habitat each. Keep an actor already
    // on stage when the list names more than one of that species.
    const onStage = new Set(herd.filter((a) => !a.leaving).map((a) => a.instanceId));
    const fixedChoice = new Map<number, string>();
    for (const inst of prelim) {
      if (!isFixedHabitatSpecies(inst.speciesIndex)) continue;
      const current = fixedChoice.get(inst.speciesIndex);
      if (current == null || (!onStage.has(current) && onStage.has(inst.instanceId))) {
        fixedChoice.set(inst.speciesIndex, inst.instanceId);
      }
    }
    const wanted: MeadowInstance[] = [];
    for (const inst of prelim) {
      if (isFixedHabitatSpecies(inst.speciesIndex) && fixedChoice.get(inst.speciesIndex) !== inst.instanceId) {
        continue;
      }
      wanted.push(inst);
    }
    const wantIds = new Set(wanted.map((inst) => inst.instanceId));
    for (const a of herd) {
      if (!wantIds.has(a.instanceId)) markLeaving(a);
      else if (a.leaving) a.leaving = false;
    }
    const have = new Set(herd.map((a) => a.instanceId));
    for (const inst of wanted) {
      if (have.has(inst.instanceId)) continue;
      addInstance(inst);
    }
    if (reduced) herd = herd.filter((a) => !a.leaving);
    dirty = true;
    refresh();
  }

  function clearHerd(): void {
    herd = [];
    dirty = true;
    refresh();
  }

  function getStats(): MeadowStats {
    return {
      visible: herd.reduce((n, a) => n + (a.leaving ? 0 : 1), 0),
      totalSpawned,
      fps,
    };
  }

  return {
    start,
    stop,
    setPaused,
    setReducedMotion,
    setFeedback,
    setMaxVisible,
    syncInstances,
    clearHerd,
    getStats,
  };
}
