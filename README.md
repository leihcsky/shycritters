# ShyCritters

Free interactive classroom noise meter for teachers. Students need no devices, accounts, or interaction.

**Site:** [shycritters.com](https://shycritters.com)  
**PRD:** [docs/PRD.md](docs/PRD.md)  
**Status:** [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md)

## Stack

- Next.js (App Router) + TypeScript + React
- Static export → Cloudflare Pages (`out/`)
- Client-only audio & gameplay; no required Worker/D1/KV/R2

## Scripts

```bash
npm install
npm run dev          # local development
npm run test         # unit tests (vitest)
npm run typecheck
npm run lint
npm run build        # static export to out/
npm run ci           # lint + typecheck + test + build
```

## Cloudflare Pages

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `out` |
| Node version | 20 |

## Phase scope

Current work follows **Phase 0B** only: architecture, module boundaries, asset manifests, immersive UI skeleton, simulated volume input, tests, and CI. See PRD for later phases.
