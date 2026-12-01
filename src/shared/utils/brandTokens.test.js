import { describe, it, expect } from "vitest";
import {
  APP_NAME_TOKEN,
  replaceAppName,
  replaceAppNameInHtml,
} from "./brandTokens";

describe("brand tokens", () => {
  it("replaces the application name marker in plain text", () => {
    expect(replaceAppName("Bienvenido a {appName}.", "Acme")).toBe(
      "Bienvenido a Acme."
    );
    expect(replaceAppName("Sin marcador.", "Acme")).toBe("Sin marcador.");
  });

  it("keeps the original text when the name is empty", () => {
    expect(replaceAppName("Bienvenido a {appName}.", "  ")).toBe(
      "Bienvenido a {appName}."
    );
  });

  it("escapes the name when replacing it inside HTML", () => {
    const html = replaceAppNameInHtml(
      "<p>Bienvenido a {appName}.</p>",
      'Acme & <Hijos> "S.A."'
    );

    expect(html).toBe(
      "<p>Bienvenido a Acme &amp; &lt;Hijos&gt; &quot;S.A.&quot;.</p>"
    );
    expect(html).not.toContain(APP_NAME_TOKEN);
  });

  it("returns non-string values unchanged", () => {
    expect(replaceAppName(null, "Acme")).toBeNull();
    expect(replaceAppNameInHtml(undefined, "Acme")).toBeUndefined();
  });
});
