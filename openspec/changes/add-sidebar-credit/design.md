## Context

The authenticated shell renders `src/shared/sidebar/Sidebar.jsx` on every protected screen. Its footer is a single row with the user's avatar, name, role label (`header.administrator` → "Administrador", `users.sellerRole` → "Vendedor", `header.user` → "Usuario") and a logout button. The row sits at the bottom-left of the sidebar and is the last element inside the `<aside>`.

The app uses Tailwind CSS 4 design tokens in `src/index.css`: `text-micro` (11px), `text-ink-3` (#64748b), `text-brand`, and the shared sans stack. Copy goes through `LocaleContext` and `src/locales/{es,en}.json`.

## Goals / Non-Goals

**Goals:**

- Show a localized developer credit at the bottom-left of the authenticated sidebar, below the user's name and role.
- Match the existing footer typography, color and spacing.
- Make the link open the developer site safely in a new tab.

**Non-Goals:**

- Changing the sign-in screen, authentication flow or branding.
- Adding the credit to the mobile bottom navigation or other screens.
- Adding a configurable developer name or URL through settings.

## Decisions

### Place the credit inside the sidebar user footer

The footer is the last child of the `<aside>`, so appending a paragraph after the avatar/name/role row keeps the credit at the bottom-left without extra positioning. The existing row is wrapped in its own `flex items-center gap-2.5` container so the credit can sit below it while the row keeps its current layout.

Alternative considered: add the credit to the sign-in aside. Rejected because the request targets the authenticated sidebar where the role appears, and the sign-in panel is hidden on small screens.

### Use the existing design tokens

Use `mt-2 text-micro font-medium text-ink-3` for the credit so it matches the role label, and `underline underline-offset-2 transition-colors hover:text-brand` for the link. This avoids new CSS or arbitrary values.

### Localized copy with a fixed link

Add `sidebar.createdBy` to both locale files ("Creado por" / "Created by"). The `omegatech.dev` label and URL stay fixed because they are a proper noun and a single external site. The link uses `target="_blank"` and `rel="noopener noreferrer"`.

## Risks / Trade-offs

- **External site changes:** the link is a hardcoded URL. If the domain moves, the credit must be updated. Acceptable for a static attribution.
- **Locale drift:** both locale files must keep the same key. Mitigation: add the key to both in the same change and cover it in the sidebar test.
- **Footer height:** the extra line makes the footer slightly taller. It stays within the sidebar's `shrink-0` footer and does not affect navigation scrolling.

## Migration Plan

1. Add the `sidebar.createdBy` keys.
2. Restructure the sidebar user footer and render the credit.
3. Add the sidebar footer test.
4. Run `npm run lint`, `npm run test:run` and `npm run build`.

Rollback is a code revert; there is no API, data or routing change.

## Open Questions

None.
