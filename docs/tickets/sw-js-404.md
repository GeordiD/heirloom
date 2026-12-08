# Production `/sw.js` returns 404

## Problem

`curl -i http://friday:3113/sw.js` returns `404` with `text/html`, so the service worker never installs. Production runs `main` @ `8c77176`, before the web/API split.

## Evidence

- Production, 2026-12-08: `/sw.js` is `404 text/html`; `/manifest.json` is `200 application/json`.
- An image built from `8c77176` reproduces it. The build logs `dist/sw.js`, and the image's `.output/public` has no `sw.js`.
- A `docker build --target web` image from `proj/split-web-api` @ `2dbf939` returns `200 text/javascript` for `/sw.js`. Its precache manifest has 26 entries: all 25 files in `assets/` plus `sw.js`.

## Root cause

`@serwist/vite` resolves `swDest` against the top-level Vite `build.outDir` (`dist`). Nitro sets `.output/public` as the output directory only for the client environment. On `8c77176`, `swDest: 'sw.js'` writes `apps/web/dist/sw.js`. The Dockerfile copies only `.output`, and Nitro serves `.output/public`, so the file never reaches the image.

## Fix

The split branch sets `swDest` to an absolute `.output/public/sw.js` path in `apps/web/vite.config.ts`. That fixes the 404 once the branch is deployed. Two problems remain:

1. **Serwist runs once per environment.** Its `closeBundle` hook runs for the client, SSR, and Nitro environments. The last run happens after Nitro has recorded `/sw.js` asset metadata, then overwrites the file. In the built image, Nitro's ETag for `/sw.js` does not match the file contents. The size matches only by chance. If a later run changes the file size, Nitro would serve a wrong `Content-Length`. Run Serwist only after Nitro copies public assets, or limit it to one environment that runs late enough. Then confirm the Nitro metadata matches the final file.
2. **`sw.js` precaches itself** with a revision from an earlier run. Add `globIgnores: ['sw.js']`.

## Open question: secure context

Browsers register service workers only in a secure context, meaning HTTPS or `localhost`. At `http://friday:3113`, `navigator.serviceWorker` is undefined, so the service worker will not install even after `/sw.js` is served. HTTPS did not respond at `friday:3113` or `friday:443`. Confirm how clients reach the app. If they use plain HTTP, add HTTPS, for example through Coolify's proxy or Tailscale certificates.

## Acceptance criteria

- [ ] A web image built from the deployed commit serves `/sw.js` as `200` JavaScript. Its precache manifest lists the current `assets/` files and not `sw.js`.
- [ ] The ETag and `Content-Length` that Nitro sends for `/sw.js` match the file in `.output/public`.
- [ ] A build check fails if `.output/public/sw.js` is missing or has an empty precache manifest.
- [ ] After deploy, `curl -i <prod origin>/sw.js` returns `200` with `text/javascript`.
- [ ] After deploy, a browser on the production origin registers the service worker with scope `/`. DevTools > Application shows it activated and shows populated precache entries.
