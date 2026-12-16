# Phase 4A.2 — UI & scene polish

Updated: 2026-12-16  
Scope: tooltip portal, Scheme B brand, HUD capsule timer + true immersive hide, activity distribution / soft separation, foot-contact shadows. No new species; no ocean/starry; no Phase 5.

## What changed

### Tooltips

- `HudTooltip.tsx` portals labels to `document.body` (escapes `.shell { overflow: hidden }`)
- Top controls prefer **bottom**; bottom controls prefer **top**; auto-flips by viewport space
- No native `title` on HUD buttons (avoids double tooltips)
- Closed when chrome auto-hides (`tooltipsEnabled={!idleHidden}`)
- Hover, focus, and pointer interactions supported

### Brand (Scheme B)

| Asset | Path |
| --- | --- |
| Mark | `/brand/logo-mark.svg` |
| Lockup | `/brand/logo.svg` |
| Favicon SVG / ICO | `/brand/favicon.svg`, `/brand/favicon.ico` |
| Apple touch | `/brand/apple-touch-icon.png` |
| Previews | `/brand/preview-mark.png`, `/brand/preview-lockup.png` |

HUD uses compact mark + “ShyCritters” (no large white wordmark). Next.js `metadata.icons` wired in `app/layout.tsx`.

### HUD

- Unified 2.6rem circular buttons (shadow, stroke, Lucide 18/20 @ stroke 2)
- Timer is a horizontal capsule: Timer icon + `MM:SS`, same height as fullscreen
- `discoveryLabel` opens in a progress popover from the timer (still in aria copy)
- End uses Lucide `Square` (Stop) with “End session” tooltip
- **True immersive hide**: while `running` and idle 5s, the entire chrome layer fades — no residual Show controls / Fullscreen peek
- Activity (pointer / keyboard) restores chrome; Escape still exits fullscreen via the browser

### Behavior

- `pickPointInZone` always receives a stable per-actor `slotIndex`
- Destination picks try multiple slot offsets + soft min-distance scoring
- Soft separation among same-band actors after each tick
- Pond path avoidance: do not flip to the far shore mid-step; retarget same-side
- Turn resumes prior locomotion toward the existing target
- Session pause freezes locomotion **and** CSS body loops (`livingPaused`)

### Scene fusion

- Ground actors get a soft radial foot shadow; hop lift scales/opacity the shadow
- Fly / air-zone actors skip foot shadows (`data-air`)
- Living creatures drop the old global `drop-shadow` filter in favor of contact shadow
- `animationProfile` / flip / anchor pipeline unchanged for future sprite sheets

## Screenshots & fixtures

| File | Content |
| --- | --- |
| `docs/screenshots/phase-4a2-brand-mark.png` | Logo mark preview |
| `docs/screenshots/phase-4a2-brand-lockup.png` | Wordmark lockup preview |
| `docs/screenshots/phase-4a2-hud-timer.png` | Timer capsule aligned with fullscreen |
| `docs/screenshots/phase-4a2-tooltip-top.png` | Top control tooltip (downward) |
| `docs/screenshots/phase-4a2-tooltip-bottom.png` | Bottom control tooltip (upward) |
| `docs/screenshots/phase-4a2-hud-hidden.png` | Fully hidden chrome while running |
| `docs/screenshots/phase-4a2-d20.png` | Density 20 after sustained activity |
| `docs/screenshots/phase-4a2-d40.png` | Density 40 |
| `docs/screenshots/phase-4a2-d60.png` | Density 60 |

Fixtures: `/?phase4a=six`, `d20`, `d40`, `d60`, `noise`.

### Short video

Record locally: start Discovery → wait 5s for full HUD fade → move mouse to restore → toggle fullscreen. Product can attach the clip beside these stills.

## Checks

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

Protected: Shy / Gentle / Sleepy noise, mic lifecycle, hatch, class isolation, codex / habitat, IndexedDB, reduced motion.

## Known limits

- Soft separation + golden-ratio destination scatter improve spread, but **40–60** ground actors still show natural overlap in the ground band (accepted; not absolute non-overlap)
- Foot shadows are intentionally soft/low-opacity and can be hard to see on bright sand textures
- Prototype static art still uses CSS body loops (not final walk cycles)
- Immersive-hide product video should be recorded on a real display (stills captured; agent environment has no reliable screen recorder)
- Brand Scheme B SVG is product-confirmed direction; fine-tune strokes after real-device favicon check at 16px
