# Implementation Status — ShyCritters

Updated: 2026-12-18  
Current phase: **Discovery rarity + unbounded finds**  
Branch: `main`

## Summary

Forest discovery no longer treats 40 animals as a gameplay ceiling. The same species may return; codex counts accumulate. MeadowEngine still draws a dynamic on-screen subset so the classroom scene stays readable. Four-tier rarity, independent hatch weights, diversity modifiers, and pity are documented in `docs/DISCOVERY_RARITY.md`.

Art direction and core volume-detection logic were not changed.

## Checklist

| Item | Status |
| --- | --- |
| Remove 40-find gameplay stop | Done |
| Repeats + unbounded cumulative counts | Done |
| Draw cap decoupled from discovery / residents | Done |
| 18-species four-tier rarity | Done |
| Discovery 60/28/10/2 and hatch 25/40/28/7 | Done |
| Unseen boost, recent down-weight, pity | Done |
| Classroom-safe rarity spawn cues | Done |
| Codex rarity / count / first date / source / progress | Done |
| Save migration v4, stable IDs, hatch idempotency | Done |
| Render stress 40/50/80/100/150 + adaptive draw | Done |
| Probability / migration / reward / cap tests | Done |

## Test commands & results

```bash
npm run lint && npm run typecheck && npm run test && npm run build
npx playwright test e2e/meadow-density.spec.ts
```

| Check | Result | Notes |
| --- | --- | --- |
| lint | Pass | |
| typecheck | Pass | |
| test | Pass | 27 files, 142 tests |
| meadow density e2e | Recorded | Headless FPS in `docs/meadow-density-metrics.json` |
| build | Pass | Static export |

## Compatibility

- Species IDs unchanged
- Pending eggs keep locked `rewardCreatureId`
- Hatch completion remains idempotent on `eggId`
- Permanent residents unchanged
- Legacy discoveries migrate with `count: 1`

## Unverified on device

Real classroom projector soak, physical low-end Chromebook (lab used 4× CPU throttle), teacher acceptance of pity pacing.
