# Implementation Status — ShyCritters

Updated: 2026-12-17  
Current phase: **Phase 4A.5.1 + 4A.5.2（integration branch）**  
Branch: `feature/phase-4a5-integration`

## Summary

Classroom home now uses the approved Phase 4A.4 Whispering Meadow canvas (`MeadowEngine` + `MeadowScene`). Forest roster expanded to **18** creatures. Discovery supports repeat instances; on-screen cap 40. Real mic / session / hatch / class store remain the only business sources. Standalone `/phase-4a4/` demos kept for regression. See `docs/PHASE_4A5_INTEGRATION.md`.

## Phase 4A.5.1 / 4A.5.2 checklist

| Item | Status |
| --- | --- |
| Extract meadow.js / lab.js → meadow-engine | Done |
| Homepage meadow (no yellow prairie / no iframe) | Done |
| Single rAF loop; React sync only | Done |
| Registry 18 + ID map | Done |
| Discovery 15s/120s; multi-instance | Done |
| Shy / Gentle / Sleepy → meadow feedback | Done |
| Pause / resume sync | Done |
| Sprout mark on HUD | Done |
| Demo lab controls not on production HUD | Done |
| lint / typecheck / test / build | Pass locally |
| Product device / mic acceptance | Pending |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| typecheck | Pass | |
| lint | Pass | |
| test | Pass | **24 files, 122 tests** |
| build | Pass | Static export; first load ~145 kB |

## Unverified on device

Real microphone grant/deny, Chromebook/iPad layout, projector at 40 actors, long soak, hatch reveal on meadow.

## Out of scope (this slice)

Ocean / starry; new species beyond 18; production deploy; redesign of approved meadow art.
