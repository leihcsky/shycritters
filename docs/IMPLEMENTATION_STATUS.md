# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 3.1（shipped）**

## Summary

Phase 3.1: awaited IndexedDB persistence with per-class write serialization and revision protection; safe LS→IDB migration (delete LS only after successful put); hydration gate before Start/Continue/class mutations; SceneViewport renders permanent residents + unlocked decor; Habitat fully grown state; class CRUD respects storage failures / deleted-class write ignore. fake-indexeddb covers real async paths.

## Phase 3.1 checklist

| Item | Status |
| --- | --- |
| `persistProgressAsync` awaits IDB; no fake ok:true | Done |
| Egg save / hatch / discard / class delete await results | Done |
| Saving / Saved / Save failed UI | Done |
| Per-class write queue + revision anti-stale | Done |
| IDB abort / close / open failure handled | Done |
| Migration deletes LS only after successful put | Done |
| Missing vs read failure distinguished | Done |
| Never overwrite richer IDB with older LS | Done |
| Hydration gate + retry / ephemeral mode | Done |
| Scene residents + decor (independent of discovery) | Done |
| Habitat fully grown (no fake next-decor target) | Done |
| Class CRUD storage failure + deleted-id write ignore | Done |
| Multi-tab heartbeat warning (best-effort) | Done |
| fake-indexeddb async regression tests | Done |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **20 files, 101 tests** (incl. `idb-progress.test.ts` + habitat layout) |
| build | Pass | Next.js 15.5.29 static export |
| GitHub Actions | **Pass** | [CI #11](https://github.com/leihcsky/shycritters/actions/runs/49726322949) (`8272e8a`, ~54s) |

## Screenshots

- `docs/screenshots/phase-3.1-habitat-panel.png` — Habitat panel after hydration (decor progress, locked list, residents empty on fresh class).
- `docs/screenshots/phase-3.1-classroom.png` — Same classroom viewport with Habitat open (scene + panel).

## Unverified on device

Real Safari/Chromebook IndexedDB quota, multi-tab conflict UX, projector density with 8 residents, long migration from large Phase 2.1 LS blobs.

## Out of scope

Phase 4 multi-habitat / 32 creatures; Phase 5 demo/share/SEO; login / payments; art redesign.
