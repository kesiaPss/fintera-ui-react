# Third-Party Services

External services Fintera depends on and where each is configured. The product
has three deployable parts; this document is the FinteraUI view. The full
cross-product inventory lives in `FinteraAPI/docs/guides/third-party-services.md`.

| Application | What it is |
| --- | --- |
| **FinteraAPI** | Go / Gin REST backend |
| **FinteraUI** | Admin/seller panel (this app, React + Vite) |
| **FinteraWeb** | Customer portal: lot selection, reservations, account |

## Summary

| Service | Provides | FinteraAPI | FinteraUI | FinteraWeb |
| --- | --- | :-: | :-: | :-: |
| [Railway](#railway) | Hosting and deployment | ✅ | ✅ | ✅ |
| Resend | Transactional email | ✅ | — | — |
| [Rollbar](#rollbar) | Error tracking + Session Replay | ✅ | ✅ | ✅ |
| PostHog | Product analytics | — | — | ✅ |

FinteraUI talks to **Railway** (hosting) and **Rollbar** (error monitoring)
directly. Resend is API-only; PostHog is FinteraWeb-only.

## Railway

FinteraUI deploys to Railway as a Docker container: a Vite build stage
produces the static bundle and nginx serves it. Railway injects `PORT`
(8080 local default); build-time `VITE_*` values are passed as Docker build
args, so service tokens change in the deployment's build settings, not at
runtime. See the [deployment guide](../guides/deployment.md).

## Rollbar

Error tracking with Session Replay, via `@rollbar/react` and the
`rollbar/replay` build of the SDK.

- **Initialization:** `src/main.jsx` creates the client from
  `src/lib/rollbarConfig.js` and wraps the app in `RollbarProvider` +
  `ErrorBoundary`.
- **Opt-in:** without `VITE_ROLLBAR_ACCESS_TOKEN` the app renders with a
  no-op provider — no reports, no network calls (also true in tests).
- **Environment label:** `VITE_ROLLBAR_ENVIRONMENT` → `VITE_APP_ENV` →
  Vite `MODE` → `development`.
- **Releases:** `VITE_APP_VERSION` is reported as the code version, with
  source maps enabled.
- **Session Replay** is restricted to money/contract flows (`/contracts`,
  `/payments`, `/financing`, and the contract-creation route) with password
  input masking, so admin screens are not recorded. See
  `isImportantReplayPath` in `rollbarConfig.js`.
- Configuration and post-deploy checks:
  [deployment guide](../guides/deployment.md#error-monitoring).

The browser token is the public `post_client_item` token — it ships in the
bundle by design. Never place a server-side Rollbar token in a `VITE_*
variable`.
