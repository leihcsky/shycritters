import type {
  AnimationKind,
  AssetQuality,
  AssetRef,
  BatchAssetEntry,
  CreatureVisualManifest,
  EggVisualManifest,
  HabitatDecorManifest,
  SceneManifest,
} from "@/lib/types";

const MOTION_MAP: Record<string, AnimationKind> = {
  walk: "walk",
  hop: "hop",
  bob: "bob",
  fly: "fly",
  idle: "idle",
};

const CREATURE_ZONES: Record<string, CreatureVisualManifest["activityZone"]> = {
  "leaf-fox": "ground",
  "moss-dragon": "ground",
  "cloud-bunny": "low-air",
  "mushroom-sprite": "ground",
  "sky-chirper": "mid-air",
  "firefly-deer": "ground",
};

function asQuality(raw?: string): AssetQuality | undefined {
  if (!raw) return undefined;
  if (
    raw === "dev-placeholder" ||
    raw === "prototype-cutout" ||
    raw === "new-background-variant" ||
    raw === "sheet-cutout-low-resolution" ||
    raw === "final"
  ) {
    return raw;
  }
  return undefined;
}

export function batchEntryToAssetRef(entry: BatchAssetEntry): AssetRef {
  const [ax, ay] = entry.anchor ?? [0.5, 0.9];
  return {
    id: entry.id,
    url: entry.path,
    placeholder: false,
    size: { width: entry.width, height: entry.height },
    anchor: { x: ax, y: ay },
    quality: asQuality(entry.quality),
    bytes: entry.bytes,
  };
}

export function mergeCreatureFromBatch(
  entry: BatchAssetEntry,
): CreatureVisualManifest | null {
  if (!CREATURE_ZONES[entry.id]) return null;
  const motion = MOTION_MAP[entry.motion ?? "idle"] ?? "idle";
  const asset = batchEntryToAssetRef(entry);
  const sprites: CreatureVisualManifest["sprites"] = {
    idle: asset,
    [motion]: asset,
  };
  return {
    id: entry.id,
    version: 2,
    creatureId: entry.id,
    activityZone: CREATURE_ZONES[entry.id]!,
    primaryMotion: motion,
    sprites,
    silhouetteUrl: entry.path,
  };
}

export function mergeForestSceneFromBatch(
  batch: BatchAssetEntry[],
): SceneManifest {
  const byId = new Map(batch.map((e) => [e.id, e]));
  const meadow = byId.get("meadow");
  if (!meadow) {
    throw new Error("batch missing meadow scene");
  }

  const decorLayout: Array<{ id: string; zIndex: number; x: number; y: number }> = [
    { id: "grass", zIndex: 1, x: 0.18, y: 0.82 },
    { id: "berry-bush", zIndex: 2, x: 0.72, y: 0.76 },
    { id: "rock", zIndex: 3, x: 0.38, y: 0.8 },
    { id: "termite-mound", zIndex: 2, x: 0.88, y: 0.84 },
  ];

  return {
    id: "forest",
    version: 2,
    displayName: "Forest Meadow",
    habitat: "forest",
    background: batchEntryToAssetRef(meadow),
    occluders: decorLayout.flatMap((layout) => {
      const entry = byId.get(layout.id);
      if (!entry) return [];
      return [
        {
          ...batchEntryToAssetRef(entry),
          zIndex: layout.zIndex,
          x: layout.x,
          y: layout.y,
        },
      ];
    }),
    activityZones: ["ground", "low-air", "mid-air", "water-edge"],
    budgetHintBytes: 3_000_000,
  };
}

export function mergeEggsFromBatch(batch: BatchAssetEntry[]): EggVisualManifest {
  const byId = new Map(batch.map((e) => [e.id, e]));
  const require = (id: string) => {
    const entry = byId.get(id);
    if (!entry) throw new Error(`batch missing ${id}`);
    return batchEntryToAssetRef(entry);
  };
  return {
    id: "forest-eggs",
    version: 1,
    variants: {
      gold: require("egg-gold"),
      blue: require("egg-blue"),
      star: require("egg-star"),
      hatched: require("egg-hatched"),
    },
    // stages intentionally omitted — batch variants are not sequential hatch states
  };
}

export function mergeDecorFromBatch(batch: BatchAssetEntry[]): HabitatDecorManifest[] {
  const order = ["rock", "grass", "berry-bush", "termite-mound"] as const;
  return order.flatMap((id, index) => {
    const entry = batch.find((e) => e.id === id);
    if (!entry) return [];
    return [
      {
        id,
        version: 1,
        unlockOrder: index + 1,
        asset: batchEntryToAssetRef(entry),
      },
    ];
  });
}

export function listCreatureBatchEntries(batch: BatchAssetEntry[]): BatchAssetEntry[] {
  return batch.filter((e) => Boolean(CREATURE_ZONES[e.id]));
}
