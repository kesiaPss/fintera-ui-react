## 1. Copy and message composition

- [x] 1.1 In `src/locales/es.json`, change `sellerHome.whatsappShare` to interpolate the brand: "Hola 👋 Soy {seller}, tu asesor de {appName}. …" (replace the hardcoded "Fintera")
- [x] 1.2 In `src/locales/en.json`, change `sellerHome.whatsappShare` to "Hi 👋 I'm {seller}, your {appName} advisor. …" (replace the hardcoded "Fintera")
- [x] 1.3 In `src/features/seller/utils/messages.js`, extend `composeShareMessage` to accept `appName` and pass it to `t("sellerHome.whatsappShare", { seller, url, appName })`

## 2. Component wiring

- [x] 2.1 In `src/features/seller/components/SellerLinkRow.jsx`, import `useBranding` from `@/contexts/branding`, read `branding.app_name`, and pass it to `composeShareMessage` (add `appName` to the `useMemo` deps)

## 3. Tests

- [x] 3.1 Update `src/features/dashboard/pages/SellerDashboard.test.jsx` translation stub so `sellerHome.whatsappShare` interpolates `{appName}`, and assert the composed share text includes the configured app name when opening WhatsApp on the link row
- [x] 3.2 Add/extend tests for `composeShareMessage` (co-located with `messages.js`) covering app-name interpolation and the empty/missing `appName` fallback
- [x] 3.3 Update `SellerLinkRow` tests to render with a branding provider (or mock) asserting the share text and materials template show the custom app name

## 4. Verification

- [x] 4.1 Run `npm run lint` and fix any errors
- [x] 4.2 Run `npm run test:run` and fix any failures
- [x] 4.3 Run `npm run build` and confirm the production build passes
