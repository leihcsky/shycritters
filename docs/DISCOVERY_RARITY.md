# Discovery, rarity, and meadow draw capacity

Updated: 2026-12-18

This note records the live gameplay rules after the forest-eighteen rarity pass. Species IDs are unchanged. Microphone / volume detection is unchanged.

## Caps

| Layer | Limit | What happens at the limit |
| --- | --- | --- |
| Discovery / hatch rewards | None | Same species may appear again. Cumulative sightings keep counting. |
| Session creature list | None | Oldest instances stay in session state so Shy/Gentle/Sleepy restore still works. |
| Meadow draw | Dynamic, default desktop **40** | Only the newest instances are painted. Older actors leave the canvas. Rewards, codex counts, and permanent residents are not deleted. |
| Habitat residents | One per completed egg | Hatch idempotency on `eggId` is unchanged. |

Pond frog and woodpecker still occupy one fixed habitat each on the meadow. They can be discovered again after they leave the session list.

## Rarity map (18 forest species)

| Tier | Species |
| --- | --- |
| Common | Cloud Bunny, Squirrel, Hedgehog, Chipmunk, Leaf Fox, Sky Chirper |
| Uncommon | Raccoon, Badger, Woodpecker, Pond Frog, Butterfly |
| Rare | Forest Bear, Moss Moose, Woodland Wolf, Forest Owl |
| Legendary | Firefly Deer, Moss Dragon, Mushroom Sprite |

Weights live in `src/lib/creature-registry/rarity.ts`.

## Actual probability rules

Picks are **two-stage** and hash-deterministic from the session seed:

1. Choose a rarity tier using the pool weights, among tiers that still have eligible species.
2. Choose a species inside that tier. Each species starts at weight `1`, then:
   - class-unseen × `1.75`
   - one of the last two spawned species × `0.28`

Base tier weights (before unseen / recent modifiers):

| Pool | Common | Uncommon | Rare | Legendary |
| --- | --- | --- | --- | --- |
| Quiet discovery | 60% | 28% | 10% | 2% |
| Mystery hatch | 25% | 40% | 28% | 7% |

Unseen boost is **not** exclusive. A known species can still appear, which keeps repeats possible after the class has met everyone.

### Pity (evaluated, then enabled)

Pity forces the **tier pool**, not a named species. Randomness inside the forced pool remains.

| Pool | Rare-or-better pity | Legendary pity |
| --- | --- | --- |
| Discovery (this session) | After 12 finds with no rare/legendary, next find is rare or legendary (still 10:2) | After 28 finds with no legendary, next find is legendary |
| Hatch (class hatch history) | After 4 hatches with no rare/legendary, next egg is rare or legendary | After 9 hatches with no legendary, next egg is legendary |

A legendary resets both counters. A rare resets the rare counter only.

Hatch rewards stay locked on the egg at creation. Continue / refresh does not re-roll.

## Codex and saves

Class progress schema is version **4**.

- One codex row per species.
- `count` defaults to `1` for legacy rows.
- First `discoveredAt` and first `source` are never rewritten by later repeats.
- Repeat discoveries and later hatches increment `count` and update `lastDiscoveredAt`.
- Replaying the same `eggId` does not increment count or add a second resident.
- Undiscovered rows stay `???` with a silhouette.

## Spawn presentation

Discovery uses a short top cue, not a full-screen flash:

- Common / Uncommon: brief name chip
- Rare: warmer border, “Rare visitor”, slightly longer
- Legendary: cooler glow, “Legendary visitor”
- `prefers-reduced-motion` / Settings reduced motion: no entrance animation

Hatch reveal still uses the existing card, plus the rarity label.

## Meadow density measurements

Playwright Chromium, `?phase4a=dN`, 3.5s rAF sample. Raw rows: `docs/meadow-density-metrics.json`.

Playwright’s headless Chromium is slower than a headed desktop browser on the same machine (headed `d40` reported ~60 FPS). Headless numbers are the conservative lab reading.

| Profile | 40 | 50 | 80 | 100 | 150 |
| --- | --- | --- | --- | --- | --- |
| Desktop 1920×1080 FPS | 22.2 | 19.6 | 17.4 | 14.8 | 12.0 |
| Laptop 1366×768 FPS | 24.5 | 22.2 | 17.4 | 15.0 | 11.4 |
| Phone 390×844 FPS* | 26.4 | 22.2 | 16.7 | 14.5 | 12.2 |
| CPU 4× throttle FPS | 4.3 | 3.8 | 3.1 | 2.8 | 2.5 |

\*Density fixtures raise the draw cap to N, so the phone rows above paint N actors. Production phone letterbox still starts at 10.

JS heap stayed about **61–73 MB** across 40–150. Memory is not the limiter.

Settings click latency on unthrottled profiles stayed under **1.3 s** even at 150. CPU 4× throttle made Settings take **4.6–10 s**.

Visual crowding (headed desktop):

- **40**: readable meadow, some overlap, classroom-usable
- **80**: clustered piles, many silhouettes merge
- **150**: meadow floor filled; individuals hard to follow

### Chosen draw strategy

1. Discovery never stops because the canvas is full.
2. Frame-size targets stay: phone **10**, small tablet **14**, tablet landscape **22**, desktop **40**.
3. MeadowEngine paints the **newest** instances when over the cap, so a fresh hatch/discovery remains visible.
4. If rolling paint FPS stays below 24, the live draw cap steps down by 4 (floor 8). When FPS recovers above 48, the cap steps back up toward the frame target.
5. Density review URLs (`?phase4a=dN`) skip the FPS guard so stress scenes stay honest.

Raising the desktop default above 40 is not justified: 50 already costs FPS, and 80+ is visually crowded.
