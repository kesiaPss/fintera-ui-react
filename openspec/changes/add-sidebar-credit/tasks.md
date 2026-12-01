# Tasks: add-sidebar-credit

## 1. Copy

- [x] 1.1 Add `sidebar.createdBy` to `src/locales/es.json` ("Creado por").
- [x] 1.2 Add `sidebar.createdBy` to `src/locales/en.json` ("Created by").

## 2. Sidebar

- [x] 2.1 In `src/shared/sidebar/Sidebar.jsx`, wrap the user footer row and render the localized credit below it, with the `omegatech.dev` link opening `https://omegatech.dev/` in a new tab (`target="_blank"`, `rel="noopener noreferrer"`).
- [x] 2.2 Style the credit with the existing footer tokens (`text-micro`, `font-medium`, `text-ink-3`) and an underline/hover state on the link.

## 3. Tests

- [x] 3.1 Extend `src/shared/sidebar/Sidebar.test.jsx` to cover the credit copy, the link URL, the new-tab target and the `rel` value.

## 4. Verification

- [x] 4.1 `npm run lint` passes.
- [x] 4.2 `npm run test:run` passes.
- [x] 4.3 `npm run build` passes.
- [x] 4.4 `openspec validate add-sidebar-credit` passes.
