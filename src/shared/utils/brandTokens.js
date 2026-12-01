export const APP_NAME_TOKEN = "{appName}";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const resolvedName = (appName) => String(appName ?? "").trim();

export function replaceAppName(value, appName) {
  if (typeof value !== "string") return value;
  const name = resolvedName(appName);
  if (!name) return value;
  return value.split(APP_NAME_TOKEN).join(name);
}

export function replaceAppNameInHtml(html, appName) {
  if (typeof html !== "string") return html;
  const name = resolvedName(appName);
  if (!name) return html;
  return html.split(APP_NAME_TOKEN).join(escapeHtml(name));
}
