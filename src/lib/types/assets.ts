/**
 * Versioned asset manifest contracts.
 * Formal art is produced separately and swapped via ID/URL without code changes.
 * Flat delivery inventory may live at /assets/manifest.json; gameplay uses
 * /assets/manifests/{scenes,creatures,eggs,decor}/*.json (merged schema).
 */

export type ActivityZone = "ground" | "low-air" | "mid-air" | "high-air" | "water-edge";

export type AnimationKind =
  | "idle"
  | "walk"
  | "hop"
  | "bob"
  | "fly"
  | "hide"
  | "recover"
  | "sleep"
  | "hatch-reveal";

/** Art readiness from asset batches — not the same as DEV SVG placeholders */
export type AssetQuality =
  | "dev-placeholder"
  | "prototype-cutout"
  | "new-background-variant"
  | "sheet-cutout-low-resolution"
  | "final";

export interface AnchorPoint {
  /** Normalized 0–1 from left of sprite */
  x: number;
  /** Normalized 0–1 from top of sprite (feet / perch) */
  y: number;
}

export interface SpriteSize {
  width: number;
  height: number;
}

export interface AssetRef {
  id: string;
  url: string;
  /** True only for clearly marked DEV SVG stand-ins */
  placeholder: boolean;
  size: SpriteSize;
  anchor: AnchorPoint;
  quality?: AssetQuality;
  bytes?: number;
}

export interface OccluderAsset extends AssetRef {
  /** Paint order within scene layers (higher = closer to camera) */
  zIndex: number;
  /** Normalized scene placement (anchor point) */
  x?: number;
  y?: number;
}

export interface SceneManifest {
  id: string;
  version: number;
  displayName: string;
  habitat: "forest" | "ocean" | "starry";
  background: AssetRef;
  occluders: OccluderAsset[];
  activityZones: ActivityZone[];
  /** Soft budget reminder for first scene payload (bytes) */
  budgetHintBytes: number;
}

export interface CreatureVisualManifest {
  id: string;
  version: number;
  creatureId: string;
  sprites: Partial<Record<AnimationKind, AssetRef>>;
  /** Preferred motion from art batch when only one sprite sheet exists */
  primaryMotion?: AnimationKind;
  activityZone: ActivityZone;
  silhouetteUrl?: string;
}

/**
 * Egg visuals. Batch 01 gold/blue/star are design variants, NOT sequential
 * hatch stages (see docs/ASSET_QA.md). Use `variants` until stage art arrives.
 */
export interface EggVisualManifest {
  id: string;
  version: number;
  variants: {
    gold: AssetRef;
    blue: AssetRef;
    star: AssetRef;
    hatched: AssetRef;
  };
  /** Populated when true progressive hatch art is delivered */
  stages?: {
    stage0: AssetRef;
    stage20: AssetRef;
    stage50: AssetRef;
    stage80: AssetRef;
  };
}

export interface HabitatDecorManifest {
  id: string;
  version: number;
  unlockOrder: number;
  asset: AssetRef;
}

/** Flat inventory entry as shipped in /assets/manifest.json (batch delivery) */
export interface BatchAssetEntry {
  id: string;
  path: string;
  width: number;
  height: number;
  anchor?: [number, number];
  motion?: string;
  bytes?: number;
  quality?: string;
}
