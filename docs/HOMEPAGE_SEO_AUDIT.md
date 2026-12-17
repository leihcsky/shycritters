# Homepage SEO Audit — classroom noise meter

Date: 2026-12-18  
Scope: Homepage only (`/`). Target keyword: **classroom noise meter**. Audience: English-market teachers.  
Method: Live Google-style SERP via web search + full-page fetches of ranking competitors. Static export verified after build.

## 1. SERP & competitor analysis (sources)

### Search queries used

- `classroom noise meter`
- `classroom noise level monitor teachers free`

### Pages actually read (full body via fetch, not snippets only)

| Rank-ish source | URL | Notes |
| --- | --- | --- |
| Chalkbox | https://www.chalkbox.org/classroom/noise-meter/ | Traffic-light / bar meter; deep how-to + FAQ |
| Mate.tools | https://mate.tools/classroom-noise-meter | Traffic light; strong privacy / non-dB FAQ |
| Class Noise Monitor | https://classnoisemonitor.com/ | Animal + traffic + monster views; activity tables |
| ClassDojo | https://www.classdojo.com/toolkit/noisemeter/ | Thin marketing page; app ecosystem |
| Bouncy Balls | https://bouncyballs.org/ | Minimal copy; reactive bouncing UI |
| Shy Safari | https://www.shysafari.com/ | Reward-quiet animal scenes; closest product pattern |
| Classroom Quiet | https://classroomquiet.com/ | Habitat scenes; lesson activity write-ups |

Also surfaced in SERP synthesis (partially used for intent, not all fully re-fetched): freeclassroomtools.com, classroomnoise.live / RoomTone.

**Limitation:** SERP order can vary by locale/personalization. Analysis uses the URLs returned by the search tool on 2026-12-18, not a logged-in US Google screenshot. No competitor content was invented when a fetch failed.

### Search intent

Teachers want a **projector-ready, free or low-friction classroom noise meter** that:

1. Shows live room volume without student devices.
2. Explains privacy (no recording).
3. Explains why the scale is relative (not dB).
4. Helps set limits for silent / partner / group work.
5. Optionally makes quiet *rewarding* (animals, scenes) rather than only punitive (red lights / bouncing).

### Competitor content patterns

Almost every strong page covers:

- What a classroom noise meter is
- Start → mic → set limit → fullscreen
- Relative 0–100 vs decibels
- Privacy / local audio
- Activity-based thresholds
- FAQ (free? record? Chromebook? projector?)

Gaps / weaknesses observed:

- Traffic-light meters rarely explain **non-punitive** pedagogy beyond “don’t shout.”
- Bouncy Balls / ClassDojo pages are thin on teacher setup detail.
- Animal-reward tools often skip **durable class progress** (codex, hatch, habitat) or multi-class local storage.
- Few pages describe **staggered** loud reactions vs wiping the whole scene.
- Few combine meter honesty + calm reward scene + hatch/habitat differentiation without sounding like generic EdTech fluff.

## 2. Prior homepage problems

| Area | Before |
| --- | --- |
| Title | Brand-first; weak primary keyword lead |
| H1 | “Make Quiet Time Magical” — brand line, not query match |
| Body | ~150 words; missing activity guidance, non-dB honesty, differentiation |
| FAQ | Two Qs as paragraphs; no FAQ schema |
| Technical | No `sitemap.xml`; no JSON-LD; OG weak; no Twitter card |
| Theme | Partially on-intent but under-serving “how do I use / trust this meter?” |

## 3. Information gain (what we added)

Useful increments vs typical SERP pages, tied to **real** ShyCritters behavior:

1. **Quiet-reward meadow framing** — meter without making loudness a scoreboard game.
2. **Staggered shy reaction** — brief noises ignored; critters leave one-by-one after `!`, return gradually.
3. **Activity presets + goal line** aligned with product Settings (silent / independent / partner).
4. **Discovery + hatch + habitat + local classes/codex** as durable teacher value beyond a transient meter.
5. **Explicit forest-only honesty** — no ocean/starry claims; local browser storage caveats.
6. **Teacher preview** called out (“show all animals”) as pre-projection confidence.

Avoided: competitor copy paste, keyword stuffing, unbuilt landing-page keyword cannibalization.

## 4. On-page changes (before → after)

| Element | Before | After |
| --- | --- | --- |
| Title | `ShyCritters – Free Interactive Classroom Noise Meter` | `Free Classroom Noise Meter for Teachers \| ShyCritters` |
| Meta description | Magical / game-like blurbs | Free browser meter; forest critters; no student devices; local audio; volume goal + projector |
| H1 | Make Quiet Time Magical | Free Classroom Noise Meter for Teachers |
| H2 structure | How it works / Privacy / FAQ | What it does · How to use · Volume goals · Not a dB meter · Differentiation · Privacy · FAQ |
| FAQ | 2 Qs | 7 teacher Qs + FAQPage JSON-LD |
| Schema | none | WebApplication + FAQPage + WebPage |
| Sitemap | missing (robots pointed at it) | `public/sitemap.xml` |
| OG / Twitter | basic | Expanded copy + `preview-lockup.png` |

Immersive tool remains above the SEO article; SEO block is static HTML in the export.

## 5. Technical SEO checklist

| Check | Result |
| --- | --- |
| `lang="en"` | Pass (root layout) |
| Canonical `/` | Pass (`metadata.alternates.canonical`) |
| robots.txt Allow + Sitemap | Pass |
| sitemap.xml exists | Pass (added) |
| Favicon root names | Pass (`/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`) |
| Static export crawlable body | Pass — SEO article in `out/index.html` (verified after build) |
| JSON-LD in HTML | Pass |
| No fabricated privacy URL | Pass — privacy is on-page section |
| Core gameplay unchanged | Pass |

## 6. Verification commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

After build, confirm `out/index.html` contains the H1, FAQ headings, and `application/ld+json` blocks, and `out/sitemap.xml` / `out/robots.txt` are present.

## 7. Out of scope (explicit)

- No new SEO landing pages (`/shy-safari-alternative/`, guides, etc.)
- No gameplay / meadow-engine behavior changes in this task
- No AdSense / tracking additions
