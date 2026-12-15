# Implementation Status — ShyCritters

Updated: 2026-12-15  
Current phase: **Phase 1（待验收）**

## Summary

Phase 0B architecture retained. Phase 1 adds live microphone audio, calibration, Discovery gameplay, Shy/Gentle/Sleepy feedback, differentiated CSS creature motions, teacher settings, mute, and fullscreen/CSS immersive mode.

Batch 01 prototype art is wired via merged manifests. **Not** production-final art.

## CI (before Phase 1 work)

Latest `main` CI at kickoff: **success** — https://github.com/leihcsky/shycritters/actions/runs/49570182953 (`ae63944`).

## Architecture (unchanged boundaries)

```
src/lib/audio-engine/     # mic + simulate + calibration + lifecycle
src/lib/noise-policy/     # threshold / over / recover
src/lib/session-engine/   # state machine + discovery tick + feedback
src/lib/creature-registry/
src/lib/scene-renderer/
src/lib/class-store/
src/components/classroom/ # immersive shell, settings, motions
```

No Worker/D1/KV/R2. Static export → Cloudflare Pages.

## Phase 1 checklist

| Item | Status | Notes |
| --- | --- | --- |
| Real microphone (getUserMedia + Web Audio) | Done | echoCancellation/NS/AGC requested off; settings inspected |
| RMS → dBFS → relative 0–100 + 100ms / 300ms smooth | Done | Not labeled as dB SPL |
| Thresholds + mild/clear over + recover | Done | 3s / 1s(+20) / recover −5 for 2s |
| Calibration (5s quiet + 5s talk) | Done | Contrast/clipping retry; clear on device mismatch |
| Engine lifecycle (re-start, cancel during grant, disconnect, release) | Done | Generation tokens; tracks stopped on stop/unmount |
| Discovery appear / hide / recover | Done | First 15s then 60/120/300; idempotent ids; no score loss |
| Shy / Gentle / Sleepy | Done | hide / pause motion / rest |
| Distinct creature motions | Done | walk / hop / bob / fly CSS (not frame animation) |
| Teacher settings + mute + pause/resume/reset + fullscreen | Done | CSS immersive fallback |
| Automated tests | Done | See below |
| Real mic / aspect / fullscreen / long-run tests | Partial | See unverified |

## Out of scope (not built)

- Phase 2 egg / Hatch Mode
- Phase 3 full class CRUD, codex, habitat growth, IndexedDB
- Phase 4–6 habitats, demo, SEO pages, teacher trials

## Test commands & results

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| `npm run test` | Pass | 13 files, **46** tests |
| `npm run typecheck` | Pass | |
| `npm run lint` | Pass | |
| `npm run build` | Pass | Static `out/` |

Unit coverage includes: volume math, simulator spikes/jitter, noise policy, calibration contrast/clipping, engine start/stop/cancel, discovery timing, shy/gentle/sleepy, no accumulate when muted/hidden/over, distinct motions.

## Screenshots

See `docs/screenshots/` (captured from local/dev or static preview when available):

| File | What |
| --- | --- |
| `phase1-idle-scene.png` | Immersive meadow + empty/session chrome |
| `phase1-settings.png` | Teacher settings panel |
| `phase1-sim-discovery.png` | Simulated input path (if captured) |

If a file is missing, treat that capture as **not verified in-agent** and re-capture locally with `npm run dev`.

## Manual / device verification

| Item | Status |
| --- | --- |
| Real classroom microphone | **Not verified in this agent environment** |
| Permission deny / no-device UX on hardware | Code paths covered; **device untested** |
| Device disconnect mid-session | Handler present; **device untested** |
| Background tab / sleep (no backfill) | Unit + `visibilityState`; **long sleep untested** |
| Fullscreen API + CSS fallback | Implemented; **projector untested** |
| 16:9 / 16:10 / 4:3 / Chromebook / iPad | CSS safe-area + cover scene; **not measured on devices** |
| Continuous 60-minute run / FPS | **Not run** |
| Green-on-green contrast of Moss Dragon | **Pending projector QA** (ASSET_QA) |
| Production art quality | Prototype only — do not mark final |

## Known issues

1. Calibration during an active Discovery session opens a second mic stream briefly — stop/restart session after calibrating if levels look odd.
2. Default session starts **muted** (PRD); teachers must Unmute for Discovery to accumulate.
3. Egg / hatch assets exist in repo but are unused until Phase 2.
4. Class create/rename/delete UI still Phase 3.
5. Creature motion is CSS transform only (per ASSET_BATCH_01 — no frame animation claimed).

## Acceptance ask

Please review Phase 1 audio + Discovery + feedback + settings on a real mic and classroom display. Approve before Phase 2 (eggs / Hatch Mode).
