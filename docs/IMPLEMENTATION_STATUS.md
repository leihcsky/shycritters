# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 3（shipped）**

## Summary

Phase 3: class CRUD with isolation, codex, hatch→habitat residents (eggId idempotent), decor growth (10 min + remainder), IndexedDB progress persistence (settings stay in localStorage). Includes Phase 3 prerequisite fixes: audio release on Hatch Finish, discard guards, save-failure backoff, completeHatch pending match, visibility re-anchor.

## Phase 3 prerequisites

| Item | Status |
| --- | --- |
| Stop mic/engine on Hatch Finish / completed|ended|error | Done |
| Discard clears session + blocks autosave resurrection | Done |
| End → Discard → Refresh regression | Done |
| Autosave failure backoff (not every tick) | Done |
| Hatch persist failure + retry (`completeHatchAsync`) | Done |
| `completeHatch` clears pending only when eggId matches | Done |
| No duplicate residents for same eggId | Done |
| Visible again: re-anchor clock, drop stale sample | Done |

## Phase 3 checklist

| Item | Status |
| --- | --- |
| 3A Class create / rename / switch / delete (+ confirm) | Done |
| Active session blocks class switch | Done |
| Progress isolated per class | Done |
| IndexedDB progress + LS→IDB migration (settings in LS) | Done |
| 3B Codex: discovered/undiscovered, silhouette, date/source | Done |
| Species dedupe by creatureId (≠ resident count) | Done |
| 3C Residents from HatchRecord (eggId idempotent) | Done |
| Backfill residents from Phase 2.1 hatches | Done |
| 3D Decor unlock every 600s effective; remainder across sessions | Done |
| Growth idempotent per sessionSeed | Done |
| Phase 4 / Demo / share / login | Out of scope |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **18 files, 91 tests** |
| build | Pass | Next.js 15.5.29 static export |
| GitHub Actions | Pass | [run 49708889508](https://github.com/leihcsky/shycritters/actions/runs/49708889508) |

## Unverified on device

IndexedDB on locked-down school Chromebooks, class switch mid-pause UX, projector habitat/codex readability, long multi-session decor unlock.

## Out of scope

Phase 4 multi-habitat art; Phase 5 demo/share/SEO; login / paid / shop systems; art redesign.
