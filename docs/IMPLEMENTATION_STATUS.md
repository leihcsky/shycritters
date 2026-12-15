# Implementation Status — ShyCritters

Updated: 2026-12-15  
Current phase: **Phase 0B（待验收）**

## Summary

Phase 0B foundation is implemented: Next.js static export for Cloudflare Pages, typed module boundaries, manifest-based assets with marked DEV placeholders, immersive classroom UI skeleton, simulated volume input, Vitest coverage for pure logic, and GitHub Actions CI.

Formal art is **not** complete and is **not** marked done. Placeholders must be replaced via manifests before release.

## Architecture

```
src/
  app/                     # Next.js App Router (static export)
  components/classroom/    # Immersive shell, scene, teacher controls
  lib/
    audio-engine/          # Volume math + simulated source (mic = Phase 1)
    noise-policy/          # Threshold / over / recover pure policy
    session-engine/        # idle→requesting→running→paused/… state machine
    creature-registry/     # Forest six definitions
    scene-renderer/        # Activity-zone layout helpers
    class-store/           # Versioned localStorage-backed class/settings
    demo-engine/           # Stub (Phase 5)
    share-card/            # Stub (Phase 5)
    assets/                # Manifest loaders + placeholder factories
    types/                 # Shared domain types
public/assets/
  manifests/               # Scene + creature JSON (swap art without code)
  placeholders/            # DEV PLACEHOLDER SVGs only
```

**Deploy:** `npm run build` → `out/` → Cloudflare Pages. Config: `next.config.ts` (`output: "export"`), `wrangler.toml`, `public/_headers`.

**Data:** No Worker/D1/KV/R2. Client-only. Settings/classes in versioned localStorage keys; IndexedDB progress wiring reserved for Phase 3.

## Phase 0B checklist

| Item | Status | Notes |
| --- | --- | --- |
| Repo review / init Next.js + TS | Done | App Router, React 19, Node ≥20 |
| Cloudflare static deploy config | Done | `output: "export"`, `_headers`, `wrangler.toml` |
| Module boundaries | Done | audio / noise / session / creatures / scene / class / demo / share |
| Asset manifests + replaceability | Done | JSON manifests; `placeholder: true` on all current art |
| Immersive classroom skeleton | Done | Full-bleed scene, floating teacher controls, panels |
| Simulated volume interface | Done | Patterns + manual slider; no mic |
| Test framework | Done | Vitest unit tests for pure modules |
| CI | Done | `.github/workflows/ci.yml` lint/typecheck/test/build |
| `IMPLEMENTATION_STATUS.md` | Done | This file |

## Explicitly out of scope (not started as full features)

- Phase 1: live `getUserMedia` mic engine, Discovery timing, Shy/Gentle/Sleepy feedback
- Phase 2: egg / Hatch Mode
- Phase 3: full class/codex/habitat persistence UX + IndexedDB
- Phase 4: ocean / starry habitats & full 32 roster
- Phase 5: Demo walkthrough, share cards, SEO pages beyond home skeleton
- Phase 6: teacher trials

Stubs exist for `demo-engine` and `share-card` so imports/boundaries are stable.

## Test commands & results

```bash
npm install
npm run lint
npm run typecheck
npm run test
npm run build
# or
npm run ci
```

| Check | Result | Notes |
| --- | --- | --- |
| `npm run test` | Pass | 9 files, 28 tests passed (Vitest 2.1.9) |
| `npm run typecheck` | Pass | `tsc --noEmit` clean |
| `npm run lint` | Pass | No ESLint warnings or errors |
| `npm run build` | Pass | Static export to `out/` (4 pages); Next.js 15.5.29 |

> Local verification run on Windows 2026-12-15. **Simulated tests ≠ real device / classroom mic tests.**

## Placeholders / Batch 01 art

- **Batch 01 merged** into schema manifests (`placeholder: false`, `quality` tags retained).
- Flat inventory: `public/assets/manifest.json`.
- Schema: `public/assets/manifests/{scenes,creatures,eggs,decor}/`.
- DEV SVGs under `placeholders/` remain last-resort only.
- Per `docs/ASSET_QA.md`: meadow is a new background variant; eggs are design variants not hatch stages; env/eggs are low-res sheet cutouts. **Not** final projector-ready art.

## Open issues / blockers

1. **Formal art not in repo yet** — swap via `public/assets/manifests/**` when delivered.
2. **Real microphone path** — deferred to Phase 1; Start currently advances via simulated source.
3. **IndexedDB** — class progress API is in-memory + localStorage; full IDB in Phase 3.
4. **Projection / FPS validation** — not tested on classroom hardware.
5. **Agent shell flakiness on Windows** — if CI is green, treat CI as source of truth until local shell is confirmed.

## Acceptance ask

Please review Phase 0B architecture, UI skeleton, manifests, tests, and CI. Approve before Phase 1 (live audio + Discovery).
