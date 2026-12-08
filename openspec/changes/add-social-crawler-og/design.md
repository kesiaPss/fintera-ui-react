## Context

`index.html` (neutral `<title>` and static OG tags, bundled favicon) applies branding (app name, logo) only client-side by `BrandingContext` after React mounts, so the static fallback must not hardcode a brand name. The SPA is served by `nginx:alpine` (`.docker/nginx.conf.template`) inside the Docker image built by the `Dockerfile`; Railway injects `PORT` and service variables. The API (`fintera-api-go`) will provide `GET /api/v1/social-preview?app=ui&path=...` rendering the OG HTML (change `add-social-preview-endpoint`).

`VITE_API_URL` is baked into the JS bundle at build time via build args; nginx needs its own runtime-visible value. Railway exposes service variables to the container at runtime as well, so an env (e.g. `API_URL` or reuse of the `VITE_API_URL` value set as a regular env var) can be consumed by the nginx template (`envsubst` on `${API_URL}` at container start, the standard `nginx:alpine` templates mechanism already in use for `${PORT}`).

## Goals / Non-Goals

**Goals:**
- Crawlers get the branded OG card for every FinteraUI route; users get the SPA exactly as today.
- Static fallback tags so undetected crawlers still see a branded card.
- Zero runtime cost for normal traffic (UA check is one nginx `map`/`if`).

**Non-Goals:**
- Server-side rendering of the app itself or per-route/project OG cards.
- Changes to `BrandingContext`, favicons, or the PWA manifest.
- Serving uploads from the SPA origin (logo URLs point at the API origin, handled by the API change).

## Decisions

- **UA detection with an nginx `map`** on `$http_user_agent` → `$social_crawler`, and a second `map` building the preview URL. `location /` returns `302` to the preview endpoint for crawlers (`return` inside `if` is the only safe directive there — `proxy_pass`-family directives are rejected in `if` blocks). Crawlers follow redirects, and the API endpoint renders the card. A proxy variant was attempted first but dropped: `proxy_http_version`/`proxy_set_header` inside `if` is invalid nginx, and a named-location proxy detour loses the original path semantics. The redirect also degrades gracefully: with `VITE_API_URL` empty the target becomes the SPA's own `/social-preview` route, which falls back to `try_files` → `index.html` and its static OG tags.
- **`VITE_API_URL` must be visible to the runtime stage**: the build-stage `ENV` block does not carry into the `nginx:alpine` runtime stage, so the Dockerfile re-declares `ARG VITE_API_URL` + `ENV VITE_API_URL` after the second `FROM`. The var is always defined (possibly empty), so envsubst always replaces it and nginx cannot crash on an unknown `${VITE_API_URL}` at startup.
- **Static OG tags** in `index.html`: fallback for undetected crawlers; titles use a neutral, non-brand string (`Gestión de proyectos, contratos y pagos`) so nothing user-facing hardcodes the brand, and `og:image` is rewritten at build time by a small Vite `transformIndexHtml` plugin from `VITE_API_URL` to `${VITE_API_URL}/branding-logo`, which 302-redirects to the tenant's uploaded branding logo (or the default logo when none is configured), because the SPA origin is not known at build time.
- **`index.html` must stay no-cache** (already true) so updated OG tags roll out without stale caches; the service worker precache includes `index.html` and will update on next load — acceptable because crawlers do not use service workers.

## Risks / Trade-offs

- [API down → crawlers get a 502] → `proxy_intercept_errors` + `error_page` fallback to the static `index.html` with its bundled OG tags, so the card degrades to default branding instead of an error.
- [UA regex mismatch (new crawler)] → Static OG fallback covers it; the regex list is easy to extend.
- [Railway env not visible to nginx at runtime] → Verified during implementation; if a platform quirk prevents it, fall back to baking `API_URL` as a Dockerfile build arg consumed by the template.
- [WhatsApp preview cache] → Documented in the deployment guide; testing uses `?v=` params or Facebook Sharing Debugger.

## Migration Plan

1. Land the API change first (`add-social-preview-endpoint`) so the proxy target exists.
2. Deploy this repo with the nginx rule + env plumbing; verify with `curl -A "WhatsApp/2.x ..."` locally (`docker run`) and against the deployed URL.
3. Rollback: remove the nginx rules / revert the template; the static OG tags can stay harmlessly.
