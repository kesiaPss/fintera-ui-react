## Context

`branding.app_name` is the application name configured in
**Settings → General → Identity** and exposed through `BrandingContext`. The
default terms are localized strings in `src/locales/{en,es}.json`, and the
admin editor can load them as HTML through `buildDefaultTermsHtml()`.

The Terms page (`src/features/settings/pages/terms&condition/index.jsx`) and the
login modal (`src/shared/modals/LoginTermsModal.jsx`) render the localized
sections when no custom content exists, and render the configured
`terms_content_es`/`terms_content_en` otherwise.

## Goals / Non-Goals

**Goals:**

- The default terms show the configured application name in both places.
- Changing the name updates the template without saving it again.
- Custom terms content can opt into the same behavior with `{appName}`.
- Rendering stays safe when the configured name contains HTML characters.

**Non-Goals:**

- Changing FinteraWeb or the API.
- Rewriting terms that were already saved with a literal brand name.
- Changing legal/contact fields or other branding surfaces.

## Decisions

### Use an `{appName}` marker instead of replacing the literal name

Replacing every occurrence of "Fintera" with the configured name would also
rewrite unrelated text, including legal references to a third party, and it
would change custom content the administrator did not write as a template.
The explicit marker is opt-in, visible in the editor and easy to explain.

The marker matches the `LocaleContext` interpolation syntax, so localized
strings can use `t(key, { appName })` and custom content uses the same helper.

### Keep the marker in stored template HTML

`buildDefaultTermsHtml()` generates HTML from the localized strings, which now
contain `{appName}`. Saving that HTML keeps the marker instead of freezing the
current name, so a later rename changes the terms without another save.

The editor shows the marker with a hint, which is the accepted trade-off for
automatic updates.

### Escape the name when inserting it into HTML

The configured name is administrator-controlled but still untrusted text. The
HTML helper escapes `&`, `<`, `>`, `"` and `'` before replacing the marker;
plain-text content is rendered through React and does not need markup escaping.

### Stored content without the marker is untouched

Existing custom terms keep their current text. Only content that contains
`{appName}` changes. Administrators who want the dynamic behavior for an old
default can apply **Use default template** once and save.

## Risks / Trade-offs

- **Marker visible in the editor:** administrators see `{appName}` instead of
  the current name. Mitigation: the legal editor hint explains the replacement.
- **Old saved templates stay static:** content saved before this change keeps
  the previous literal name. Mitigation: applying the default template once
  updates it; no destructive rewrite is performed.
- **Token in unrelated custom text:** an administrator who writes the literal
  `{appName}` gets the replacement. This is the intended opt-in behavior.

## Migration Plan

No data migration. The change is a client-side render behavior plus localized
copy; reverting the source files restores the previous hardcoded text.
