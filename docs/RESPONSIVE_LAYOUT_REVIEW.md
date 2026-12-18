# Responsive Layout Review — ShyCritters

Updated: 2026-12-18  
Scope: meadow scene aspect ratio, unified scene frame, HUD/panel mobile layout, display density, Playwright viewport verification.

## 1. Problem

On phone portrait (and other non-16:9 shells), the Whispering Meadow appeared vertically stretched: circular sun became an oval, pond became a tall ellipse, and creatures would inherit the same non-uniform CSS scale.

### Root cause

`MeadowEngine` always paints a fixed **1600×900** bitmap. Production CSS put `.viewport` / `.meadowCanvas` at `inset: 0; width/height: 100%`. That is correct for typical PC/projector 16:9 shells, but on phone portrait (~9:16) it stretched the art. The fix scopes letterboxing to portrait phones only and leaves desktop fill behavior alone.

Egg overlays use percentages of `.viewport`, so fixing only `object-fit` on the canvas without shrinking the viewport would have desynced the egg from the grass.

Desktop 16:9 / projector sizes were already close to correct (frame ratio ≈ 1.778) and were not the regression source.

## 2. Fix

| Area | Change |
| --- | --- |
| Scene frame | **Desktop/landscape unchanged** (`inset: 0` fill — full art on PC/projector). **Portrait phones only** letterbox a 16:9 frame so the meadow is not stretched |
| Canvas | Still fills the frame; frame is already 16:9 so fill is isometric |
| Coordinates | Egg + canvas remain children of the same frame — one mapping |
| Fallback | Without container queries, use `100dvh` / `100vw` formulas (same as phase-4a4 demo) |
| HUD | Narrow + portrait media queries: larger touch targets, panel width, brand ellipsis; portrait chrome tucked to letterbox edges |
| Density | `meadowMaxVisibleForFrame()` soft-caps drawn actors from frame size; does **not** change discoveries / residents / saves |
| Resize | `ResizeObserver` on the frame updates density only; `visualViewport` + orientation sync shell height CSS var — no mic restart, no progress reset |
| SEO | `overflow-x: clip`, content `max-width: min(46rem, 100%)`, Next `viewport` export |

## 3. Simulated viewport evidence (Playwright / Chromium)

Base URL: local `next dev` (`http://127.0.0.1:3000/`).  
Screenshots: `docs/responsive-screenshots/before/` and `.../after/`.  
Metrics JSON in each folder.

### Frame width/height ratio (target 16/9 ≈ 1.7778)

| Viewport | Before frame ratio | After frame ratio |
| --- | --- | --- |
| 360×800 | 0.45 (stretched) | 1.7778 |
| 390×844 | 0.462 | 1.7778 |
| 430×932 | 0.461 | 1.7778 |
| 844×390 | 2.164 | 1.7778 |
| 768×1024 | 0.75 | 1.7778 |
| 1024×768 | 1.333 | 1.7778 |
| 1366×768 | 1.779 | 1.7778 |
| 1920×1080 | 1.7778 | 1.7778 |

### Screenshot index

**Before (stretch visible on phones):**

- `before/phone-390x844-empty.png` — oval sun / tall pond
- `before/desktop-1920x1080-empty.png` — reference correct proportions

**After (letterboxed 16:9):**

- `after/phone-360x800-empty.png`, `phone-390x844-empty.png`, `phone-430x932-empty.png`
- `after/phone-land-844x390-empty.png`
- `after/tablet-768x1024-empty.png`, `tablet-land-1024x768-empty.png`
- `after/laptop-1366x768-empty.png`, `desktop-1920x1080-empty.png`
- Preview / settings: `*-preview.png`, `*-settings.png`
- Fixtures: `phone-390x844-hatch.png`, `phone-390x844-density20.png`, `desktop-1920x1080-hatch.png`, `desktop-1920x1080-density20.png`

### Automated checks

```bash
npx playwright test e2e/responsive-layout.spec.ts
```

Asserts ~16:9 frame/canvas on all listed viewports, no horizontal overflow, SEO H1/FAQ/Privacy reachable on 390×844, and orientation change does not remount the classroom shell.

Unit: `src/lib/meadow-engine/display-density.test.ts`.

## 4. Real-device testing (not run in this pass)

| Device / browser | Status |
| --- | --- |
| Physical iPhone Safari | **Not verified** |
| Physical Android Chrome | **Not verified** |
| iPad Safari | **Not verified** |
| Classroom projector + Chromebook | **Not verified** |
| True Fullscreen API on iOS | **Not verified** (CSS immersive fallback exists) |

Simulated Chromium viewports ≠ real device pixel ratios, safe-area insets, or dynamic toolbars. Please re-check on at least one phone portrait + landscape before calling classroom QA done.

## 5. Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
node scripts/responsive-screenshots.mjs after http://127.0.0.1:3000/
```

## 6. Out of scope

- No meadow art redesign
- No ocean / starry scenes
- No change to discovery totals or permanent resident data
- Guides / comparison SEO landing pages still deferred
