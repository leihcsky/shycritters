# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 4A（shipped）**

## Summary

Phase 4A: prerequisite persistence fixes (content-first LS↔IDB prefer, ephemeral isolated memory, delete on write queue, resident noise feedback) plus forest visual acceptance via `?phase4a=` fixtures. See `docs/PHASE_4A_VISUAL_REVIEW.md`.

## Phase 4A checklist

| Item | Status |
| --- | --- |
| Migration prefer: content score before revision; ties keep IDB | Done |
| Migration put/abort failure keeps LS + clear error | Done |
| Ephemeral isolated progress; no IDB; no durable Saved | Done |
| deleteClass on per-class write queue; in-flight put cannot resurrect | Done |
| Class create/rename/switch rollback on meta failure | Done |
| Multi-tab heartbeat warning surfaced | Done |
| Permanent residents share Shy/Gentle/Sleepy visuals | Done |
| Regression tests (prefer, migrate abort, ephemeral, delete race) | Done |
| Forest visual fixtures + screenshots + review doc | Done |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **22 files, 113 tests** |
| build | Pass | Next.js 15.5.29 static export |
| GitHub Actions | **Pass** | [CI #13](https://github.com/leihcsky/shycritters/actions/runs/49745288034) (`201a0a5`) |

## Screenshots

See `docs/PHASE_4A_VISUAL_REVIEW.md` and `docs/screenshots/phase-4a-*.png`.

## Unverified on device

Projector density, real Chromebook/iPad aspect ratios, OS reduced-motion pairing, multi-tab conflict UX under load.

## Out of scope

Phase 4B+ ocean/starry / 32 creatures; Phase 5 demo/share/SEO; login / payments; art redesign.
