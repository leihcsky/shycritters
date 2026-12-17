# Phase 4A.5 — Production integration (4A.5.1 + 4A.5.2)

Updated: 2026-12-17  
Branch: `feature/phase-4a5-integration`  
Scope: Replace the classroom meadow with the approved Phase 4A.4 canvas, wire real session/audio/discovery. No ocean/starry; no new species beyond the 18; demo pages under `/phase-4a4/` kept for regression.

## Architecture

| Piece | Role |
| --- | --- |
| `src/lib/meadow-engine/` | Canvas runtime (meadow.js + lab.js drawing/herd), 1600×900, rAF |
| `MeadowScene.tsx` | React bridge — mount/stop/sync only; no per-frame setState |
| `ClassroomShell` | Sole business owner — mic, timer, discovery, hatch, class store |
| `public/phase-4a4/` | Unchanged visual reference + art assets |

No iframe. No dual animation loops. Art URLs remain `/phase-4a4/art/*.webp`.

## Creature IDs

Kebab-case product ids (`leaf-fox`) map to snake-case art (`leaf_fox`) via `ART_ID_BY_CREATURE_ID`. Original six ids unchanged; twelve new forest residents added. Frog / woodpecker stay single-instance on screen.

## Discovery

- First appear / subsequent intervals still come from teacher settings (default 15s / 120s) — **not** the lab 4s timer.
- Prefer unknown species for the codex; afterwards allow repeat instances of the same species.
- On-screen cap (`MEADOW_MAX_VISIBLE` = 40) is separate from cumulative discovery count.

## Noise / pause

| Feedback | Meadow engine |
| --- | --- |
| Shy + loud | `noise` (alert + hide / refuge) |
| Gentle + loud | freeze locomotion |
| Sleepy + loud | rest pose |
| Calm / recovered | return same instances |

Pause freezes the meadow clock with the session phase.

## Checks

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

Local: 24 files / 122 tests; static export build OK.

## Unverified on device

Real microphone grant/deny on Chromebook/iPad, 60-minute soak, projector density at 40, hatch reveal against meadow lighting, product video of hide/recover.
