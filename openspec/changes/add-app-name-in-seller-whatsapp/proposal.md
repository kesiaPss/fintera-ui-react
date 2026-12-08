## Why

The seller referral share message names the brand with a hardcoded string ("Fintera") in the translation files, even though deployments configure their own application name through branding. Sellers of a rebranded deployment keep sending WhatsApp messages that say "Fintera", confusing clients and undermining the deployment's own brand identity.

## What Changes

- The seller referral share message (WhatsApp share action on the link row and the WhatsApp template in the share-materials screen) replaces the hardcoded brand name with the application name configured in branding, falling back to "Fintera" when no custom name is set.
- No new screens, flows or endpoints; this is copy interpolation driven by the existing branding context.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dashboard`: the referral share message SHALL include the deployment's configured application name (not a hardcoded brand name) alongside the seller name and the referral link.

## Impact

- **Code**: `src/features/seller/utils/messages.js` (`composeShareMessage` gains an `appName` input), `src/features/seller/components/SellerLinkRow.jsx` (reads `branding.app_name` via `useBranding`), `src/locales/es.json` and `src/locales/en.json` (`sellerHome.whatsappShare` uses an `{appName}` placeholder).
- **Tests**: seller dashboard/link-row tests and message-composer tests updated to cover the app name interpolation.
- **APIs/dependencies**: none; the app name is already available client-side from the branding endpoint.
