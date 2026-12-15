# Asset batch 01

Six existing 512px cutouts visually inspected on green. New clean background is a generated variant, not pixel-identical to approved scene. Environment and egg variants are low-resolution sheet cutouts; not final animation frames. Gold/blue/star are different designs, not sequential hatch states. Use for Phase 1 prototype; final projector QA and habitat assets pending. Do not overwrite existing Phase 0B manifest without merging schema.

## Merge status (2026-12-15)

Flat delivery inventory remains at `public/assets/manifest.json`.

Gameplay schema manifests (merged, not overwritten blindly):

| Schema path | Source IDs |
| --- | --- |
| `manifests/scenes/forest.json` | `meadow` + env occluders |
| `manifests/creatures/*.json` | six critters (`prototype-cutout`) |
| `manifests/eggs/forest.json` | `egg-*` as **variants** (no fake stages) |
| `manifests/decor/forest.json` | rock / grass / berry-bush / termite-mound |

Code: `src/lib/assets/merge-batch.ts` converts batch entries → schema; `forest-batch01.ts` is the sync fallback. DEV SVG under `placeholders/` kept only as last-resort fallback.
