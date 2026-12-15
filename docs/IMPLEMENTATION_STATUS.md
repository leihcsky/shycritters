# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 1.1（已验证，待复审）**

## Summary

Phase 1.1 targeted fixes after Phase 1 code review: audio start/stop race isolation, sample-freshness gated Discovery timing, separate mild/clear over-threshold timers, exclusive calibration lifecycle, SFX-vs-mic mute semantics, and clearer classroom-activity volume limits.

Architecture and visual direction unchanged. No eggs / codex / habitat work.

## CI before Phase 1.1

Latest `main` at kickoff: **success** — https://github.com/leihcsky/shycritters/actions/runs/49575181974 (`f307b07`).

## Phase 1.1 fixes

| ID | Fix |
| --- | --- |
| P0-01 | `DefaultAudioEngine` cancelled starts only stop the awaited source; mic graphs are generation-local and dispose only themselves |
| P0-02 | Discovery requires fresh valid samples (`evaluateSampleFreshness`); no stale level reuse; no backfill after gaps |
| P1-01 | Separate `mildOverElapsedMs` / `clearOverElapsedMs`; clear spike cannot inherit mild timer; recovery band accumulates |
| P1-02 | `CalibrationSession` exclusive mic; classroom engine stopped first; cancel/timeout/cleanup; device mismatch clears calibration |
| P1-03 | Default mute = **SFX**; Start + mic grant begins Discovery immediately; PRD updated |
| P1-04 | Silent/Independent/Partner use distinct comfort limits (35/60/75); UI says “comfort volume limit” |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| lint | Pass | No ESLint warnings or errors |
| typecheck | Pass | `tsc --noEmit` clean |
| test | **58 passed** (14 files) | Includes race / freshness / dual-timer / sfx / calibration tests |
| build | Pass | Next.js 15 static export OK |

## Screenshots

`docs/screenshots/` — refreshed 2026-12-16 after Phase 1.1 UI (comfort limit label, SFX Off, no Unmute):

| File | What |
| --- | --- |
| `phase1-idle-scene.png` | Immersive meadow (unchanged from Phase 1) |
| `phase1-settings.png` | Settings with comfort limit + SFX mute labels |
| `phase1-sim-discovery.png` | Sim discovery running; SFX Off (no Unmute) |

## Manual / unverified

| Item | Status |
| --- | --- |
| Real mic rapid Start/Stop/Start on hardware | Code + unit covered; **device untested** |
| Calibration cancel mid-flight on device | Unit/session API; **device untested** |
| Projector / 60-minute / FPS | **Not run** |
| GitHub Actions after push | Check after this commit lands on `main` |

## Out of scope

Phase 2+ eggs, hatch, full class CRUD, codex, habitat growth.

## Acceptance ask

Please re-review Phase 1.1 fixes above before authorizing Phase 2.
