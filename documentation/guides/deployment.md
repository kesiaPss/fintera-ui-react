# Deployment Guide

FinteraUI builds to a static bundle in `dist/` and is served as a SPA.

## Runtime

FinteraUI targets **Node.js 26 LTS**. The version is declared in `.nvmrc`,
`.node-version`, and `package.json` (`engines.node`).

- Heroku/npm-style platforms honor `engines.node`.
- Railway and other platforms that read `.node-version`/`.nvmrc` will use Node 26.
- CI uses Node 26.x.

## Build

```bash
npm run build
npm run preview   # local preview of the production build
```

## Serving

- `npm start` runs `serve -s dist` (single-page mode, falling back to
  `index.html` for client-side routes).
- `Procfile` declares `web: npm run start` for Heroku-style platforms.
- Railway deploys from the `main` branch (`npm run build`, then the static
  server).

## Docker

`Dockerfile` is a two-stage build:

1. `node:26-alpine` installs dependencies and runs `npm run build`.
2. `nginx:alpine` serves `dist/` with SPA fallback, gzip, immutable caching for
   hashed assets, and no-cache headers for `index.html`, `sw.js`, and
   `manifest.webmanifest`.

Build and run locally:

```bash
docker build -t fintera-ui \
  --build-arg VITE_API_URL=http://localhost:3001/api/v1 .
docker run --rm -p 8080:8080 fintera-ui
```

The container listens on `$PORT` (default `8080`), so the same image works
locally, on Railway, and on other PaaS platforms that inject `PORT`.

For Railway, point the service at the `Dockerfile`; Railway sets `PORT`
automatically. Because Vite embeds `VITE_*` values at build time, configure
`VITE_API_URL`, `VITE_PUBLIC_PORTAL_URL`, `VITE_APP_ENV`,
`VITE_ROLLBAR_ACCESS_TOKEN`, `VITE_ROLLBAR_ENVIRONMENT`, and `VITE_APP_VERSION`
as **build arguments** on the service (or pass `--build-arg` locally) and
redeploy after changing them.

`VITE_API_URL` does double duty: the Dockerfile also exports it as a runtime
`ENV`, and the nginx template uses it as the proxy target for social-crawler
requests (`GET ${VITE_API_URL}/social-preview?app=ui&path=…`). It must include
the `/api/v1` suffix.

## Social link previews

WhatsApp and other social networks build shared-link cards from static HTML
and do not execute JavaScript. The nginx layer detects social-crawler user
agents (WhatsApp, facebookexternalhit, Twitterbot, LinkedInBot, TelegramBot,
Discordbot, Slackbot) and 302-redirects those requests to the API's
`GET /api/v1/social-preview` endpoint, which renders the card with the
configured branding (app name and logo); crawlers follow redirects. Regular
browsers keep receiving the SPA. If `VITE_API_URL` is not set in the runtime
container, the redirect degrades to the SPA's own route, which serves
`index.html` and its static Open Graph tags.

The static `index.html` fallback never hardcodes the brand name: `<title>`,
`og:title` and `twitter:title` use the neutral string "Gestión de proyectos,
contratos y pagos". `og:image` is rewritten at build time to
`${VITE_API_URL}/branding-logo`; that API endpoint 302-redirects to the
tenant's uploaded branding logo (configured in admin) or to the default logo
when none is configured, so the card image follows the deployed branding.
When `VITE_API_URL` is unset at build time, `og:image` falls back to the
bundled `/logo.png`.

Post-deploy checks:

- `curl -A "WhatsApp/2.19.81 A" https://<domain>/<any route>` must return the
  preview HTML with `og:title` matching the configured app name.
- A normal user agent must still return `index.html` for the same route.

WhatsApp caches link previews for up to about a week: after redeploys that
change branding, test with a cache-busting query parameter (e.g. `?v=1`) or
invalidate the cache with Facebook Sharing Debugger.

`.dockerignore` keeps the build context small by excluding `node_modules`,
`dist`, tests, docs, OpenSpec, and local `.env*` files.

## Environment variables

Set these in the hosting provider:

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Backend API base URL |
| `VITE_PUBLIC_PORTAL_URL` | Optional | Customer portal base URL for project links |
| `VITE_APP_ENV` | Recommended | Environment label |
| `VITE_ROLLBAR_ACCESS_TOKEN` | Optional | Enables Rollbar error reporting |
| `VITE_ROLLBAR_ENVIRONMENT` | Optional | Rollbar environment label; falls back to `VITE_APP_ENV`, then the Vite mode |
| `VITE_APP_VERSION` | Optional | Version reported to Rollbar |

Vite embeds `VITE_*` variables at build time, so rebuild after changing them.

## PWA

- `vite-plugin-pwa` generates the manifest and service worker.
- `registerType: "autoUpdate"` keeps installed clients current.
- The precache covers hashed assets plus fonts (`woff2`), icons (`ico`,
  `webp`) and images. Uploaded images (`jpeg|webp|avif|…`) use a bounded
  `StaleWhileRevalidate` cache.
- GET API responses use a short-lived `NetworkFirst` cache to reduce repeated
  network traffic. Binary downloads (report exports, PDFs, payment receipts,
  historical evidence, identity documents, `?download=1`) are excluded via a
  preceding `NetworkOnly` rule so they never evict JSON entries.
- Successful non-GET requests through `apiClient` purge the `api-cache`, so
  the offline/slow-network fallback cannot serve pre-write data. The cache
  name is shared with the service worker via `src/lib/apiCache.js`.
- `npm run generate-pwa-assets` regenerates icons from `public/logo.png`.

## Error monitoring

Rollbar is initialized in `src/main.jsx` through `src/lib/rollbarConfig.js`
only when `VITE_ROLLBAR_ACCESS_TOKEN` is set. Uncaught errors and unhandled
rejections are reported, and the environment label comes from
`VITE_ROLLBAR_ENVIRONMENT` (falling back to `VITE_APP_ENV`, then the Vite
mode).

Session Replay uses `rollbar/replay` and is limited to the contracts, payments,
financing and contract-creation flows. A replay is captured only when a
warning/error/critical occurrence happens while one of those sections is open.
Password inputs are masked; other typed values are visible in replays.

## Post-deploy checks

- Load the app and sign in.
- Verify client-side routes deep-link correctly (SPA fallback).
- Confirm API requests target the configured `VITE_API_URL`.
- Check the service worker updates after a new deploy.
