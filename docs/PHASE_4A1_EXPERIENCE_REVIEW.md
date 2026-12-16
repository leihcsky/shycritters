# Phase 4A.1 — Immersive scene & creature experience

Updated: 2026-12-16  
Scope: behavior engine, relative scale + depth, Lucide HUD, auto-hide, density fixtures. No new species; no ocean/starry.

## How it works

### Creature Behavior Engine

- Module: `src/lib/scene-renderer/behavior.ts`
- Layer: `src/components/classroom/LivingCreatures.tsx` (rAF + DOM transforms)
- Locomotion (x/y/facing) is **decoupled** from body CSS loops (walk/hop/bob/fly)
- Behaviors: idle, observe, walk, hop, fly, turn, hide, rest
- Per-creature profiles live on `CreatureDefinition` (`forest-six.ts`)
- Noise feedback only changes presentation (hide / pause / rest) — never deletes residents or decor
- Reduced Motion freezes locomotion; body loops pause via CSS

**Not claimed as final walk cycles.** Static cutouts still use CSS squash/bob while translating. Sprite sheets / multi-frame are reserved via `animationProfile`.

### Size & depth

| Creature | baseScale (vs Leaf Fox) | movement |
| --- | --- | --- |
| Mushroom Sprite | 0.55 | short-hop |
| Sky Chirper | 0.65 | fly (mid-air) |
| Cloud Bunny | 0.75 | hop (low-air) |
| Leaf Fox | 1.00 | ground walk + observe |
| Moss Dragon | 1.35 | slow walk |
| Firefly Deer | 1.55 | slow elegant walk |

Depth scale multiplies `baseScale` by Y (far smaller, near larger). Z-index follows Y for soft occlusion. Individual instances get ±4% stable jitter.

### HUD

- Lucide circular / capsule controls (`ClassroomHud.tsx`)
- Layout: brand+class (TL) · timer+fullscreen (TR) · help (BL) · Reset/Start/Pause/End/Settings (BC) · Habitat/Codex (BR)
- Brand is compact pill + reserved `/public/brand/` slots (no invented final logo)
- Auto-hide after **5s** idle while `running` and no panels / errors / hatch UI
- Pointer / keyboard restores chrome; audio & progress continue while hidden

### Save status

Shown only for: loading, hydrate error, ephemeral (“Not saving”), persist **error** (+ Retry).  
Normal **Saved** no longer stays on the main HUD.

### Density fixtures (ephemeral — no IDB writes)

```text
/?phase4a=empty
/?phase4a=six
/?phase4a=d5|d10|d20|d40|d60
/?phase4a=noise
```

Production soft visible cap: **16** (`DEFAULT_MAX_VISIBLE_ACTORS` / `MAX_VISIBLE_RESIDENTS`). Density fixtures raise `maxVisible` to N for review.

## Screenshots

| File | Content |
| --- | --- |
| `docs/screenshots/phase-4a1-empty.png` | Empty clearing + new HUD |
| `docs/screenshots/phase-4a1-six-sizes.png` | Six species size / zone contrast |
| `docs/screenshots/phase-4a1-hud-visible.png` / `phase-4a1-hud-hidden.png` | HUD present vs auto-hidden |
| `docs/screenshots/phase-4a1-noise-hud.png` | Shy hide + Lucide controls |
| `docs/screenshots/phase-4a1-d20.png` | 20 residents |
| `docs/screenshots/phase-4a1-d40.png` | 40 residents |

### Short video

Screen recording was not captured in the agent environment. Product can record from the fixtures above (recommend 10–15s of `six`, `d20`, and `noise` with a pause→resume to show auto-hide). Frames above cover the acceptance checklist stills.

## Performance notes (local static preview)

| Scenario | Actors drawn | Notes |
| --- | --- | --- |
| six | 6 | Comfortable; scale differences readable in DOM widths |
| d20 | 20 | Scene feels rich; some ground clustering |
| d40 | 40 | Heavier overlap on ground band; rAF still updates without React tree thrash |
| d60 | fixture ready | Not separately photographed; expect more overlap — keep production cap ≤16–24 until separation forces land |

Approach: CSS transform left/top + rAF engine (no per-frame React setState). Low-end strategy: keep `maxVisible` ≤16; Reduced Motion disables locomotion.

## Known limitations

1. **High-density clustering** on the ground strip (especially 20–40) — need soft separation / better wander targets next.
2. **Body animation** is still CSS loops on prototype cutouts, not sprite locomotion.
3. **Pond avoidance** is a simple AABB; animals may skirt oddly.
4. **DEV badge** + ephemeral chip remain visible during review (intentional for fixtures).
5. **Session SFX** toggled via Settings (`defaultSfxMuted` also applies mid-session).
6. Real Chromebook / projector / 60‑minute soak not run in this pass.

## Formal animation art needs (next)

- Walk / hop / fly **sprite sheets** or 2–4 frame cycles per forest six
- Clearer foot contact + silhouette contrast (esp. Moss Dragon vs foliage)
- Optional shadow disks under feet for grounding
- Keep anchors in manifests; engine already reads `groundAnchor`

## Out of scope

Ocean / starry, 32 creatures, Phase 4B+, share/SEO/login/pay.
