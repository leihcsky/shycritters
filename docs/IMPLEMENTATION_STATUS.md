# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 4A.1（shipped）**

## Summary

Phase 4A.1: Creature Behavior Engine (rAF locomotion + CSS body loops), relative scale / depth, Lucide immersive HUD with 5s auto-hide, compact brand + reserved `/public/brand/` slots, save chip only for important states, density fixtures `six` / `d5`…`d60`. See `docs/PHASE_4A1_EXPERIENCE_REVIEW.md`.

## Phase 4A.1 checklist

| Item | Status |
| --- | --- |
| Compact brand + logo asset slots | Done |
| Saved not sticky; errors / ephemeral / loading kept | Done |
| Behavior engine (walk/hop/fly/idle/observe/turn/hide/rest) | Done |
| Per-creature profiles + scales | Done |
| Depth scale + anchor + z-order | Done |
| Lucide HUD layout | Done |
| HUD auto-hide (running, 5s) | Done |
| Density fixtures 5–60 + screenshots | Done |
| Protect noise / hatch / IDB / reduced motion | Done |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **23 files, 118 tests** (+ behavior engine) |
| build | Pass | Next.js 15.5.29 + lucide-react |
| GitHub Actions | **Pass** | [CI #15](https://github.com/leihcsky/shycritters/actions/runs/49761525122) (`7c5d8e4`) |

## Screenshots

See `docs/PHASE_4A1_EXPERIENCE_REVIEW.md` and `docs/screenshots/phase-4a1-*.png`.

## Unverified on device

Projector density at 20+, Chromebook 60‑minute soak, true fullscreen + auto-hide, OS reduced-motion pairing, short product video capture.

## Out of scope

Phase 4B ocean/starry / 32 creatures; Phase 5 demo/share/SEO; login / payments; final brand logo art; sprite-sheet locomotion.
