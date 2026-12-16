# Phase 4A — Forest visual review

Updated: 2026-12-16  
Art direction: unchanged (batch-01 prototype cutouts + meadow/savanna clearing). No ocean/starry scenes; no new creature set.

## How to reproduce (does not pollute durable saves)

Open the built classroom with a marked review fixture:

```text
/?phase4a=empty
/?phase4a=few
/?phase4a=many
/?phase4a=decor
/?phase4a=hatch
/?phase4a=noise
```

Behavior:

- Forces **ephemeral** mode (`Not saving (temporary)`).
- Seeds isolated in-memory progress / session overlays.
- Never writes IndexedDB class progress.
- Shows `DEV Phase 4A · <scenario> · not saved`.

## Screenshots

| Scenario | File | Notes |
| --- | --- | --- |
| Empty clearing | `docs/screenshots/phase-4a-empty-16x9.png` | Open meadow; no residents/decor |
| Few residents + discovery | `docs/screenshots/phase-4a-few-16x9.png` | 2 residents + Moss Dragon discovery + rock |
| Many (rotation cap) | `docs/screenshots/phase-4a-many-16x9.png` | 10 residents → 8 visible + discoveries |
| All decor / fully grown | `docs/screenshots/phase-4a-decor-16x9.png` | 4 decor + “Habitat fully grown” |
| Hatch reveal | `docs/screenshots/phase-4a-hatch-reveal-16x9.png` | Moss Dragon reveal overlay |
| Noise (Shy) | `docs/screenshots/phase-4a-noise-shy-16x9.png` | Residents/discovery hide; decor kept |
| 16:9 viewport | `docs/screenshots/phase-4a-few-1280x720.png` | Emulated 1280×720 |
| 16:10 viewport | `docs/screenshots/phase-4a-few-1280x800.png` | Emulated 1280×800 |
| Mobile-ish | `docs/screenshots/phase-4a-few-mobile.png` | Emulated 390×844 (browser chrome limited) |

## Experience findings

### What works

- Empty scene reads as an open, comfortable clearing (low information density).
- Ephemeral review path clearly labeled; persist chip stays on temporary / never claims durable Saved.
- Temporary discoveries and permanent residents render as separate layers.
- Decor unlocks at preset anchors; fully-grown badge appears when all forest decor unlocked.
- Hatch reveal overlay (Moss Dragon) is readable over the scene.
- Shy noise feedback applies to permanent residents as well as discoveries; decor/residents are not deleted.
- Visible resident count caps at 8 with rotation for larger habitats.

### Current issues (prototype assets / layout)

1. **Background reads more savanna than dense forest** — flat acacias + open plain. Acceptable for batch-01 prototype; final forest BG should deepen foliage while keeping openness.
2. **Creature scale vs ground** — 512px cutouts at `clamp(88px, 11vw, 150px)` feel large in mid-ground; green Moss Dragon can blend into bushes.
3. **Many-resident density** — with discoveries + 8 residents, center-right clusters and partial overlaps appear; edge-nudge helps but projector QA still needed for 10–20.
4. **Decor contrast / fidelity** — sheet-cutout rock/grass/bush/mound are low-resolution; berry-bush competes with critter silhouettes.
5. **Walk / Hop / Bob / Fly** — CSS loops are readable but stiff; Hop/Fly travel little spatial distance (in-place transform), so motion reads as bobbing more than locomotion.
6. **Shy hide** — opacity transition can leave a brief blurred silhouette; not a data loss, but projector may notice ghosting.
7. **DEV review banner** overlaps brand / chrome on shorter viewports; fine for review, not for classroom chrome.
8. **Aspect / mobile tooling** — CDP device metrics in this environment crop awkwardly; real Chromebook / iPad / phone and true fullscreen still unverified.
9. **Reduced Motion** — settings flag pauses creature/egg/scene animations in code; not separately photographed in this pass.

## Suggested art adjustments (keep current direction)

| Priority | Asset | Suggestion |
| --- | --- | --- |
| P0 | Forest background | Richer mid-ground foliage / canopy while preserving open clearing + pond; still no UI/critters in BG |
| P0 | Green creatures (Moss Dragon, Leaf Fox accents) | Stronger outline or rim light vs green bushes |
| P1 | Creature sprites | Slightly smaller on-screen target (~9–10vw max) or taller anchor so feet sit cleaner on ground |
| P1 | Decor set | Higher-res transparent props; avoid berry colors colliding with critter palettes |
| P1 | Motion | Short travel offsets or 2-frame cycles for Walk/Hop/Fly; keep reduced-motion idle |
| P2 | Occluders | Stronger mid-ground rock/bush silhouettes for depth without crowding |

Do **not** change the confirmed flat cartoon side-view style, and do **not** ship ocean/starry habitats in 4A.

## Formal asset size & anchor conventions

Use these when replacing batch-01 prototypes (manifests already carry `size` + `anchor`):

| Kind | Canvas | Anchor | Notes |
| --- | --- | --- | --- |
| Creature sprite | **512×512** WebP/PNG, transparent | `{ x: 0.5, y: 0.90–0.97 }` (feet near bottom) | Side view; clear silhouette; primaryMotion in manifest |
| Egg (four stages later) | **512×512** (or 256 if simpler) | `{ x: 0.5, y: 0.92 }` | Stages are sequential art, not variant colors |
| Habitat decor | **256×256** (up to 384 if needed) | `{ x: 0.5, y: 1.0 }` | Grounded props; unlockOrder stable |
| Scene background | **1920×1080** (16:9 master) | full-bleed `cover` | No UI, no critters; safe crop for 16:10 / 4:3 |
| Occluder | **256–512** wide | `{ x: 0.5, y: 1.0 }` + zIndex | Soft edges; sits above ground residents when intended |

Activity zones (unchanged): `ground`, `water-edge`, `low-air`, `mid-air`, `high-air` — keep flight characters visually smaller / higher.

## Unverified on device

- Real projector brightness / distance
- Chromebook 16:10 classroom + iPad landscape
- True Fullscreen API + CSS immersive exit
- Reduced Motion preference from OS vs Settings toggle side-by-side
- 20-creature density after final art (current soft cap 8 visible)

## Out of scope for 4A

Ocean / starry habitats, full 32-creature roster, share cards, login/pay, art redesign.
