## Context

The seller dashboard composes the referral share message with `composeShareMessage` (`src/features/seller/utils/messages.js`), which interpolates `{seller}` and `{url}` into the `sellerHome.whatsappShare` translation key. Both locale files hardcode the brand inside the sentence: "Hola 👋 Soy {seller}, tu asesor de Fintera. …" (es) / "Hi 👋 I'm {seller}, your Fintera advisor. …" (en).

The deployment's application name is already available client-side: `useBranding()` (`src/contexts/branding.js`) exposes `branding.app_name` with "Fintera" as the default when nothing is configured. An in-repo precedent already interpolates it this way: the Terms pages read `branding.app_name` and translate with `{ appName }` params (`src/features/settings/pages/terms&condition/index.jsx`).

The share message is consumed in one place only: `SellerLinkRow.jsx` (`src/features/seller/components/SellerLinkRow.jsx`), used by both the link-row WhatsApp button and the "Materiales para compartir" template. The payment-reminder messages (`whatsappReminder`, `whatsappReminderOverdue`) do not mention the brand and stay untouched.

## Goals / Non-Goals

**Goals:**

- The seller share message shows the deployment's configured application name instead of a hardcoded brand.
- Zero-config fallback: deployments without custom branding keep reading "Fintera", so behavior is unchanged for them.

**Non-Goals:**

- Changing any other WhatsApp copy (payment reminders, support texts).
- Changing how `app_name` is configured or served (branding API untouched).
- Touching the customer-site dictionaries (its WhatsApp texts are brand-agnostic).
- Replacing other hardcoded brand strings outside WhatsApp messages (e.g. "Garantía de reserva Fintera" in the customer site), tracked separately if wanted.

## Decisions

1. **Interpolate via an `{appName}` placeholder in the translation strings.**
   `sellerHome.whatsappShare` gains an `{appName}` param in both locales; `composeShareMessage` accepts `appName` and passes it to `t()`.
   *Why:* it follows the existing i18n interpolation pattern (`{seller}`, `{url}`) and the Terms-page `{appName}` precedent, so translators keep full control of word order.
   *Alternative considered:* post-processing the rendered string with a `replaceAppName` helper — rejected; it fights the interpolation layer and breaks if a translation reorders the sentence.

2. **Read the name in the component, pass it down as a plain argument.**
   `SellerLinkRow` calls `useBranding()` and passes `branding.app_name` into `composeShareMessage`, which stays a pure function.
   *Why:* keeps `messages.js` testable without context providers and matches how `SellerLinkRow` already injects `sellerName` and `url`.
   *Alternative considered:* reading branding inside `messages.js` — rejected; a util reaching into React context is harder to test and hides the dependency.

3. **No changes to the branding default.** `DEFAULT_BRANDING.app_name` stays "Fintera", so the fallback is automatic.
   *Alternative considered:* a separate `share` brand field — rejected; no admin requirement exists for a distinct share-only name.

## Risks / Trade-offs

- [Translation mock drift in tests] Existing tests stub `t` with simplified strings that may not include `{appName}` → update the `SellerDashboard.test.jsx` stub and any `SellerLinkRow`/`messages` tests to interpolate the new param and assert it appears.
- [Translation keys without the placeholder] If a locale string omits `{appName}`, i18next renders the key's literal text without the name → both locales change in the same commit and tests assert interpolation.
- [Old cached bundle shows old copy] Trivial risk; no migration or rollback concern beyond a normal deploy.
