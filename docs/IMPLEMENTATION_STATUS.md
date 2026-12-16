# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 4A.2（shipped）**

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
