# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 4A.4 — 4A.4.3 population lab**

The 18-animal visual baseline is approved. Open /phase-4a4/lab.html for the random population review. The existing index.html retains the fixed groups. Standalone Chromium and offline checks passed 10/20/30/40, shuffle, simulated retreat and recovery, and rotation beyond 40. Input is simulated. This review does not change the production classroom route. See public/phase-4a4/README.md and assets.json.

Review 2: four-legged bear patrol, woodpecker side flight, squirrel hops to the left edge, new foreground rock for hedgehog and mushroom, chipmunk refuge at the pond rock. Checked hide endpoints and Chromium served/offline controls at all three densities. Procedural animation and simulated input remain under review.

V4 was approved as the visual baseline. Open /phase-4a4/ and select 6, 12 or 18 animals. The original /phase-4a3/ route remains unchanged.
Added twelve transparent WebP illustrations, procedural motion and species-specific hiding. Movement uses bounded paths and neighbour spacing for roaming ground animals. Short overlaps during escape remain possible.
Chromium (served and offline) passed all three counts, 60 simulated seconds of position checks per count, hide, recovery, interrupted hide, pause and reduced motion. No real microphone, production integration, CI or projector validation in this review.

Previous phase: **Phase 4A.3 — visual review build 4** 

Build 4 refines tree branching and leaf clusters, and scales the mascot to 1.32em. Standalone and offline smoke tests passed.

Build 3 adds a session-stable randomized grove, a young dragon mark and timed animal reactions. Scoped to the review route. Chromium interactive and offline checks passed.

Build 2 adds atmospheric valley depth, asymmetric tree placement, 12–22% smaller actors and staggered 830 ms sprout alerts that cancel on quiet. Standalone and offline smoke checks repeated in Chromium.

Open /phase-4a3/ from the static export or serve public/phase-4a3/ directly.
This standalone study uses synthetic controls (1 calm, 2 loud, 3 recover).
No microphone, progress writes or changes to the classroom route.
The scene combines painted scenery with independently layered cover and procedural character poses based on the six prototype illustrations.
Chromium smoke checks passed on the standalone files and the embedded offline version (pause, hide, recover, reversal and reduced motion). 
Pending: art approval, final drawn motion cycles, engine integration, repository CI, real classroom sound and projector testing.

## Phase 4A.2 (shipped)

## Summary

Phase 4A.2: Portal tooltips, Scheme B brand assets, capsule timer + unified Lucide HUD, true immersive chrome hide, activity-zone distribution / soft separation, foot-contact shadows. See `docs/PHASE_4A2_EXPERIENCE_REVIEW.md`.

## Phase 4A.2 checklist

| Item | Status |
| --- | --- |
| Tooltip portal + placement (top↓ / bottom↑ / auto) | Done |
| Scheme B logo / favicon / apple-touch + metadata | Done |
| Timer capsule aligned with controls | Done |
| discoveryLabel in timer progress popover | Done |
| True immersive hide (no peek residual controls) | Done |
| Slot-aware destinations + soft separation | Done |
| Pause freezes locomotion + body CSS | Done |
| Ground foot shadows (air exempt) | Done |
| Screenshots + review doc | Done |
| lint / typecheck / test / build | Done |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **23 files, 120 tests** |
| build | Pass | Next.js 15.5.29 |
| GitHub Actions | **Pass** | [CI #17](https://github.com/leihcsky/shycritters/actions/runs/49830477683) (`bbd98ef`) |

## Screenshots

See `docs/PHASE_4A2_EXPERIENCE_REVIEW.md` and `docs/screenshots/phase-4a2-*.png`. Brand previews also under `/public/brand/preview-*.png`.

## Unverified on device

Projector density soak, OS reduced-motion pairing, product-recorded immersive hide video, real-device favicon clarity at 16px.

## Out of scope

Phase 4B ocean/starry / 32 creatures; Phase 5 demo/share/SEO; login / payments; final multi-frame sprite locomotion art.
