# Deploy ShyCritters on Cloudflare

Static Next.js export (`out/`). No Worker logic, D1, or KV required.

## Why the previous deploy failed

The build log ran **`wrangler deploy`** (Workers). That command needs either:

- a Worker `main` script, or
- an **`[assets]`** directory in `wrangler.toml`

The old config only had `pages_build_output_dir`, which applies to **Pages** (`wrangler pages deploy`), so Workers deploy reported:

`Missing entry-point to Worker script or to assets directory`

`wrangler.toml` now includes `[assets] directory = "./out"`.

## Option A — Cloudflare Dashboard (Git)

1. Workers & Pages → your project → **Settings** → Builds
2. Set:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`  
     (or whatever your project already uses that invokes Wrangler deploy)
   - **Root:** `/`
   - Environment variable: `NODE_VERSION` = `20`
3. Ensure the build produces `out/` before deploy (the build command above does).
4. Redeploy.

If you created a **classic Pages** project with an “Output directory” field instead of a Wrangler deploy command:

- **Build command:** `npm run build`
- **Build output directory:** `out`
- Do **not** set deploy to `wrangler deploy`.

## Option B — Local / CI

```bash
npm ci
npm run deploy:cf
# or Pages-style:
npm run deploy:pages
```

Requires `npx wrangler login` (or `CLOUDFLARE_API_TOKEN` + account id).

## After deploy

- Open `https://<project>.pages.dev` or your custom domain
- Check `/`, `/privacy/`, `/help/`, a bad path → `404.html`
- Mic only works on HTTPS (Pages/Workers HTTPS is fine)
