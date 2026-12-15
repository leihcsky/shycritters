# Implementation Status — ShyCritters

Updated: 2026-12-16  
Current phase: **Phase 1.1.1（shipped）**

## Summary

Phase 1.1.1 minimal fixes: stale Start epochs must not stop the global engine; same-source start races must not kill the newer start; CalibrationSession.cancel settles run(); calibration only when idle; mild over-timer includes clear-over time; noise/recover timers reset on pause / background / sample gaps.

## Phase 1.1.1 checklist

| Item | Status |
| --- | --- |
| Stale `handleStart` epoch skips `engine.stop()` | Done |
| `DefaultAudioEngine` stale start does not stop newer same-source start | Done |
| Mic graph init errors release local stream/context | Done |
| `CalibrationSession.cancel()` settles `run()` | Done |
| Timeout covers auth wait; late grant stopped | Done |
| Calibration disabled while running/paused/requesting | Done |
| Start blocked while calibrating | Done |
| Mild timer accumulates all over-limit; clear timer only clear-over | Done |
| Pause / hidden / invalid sample resets continuous noise timers | Done |
| Regression tests for races, cancel, mixed noise, pause/gap | Done |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | Narrowed `CalibrationResult` access in calibration-session tests |
| lint | Pass | No ESLint warnings or errors |
| test | Pass | **15 files, 62 tests** |
| build | Pass | Next.js 15.5.29 static export |
| GitHub Actions | Confirm after push | |

## Unverified on device

Real mic rapid Start/Stop/Start, calibration cancel during permission prompt, projector long-run.

## Out of scope

Phase 2 eggs / hatch / habitat; art redesign.
