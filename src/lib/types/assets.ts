/**
 * Versioned asset manifest contracts.
 * Formal art is produced separately and swapped via ID/URL without code changes.
 */

export type ActivityZone = "ground" | "low-air" | "mid-air" | "high-air" | "water-edge";

export type AnimationKind =
  | "idle"
  | "walk"
  | "fly"
  | "hide"
  | "recover"
  | "sleep"
  | "hatch-reveal";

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
  /** True for clearly marked development stand-ins; never ship as final art */
  placeholder: boolean;
  size: SpriteSize;
  anchor: AnchorPoint;
}

export interface OccluderAsset extends AssetRef {
  /** Paint order within scene layers (higher = closer to camera) */
  zIndex: number;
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
  activityZone: ActivityZone;
  silhouetteUrl?: string;
}

export interface EggVisualManifest {
  id: string;
  version: number;
  stages: {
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
