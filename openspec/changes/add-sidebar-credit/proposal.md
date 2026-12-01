## Why

The authenticated sidebar is the surface admins and sellers see on every screen, and the product has no visible attribution to the team that builds it. Adding a small credit below the signed-in user's role gives the shell a consistent, clickable attribution that matches the customer site footer.

## What Changes

- Show "Creado por omegatech.dev" at the bottom of the authenticated sidebar, directly below the signed-in user's name and role, with a link to `https://omegatech.dev/` that opens in a new tab.
- Add the localized `sidebar.createdBy` copy to the Spanish and English dictionaries.
- Keep the credit on the existing sidebar footer tokens (`text-micro`, `text-ink-3`) so it matches the role label typography.
- Add a sidebar component test for the credit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `navigation-shell`: The sidebar user footer shows a localized developer credit with an external link below the user's role.

## Impact

- **Code:** `src/shared/sidebar/Sidebar.jsx`, `src/shared/sidebar/Sidebar.test.jsx`.
- **Dictionaries:** `src/locales/es.json`, `src/locales/en.json` (`sidebar.createdBy`).
- **External link:** `https://omegatech.dev/` (new tab, `rel="noopener noreferrer"`).
- No API, routing, dependency, or data changes.
