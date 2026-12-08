## 1. Static fallback tags

- [x] 1.1 Add Open Graph / Twitter Card meta tags to `index.html` (`og:title`, `og:description`, `og:type`, `twitter:card`) with a neutral non-brand title and resolve a static absolute `og:image` at build time to the API's `GET /branding-logo` redirect endpoint (Vite transform using `VITE_API_URL`)
- [x] 1.2 Confirm `npm run build` emits the tags with absolute URLs and `npm run verify` passes

## 2. Nginx crawler redirect

- [x] 2.1 Add a `map` on `$http_user_agent` in `.docker/nginx.conf.template` matching social crawlers (WhatsApp, facebookexternalhit, Twitterbot, LinkedInBot, TelegramBot, Discordbot, Slackbot)
- [x] 2.2 Redirect matching page requests (302) to `${VITE_API_URL}/social-preview?app=ui&path=<original>`, keeping asset locations and non-crawler behavior untouched
- [x] 2.3 Fallback behavior when the API URL is unset or the endpoint is down: the redirect target degrades to the SPA route (served as `index.html` with its static OG tags); no nginx startup failure with an empty `${VITE_API_URL}`
- [x] 2.4 Verify locally: `docker build` with the API URL set, `curl -A "WhatsApp/2.x"` against a deep link returns the preview HTML and a browser UA still gets the SPA

## 3. Env plumbing and docs

- [x] 3.1 Make the API base URL available to nginx at container runtime (Dockerfile env / Railway service variable) and document the variable in `documentation/guides/deployment.md`
- [x] 3.2 Document the WhatsApp preview cache (~1 week), the `?v=` cache-bust test workaround, and a post-deploy `curl -A` check in `documentation/guides/deployment.md`

## 4. Verification

- [x] 4.1 `npm run verify` green
- [ ] 4.2 Deployed check: WhatsApp user agent against `app.famahn.com` returns the branded card; real WhatsApp test with a `?v=` suffix
