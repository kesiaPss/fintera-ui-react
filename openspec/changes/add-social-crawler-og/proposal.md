## Why

Link previews on WhatsApp and other social networks are built from static HTML meta tags without executing JavaScript. The FinteraUI SPA (`app.famahn.com`) ships `index.html` without any Open Graph tags and applies branding (app name, logo) only at runtime, so every shared link shows a generic "Fintera" card with the default icon instead of the configured brand. The fix requires the serving layer (nginx) to render crawler-specific HTML; the API side is delivered by `add-social-preview-endpoint` in the `fintera-api-go` repository.

## What Changes

- Add Open Graph fallback meta tags to `index.html` (`og:title`, `og:description`, `og:image`, `og:type`, `twitter:card`) with a neutral (non-brand) title; at build time `og:image` resolves to the API's `GET /api/v1/branding-logo` endpoint, which 302-redirects to the tenant's uploaded branding logo (or the default logo when none is configured), for any crawler that bypasses UA detection.
- Update `.docker/nginx.conf.template` to detect social-crawler user agents (WhatsApp, facebookexternalhit, Twitterbot, LinkedInBot, TelegramBot, Discordbot, Slackbot) on page requests and proxy them to the API's public `GET /api/v1/social-preview?app=ui&path=...` endpoint; non-crawler traffic keeps the existing SPA behavior unchanged.
- Make the API base URL available to nginx at container runtime (env plumbing in `Dockerfile`/Railway service) so the proxy target can be configured without baking it into the SPA bundle.
- Document the WhatsApp preview cache (~1 week) and the `?v=` test workaround in the deployment guide.

## Capabilities

### New Capabilities
- `social-preview-serving`: Server-side serving of Open Graph HTML to social crawlers for the FinteraUI SPA container, with static fallback tags in `index.html`.

### Modified Capabilities

- None (SPA runtime behavior, routing, and branding context are unchanged for real users).

## Impact

- `.docker/nginx.conf.template`, `Dockerfile` (env plumbing), `index.html` (static OG tags), `documentation/guides/deployment.md`.
- Requires the `fintera-api-go` change `add-social-preview-endpoint` to be deployed (nginx proxies to it); deploys of this repo are safe before that endpoint exists only if the proxy rule ships together with or after the API.
- No changes to application code, routing, tests, or the PWA manifest.
