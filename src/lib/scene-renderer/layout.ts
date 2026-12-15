import type { ActivityZone, SessionCreatureInstance } from "@/lib/types";

export interface ZoneRect {
  zone: ActivityZone;
  /** Normalized scene coords 0–1 */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Forest default activity bands — placeholders until formal scene anchors arrive. */
export const FOREST_ZONE_LAYOUT: ZoneRect[] = [
  { zone: "ground", x: 0.05, y: 0.62, width: 0.9, height: 0.28 },
  { zone: "water-edge", x: 0.15, y: 0.7, width: 0.35, height: 0.12 },
  { zone: "low-air", x: 0.1, y: 0.42, width: 0.8, height: 0.18 },
  { zone: "mid-air", x: 0.1, y: 0.22, width: 0.8, height: 0.2 },
  { zone: "high-air", x: 0.15, y: 0.08, width: 0.7, height: 0.14 },
];

export function zoneFor(zone: ActivityZone): ZoneRect {
  return (
    FOREST_ZONE_LAYOUT.find((z) => z.zone === zone) ?? FOREST_ZONE_LAYOUT[0]!
  );
}

/**
 * Deterministic placement from seed + index; avoids exact overlaps via slotting.
 */
export function placeCreature(input: {
  creatureId: string;
  activityZone: ActivityZone;
  index: number;
  seed: string;
}): Pick<SessionCreatureInstance, "x" | "y"> {
  const rect = zoneFor(input.activityZone);
  const slots = 6;
  const slot = input.index % slots;
  const jitter = hashUnit(`${input.seed}:${input.creatureId}:${input.index}`);
  const x = rect.x + ((slot + 0.5) / slots) * rect.width + (jitter - 0.5) * 0.04;
  const y = rect.y + rect.height * (0.35 + jitter * 0.4);
  return {
    x: clamp(x, rect.x, rect.x + rect.width),
    y: clamp(y, rect.y, rect.y + rect.height),
  };
}

function hashUnit(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
