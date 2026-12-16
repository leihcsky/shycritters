# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 2.1（shipped）**

## Summary

Phase 2.1 targeted fixes on top of Phase 2 hatch: unfinished-egg autosave (create / 5s / stage / pause / end / hide — not every tick), `HatchRecord` + `completeHatch` idempotency, Hatch Mode isolation from Discovery, Continue/Discard with confirm, reveal sprite + defer/re-show, class-history reward preference, resume clock re-anchor.

## Phase 2.1 checklist

| Item | Status |
| --- | --- |
| Save egg on create; autosave ≤5s + stage/pause/end/hide | Done |
| Restore eggId / reward / variant / targets / kind / scene / mode | Done |
| No reward re-roll on refresh | Done |
| No localStorage write every gameplay tick | Done |
| `HatchRecord` keyed by eggId; discoveries separate | Done |
| Unified `completeHatch` (hatches + discovery + clear pending) | Done |
| Storage failure / duplicate / legacy migration handled | Done |
| Hatch Mode skips ordinary Discovery | Done |
| Mid-session settings rules documented in Settings UI | Done |
| Continue hatching / Discard egg (+ confirm) | Done |
| Reveal shows sprite + name; dismiss/defer/re-show; remove egg | Done |
| Formal stage-art swap via `resolveEggSprite` + manifest.stages | Done |
| Resume / hidden gap does not backfill effective time | Done |
| Habitat / full codex UI | Deferred (Phase 3) |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **17 files, 86 tests** |
| build | Pass | Next.js 15.5.29 static export |
| GitHub Actions | Pass | [run 49684447721](https://github.com/leihcsky/shycritters/actions/runs/49684447721) |

## Unverified on device

Real refresh mid-hatch, projector reveal readability, quota-exceeded UX, long background resume on Chromebook.

## Out of scope

Phase 3 class/codex/habitat UI; Phase 4 multi-habitat; Phase 5 demo/share/SEO; art redesign.
