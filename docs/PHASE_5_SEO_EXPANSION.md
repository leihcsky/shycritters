# Phase 5 — SEO page expansion

Date: 2026-12-19  
Scope: three new crawlable pages plus a `/guides/` hub. Homepage core keyword, H1, and main copy were left unchanged. `/shy-meter/` was not created. Core gameplay was not refactored.

Phase 5.1 content, image, and structured-data updates are recorded in section 10. Phase 5.2 brand-independence and SEO content updates are recorded in section 11.

## 1. Research method and limits

Research date: **19 December 2026**.

Method:

- English-market web search for the three target queries (search-tool SERP, not a logged-in US Google screenshot).
- Full-page reads of ranking competitor pages and official product pages.
- Live browser checks of Shy Safari, Bouncy Balls, Classroomscreen (anonymous board + Sound level widget), Classroom Noise Monitor, RealTimeSoundMeter, and the Too Noisy login wall.

**Limits (not invented around):**

- SERP order varies by locale and personalization. Rankings below are the URLs returned on 19 December 2026, not a claim of a frozen Google position.
- Too Noisy Pro web app redirected to login (`edtechmonster.com/login`). Hands-on use of the paid web app was not completed. Pricing and features are taken from official product, store, and pricing pages.
- `www.toonoisy.com` did not return readable HTML; the official marketing site used was `https://toonoisyapp.com/`.
- We did not treat third-party “alternative” pages as sources of truth when they contradicted official sites. Example: QuietSafari’s alternative page describes Shy Safari as a paid iPad / freemium app; the official Shy Safari site says free, no ads, no premium version.

## 2. Search intent and competitors

### `shy safari alternative`

Intent: teachers who already know Shy Safari and want a similar tool or a different game loop.

SERP pages actually considered:

| URL | Role |
| --- | --- |
| https://sageteachers.com/whisper-wild | Competing alternative (named student animals; sign-in) |
| https://bunnyshush.com/shy-safari-alternative | Comparison table vs Bouncy Balls / Too Noisy / Shy Safari |
| https://toplings.com/en/alternative/shy-safari.html | Language / no-mic alternative |
| https://classnoisemonitor.com/ | Safari-style monitor, not the same product as Shy Safari |
| https://quietsafari.online/shy-safari-alternative | Alternative page; some Shy Safari claims conflict with the official site |

Gap: most alternative pages sell their own product quickly and sometimes misstate Shy Safari. Few give a scene/language/pace comparison that also says when to **keep** Shy Safari.

Information gain on `/shy-safari-alternative/`:

- Live official Shy Safari facts (seven scenes, EN/ES/FR, 10–20s then ~5 min, default run-away vs Pause).
- Honest ShyCritters limits (one meadow, English only).
- Real product screenshots of discovery, hatch, and habitat.
- Independent-product disclaimer.
- Classroom reasons to choose either tool.

### `what is shy safari`

Intent: informational. People who saw a clip or a colleague recommendation and need a complete explanation.

SERP leaders:

| URL | Role |
| --- | --- |
| https://www.shysafari.com/ | Official product + how it works |
| https://www.teacher.dev/apps/shy-safari/ | Maintainer page |
| https://www.shysafari.com/about | Origin and no-catch summary |
| https://github.com/teacherdotdev/shy-safari | Source notes; loud-reaction wording lags the live site |

Gap: official pages answer the product well. Teacher searchers still need a single guide that covers setup, loud detection, activities, limits, and *similar* tools without turning into an ad.

Information gain on `/guides/what-is-shy-safari/`:

- Answer Shy Safari first, with official links.
- Note the GitHub README vs live-site conflict.
- Warn that some third-party pages mis-state price.
- Only then mention similar tool types, including ShyCritters.

### `best classroom noise meters`

Intent: listicle / comparison. Teachers want types, prices, and lesson fit.

SERP pages:

| URL | Role |
| --- | --- |
| https://www.educatorstechnology.com/2022/12/6-best-classroom-noise-meters-for.html | Older roundup |
| https://classmana.com/en/blog/20261112_classroom_noise_monitor | 7-option comparison, Nov 2026 |
| https://www.chalkbox.org/guides/best-noise-meter-apps/ | Scenario model; publisher’s own meter ranked first |
| https://serpastra.com/blog/best-noise-meter-apps | Broader noise-meter apps |
| https://anationofmoms.com/2026/06/classroom-noise-monitors.html | First-person trial write-up |

Gap: many lists mix bouncing toys, dashboards, and dB apps without separating feedback style. Some are publisher-first rankings. Browser dB estimates are often treated as classroom meters.

Information gain on `/guides/best-classroom-noise-meters/`:

- Five feedback types before brand names.
- Uniform columns: price, account, browser/fullscreen, threshold.
- Hands-on vs official-page vs unverified labels.
- Disclosure that the ShyCritters team wrote the page; no overall #1 claim.
- Scenario table for reading, independent work, partner talk, early years, science.

## 3. Verified product facts used in copy

### Shy Safari (official site / About, 19 Dec 2026)

- Free; no paywalls, ads, or premium version; no account.
- Seven scenes: savanna, coral reef, deep space, prehistoric, forest, jungle, Arctic.
- English, Spanish, French.
- First animal 10–20 quiet seconds; then about every five minutes; Relaxed / Normal / Lively or custom minutes.
- Silent / Independent / Partner or drag the line; optional 5s + 5s calibration.
- Brief noises ignored: about 6s just over / about 1s much louder; recovery about 3s.
- Default too-loud: scene clouds and animals run away. Optional Pause.
- Collection of spotted animals per scene/class; local browser storage.
- Microphone measured on the computer, never recorded or sent, per official FAQ.
- Maintained by teacher.dev; originated at EdTech-a-thon.

Unverified / conflicting: GitHub README and CONTEXT still describe animals staying / waiting in older wording. Live site is used as source of truth.

### Other tools

| Tool | Verified | Hands-on |
| --- | --- | --- |
| Bouncy Balls | Free browser tool; themes Plastic/Emoji/Numbers/Bubbles/Eyeballs; alerts none/beep/shush | Opened start UI |
| Classroomscreen | Basic $0, all 26 widgets; Pro $36/year; Sound level: max slider, bell, smoothing, mic select | Anonymous board + Sound level widget |
| Too Noisy | Starter/Lite on Google Play with ads; App Store Pro $7.99; Pro web $18/year with 30-day trial | Web app required login; session not completed |
| Classroom Noise Monitor | Free; relative 0–100; four views; banner ads below the tool, not inside monitor/fullscreen | Official page read |
| RealTimeSoundMeter | Free dBA-style estimator; site says estimate, not lab measurement | Opened idle meter |

Prices that appeared only on third-party blogs (for example ~$4.99 for Too Noisy) were not used.

### ShyCritters facts aligned with the live product

- Free, no login, no ads inside the classroom tool.
- Relative 1–99% goal; presets silent 20 / independent 40 / partner 65.
- First discovery default 15s; normal later pace ~120s.
- 18 forest species; Discovery vs Hatch; mystery eggs; permanent residents; habitat decor; local class profiles.
- Feedback: shy / pause / rest.
- No speech recording. GTM analytics on the site.
- One meadow scene; English UI.

## 4. Page SEO targets

| URL | Primary keyword | Title | H1 |
| --- | --- | --- | --- |
| `/shy-safari-alternative/` | shy safari alternative | Shy Safari Alternative – Free Classroom Noise Game | Looking for a Shy Safari Alternative? |
| `/guides/what-is-shy-safari/` | what is shy safari | What Is Shy Safari? How the Classroom Noise Game Works | What Is Shy Safari? |
| `/guides/best-classroom-noise-meters/` | best classroom noise meters | Best Classroom Noise Meters for Teachers: Free & Interactive Tools | Best Classroom Noise Meters for Teachers |
| `/guides/` | hub, not a ranking target | Classroom Noise Meter Guides \| ShyCritters | Classroom noise meter guides |

Descriptions are unique per page and stored in each route’s `metadata`. Canonicals use trailing slashes. OG/Twitter tags are set. JSON-LD: WebPage/Article, BreadcrumbList, FAQPage where FAQs exist.

Keyword separation:

- Homepage stays on **classroom noise meter**.
- Alternative page targets people who already know Shy Safari.
- What-is page is informational about Shy Safari.
- Best-meters page is a multi-product comparison.

## 5. Content structure

### `/shy-safari-alternative/`

Try CTA → independence note → what ShyCritters is + scene screenshot → shared traits → differences + hatch/habitat screenshots → comparison table → when to keep Shy Safari → other similar tools → FAQ → sources.

### `/guides/what-is-shy-safari/`

Source note → definition → why teachers use it → how it works → start/setup → activities → limits → similar tools → FAQ → official sources.

### `/guides/best-classroom-noise-meters/`

Publisher disclosure → five types → comparison table → per-tool notes → registration/privacy checklist → lesson scenarios → how to choose → FAQ → sources.

## 6. Internal links

- Header: add Guides.
- Footer (including homepage footer): Guides, Shy Safari alternative, What is Shy Safari?, Best classroom noise meters.
- Help “More reading” → `/guides/`.
- About independence section → alternative + what-is.
- The three new pages link to each other and to `/`.
- Homepage article body, H1, and core keywords were not edited.

## 7. Technical SEO

- Static routes under `src/app/` with `output: export` and `trailingSlash`.
- `public/sitemap.xml` lists the new URLs.
- `public/robots.txt` already allows `/` and points to the sitemap.
- Screenshots: `public/seo/shycritters-scene.png`, `shycritters-hatch.png`, `shycritters-habitat.png` from the live classroom UI.
- Body copy is in server-rendered HTML, not client-only widgets.

## 8. Test results

Commands:

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| lint | Pass | `next lint`, no warnings |
| typecheck | Pass | `tsc --noEmit` |
| test | Pass | 27 files, 142 tests |
| build | Pass | Static export; 11 routes including `/guides`, `/guides/what-is-shy-safari`, `/guides/best-classroom-noise-meters`, `/shy-safari-alternative` |
| exported HTML | Pass | Each new page has unique title, H1, canonical, and crawlable body copy |
| homepage | Pass | H1 remains `Free Classroom Noise Meter for Teachers`; article copy unchanged |
| sitemap | Pass | New URLs present; `/shy-meter/` absent |
| desktop layout | Pass | Alternative, what-is, best-meters, and guides hub render with header/footer links |
| mobile 390px | Pass | No document overflow; comparison tables scroll inside `.seo-table-wrap` |
| internal links | Pass | CTA from alternative page reaches `/`; footer links present on homepage |

Browser checks used the local Next dev server and the Cursor browser. A Next.js “1 Issue” overlay appeared in that browser; it is a dev-tools badge, not page content.

## 9. Out of scope (kept)

- No `/shy-meter/` page
- No core gameplay refactor
- No homepage core-keyword or main-copy rewrite

## 10. Phase 5.1 content optimization

Date: 2026-12-19.

Goal: make the three landing pages more useful for the actual search jobs, without changing homepage Title, H1, core copy, game features, or existing URLs.

### Research refresh

- Rechecked English SERP pages for `shy safari alternative`, `what is shy safari`, and `best classroom noise meters`.
- Re-read official Shy Safari, ClassDojo Noise Meter, ClassDojo Help Center, Classroomscreen pricing and Sound level help, Classroom Noise Monitor, Too Noisy marketing, Bouncy Balls, and RealTimeSoundMeter.
- Corrected the mistaken `realtimesoundmeter.com` citation. Both guides now use `https://realtimesoundmeter.org/`. The .org site is a free browser dB estimator with Start Measuring, Align reading, Frequency, History (30s), and local Save Report. It describes readings as reference-only estimates, not certified measurements.
- ClassDojo: official pages describe a free Toolkit meter with customizable microphone sensitivity, animations, and phone remote control / DojoCast. `teach.classdojo.com` redirected to teacher login, so the live meter UI was not operated.
- Bouncy Balls hands-on: after Start bouncing, the live menu showed Microphone, Sensitivity, Total, Theme, and Noise Alert. The live page script scales Sensitivity 0–2 and Total 25–250. Older third-party 0–200 sensitivity claims were not used. Privacy page lists microphone permission without recording, plus personal-data and hosting notes.

### Page changes

`/shy-safari-alternative/`

- Hero lead now names rare critters, mystery hatch, habitat growth, and class progress.
- Comparison table moved above the longer feature write-up.
- Independence language reduced to one disclosure plus the FAQ.
- Second try CTA added after comparison and feature sections.

`/guides/what-is-shy-safari/`

- Kept informational intent and official-first framing.
- Added first-use advice, microphone checks, reasons animals may not appear, and activity-specific setups.
- Similar-tools section stays a short pointer list, not a ShyCritters sales page.

`/guides/best-classroom-noise-meters/`

- Added scenario Quick Picks near the top.
- Added ClassDojo Noise Meter with official vs hands-on labels.
- Expanded Bouncy Balls sensitivity and live-menu notes.
- Added real screenshots and a shared comparison table: feedback, price, account, threshold/sensitivity, evidence.
- Evidence labels distinguish hands-on checks, official pages, and unverified login-walled sessions.

### Technical updates

- Visible byline: ShyCritters team, updated 19 December 2026, on the three landing pages and `/guides/`.
- JSON-LD author, publisher, datePublished, and dateModified on the three landing pages and the guides hub.
- Sitemap `lastmod` added for listed URLs.
- Screenshots converted to WebP and resized to 1200px wide. Below-the-fold images use `loading="lazy"`.
- Product shots remain in `public/seo/*.webp`. Competitor shots are in `public/seo/tools/`.

Hands-on limits kept in the copy:

- ClassDojo live Noise Meter was not opened past login.
- Too Noisy Pro web app was not fully operated.
- Classroomscreen anonymous board was opened; Sound level widget controls are described from the official help page because the widget panel was not captured in this pass.
- RealTimeSoundMeter.org screenshot is the idle dashboard. A live fake-microphone reading was not published, because a headless test reading is not a classroom measurement.

### Phase 5.1 checks

Commands:

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| lint | Pass | `next lint`, no warnings |
| typecheck | Pass | `tsc --noEmit` |
| test | Pass | 27 files, 142 tests |
| build | Pass | Static export; 11 routes |
| exported HTML | Pass | Bylines present; JSON-LD author/dates parse; both guides cite `realtimesoundmeter.org`; `realtimesoundmeter.com` absent |
| homepage | Pass | Title and H1 unchanged |
| sitemap | Pass | `lastmod` 2026-12-19 |
| visual | Pass | Static export served from `out/`. Quick Picks, comparison table, lazy screenshots, and the alternative-page second CTA were checked. 390px and 1280px had no document overflow. |

Browser checks used the static export because a production `next build` had overwritten the running `next dev` `.next` cache. If `localhost:3000` later shows missing CSS, restart `npm run dev`.

## 11. Phase 5.2 brand independence and SEO content

Date: 2026-12-19.

Goal: keep ShyCritters as an independent classroom noise-meter brand. Competitor keywords stay as a supplementary acquisition channel. The site should not read as a Shy Safari clone or a competitor help center.

Homepage Title, H1, core SEO copy, and game features were not changed. Existing URLs were kept. No new competitor-keyword pages were added.

### Page changes

`/shy-safari-alternative/`

- Lead and first section now center original meadow art, rare critters, mystery eggs, the class codex, and habitat growth.
- Comparison table stays short and factual. One official source remains.
- Try / Help CTAs stay first. Related Guides and What-is links stay in the body.

`/guides/what-is-shy-safari/`

- Slimmed to a short explanation of the other game, with one official source.
- Competitor screenshots, setup troubleshooting, and unrelated outbound lists were removed.
- Natural ShyCritters try / Help entry was added. Share image is the original `public/seo/shycritters-share.webp` cover.

`/guides/best-classroom-noise-meters/`

- Remains an objective comparison with no overall first place.
- Low-value screenshots were removed. Each tool section keeps one official source link.
- ShyCritters product section and Try / Help entry were strengthened. Share image is the brand cover.

About, Help, and Guides

- About body and SEO description define ShyCritters by its own classroom job, original art, hatch, codex, and habitat. They no longer define the brand through a competitor.
- One short independent-product note remains on About. The what-is page keeps one “not the official help site” sentence.
- Help and Guides copy stay on ShyCritters start, modes, codex, habitat, and teaching use.

Footer and discoverability

- Footer, including the homepage footer, no longer lists the two Shy Safari brand URLs.
- `/guides/` still links to the alternative page and the what-is page. In-body links keep those URLs findable.

Share cover: `public/seo/shycritters-share.webp`, 1200×630, ShyCritters lockup above the Whispering Meadow scene.

### Phase 5.2 checks

Commands:

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

| Check | Result | Notes |
| --- | --- | --- |
| lint | Pass | `next lint`, no warnings |
| typecheck | Pass | `tsc --noEmit` |
| test | Pass | 27 files, 142 tests |
| build | Pass | Static export; 11 routes |
| exported HTML | Pass | Unique titles/H1s and canonicals. Footer has no Shy Safari brand URLs. About/Help/Home have no Shy Safari text. Guides still links both competitor URLs. |
| homepage | Pass | Title and H1 remain `Free Classroom Noise Meter for Teachers` |
| share cover | Pass | 1200×630 WebP served; OG image on About, Guides, and the three SEO pages |
| visual | Pass | Local `localhost:3000`. Homepage footer, About, Help, Guides, alternative, what-is, and best-meters checked. 390px had no document overflow. Comparison tables scroll inside `.seo-table-wrap`. |
