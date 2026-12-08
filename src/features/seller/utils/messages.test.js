import { describe, expect, it } from "vitest";
import { composeShareMessage } from "./messages";

const t = (key, params = {}) => {
  const labels = {
    "sellerHome.whatsappShare":
      "Hola 👋 Soy {seller}, tu asesor de {appName}. Reserva aquí: {url}",
  };
  return String(labels[key] ?? key).replace(/\{(\w+)\}/g, (_, name) =>
    params[name] === undefined ? `{${name}}` : String(params[name])
  );
};

describe("composeShareMessage", () => {
  it("interpolates the seller name, the app name and the link", () => {
    expect(
      composeShareMessage({
        t,
        sellerName: "Cristofer Hernandez",
        url: "https://portal.test/r/9f2c1e6a",
        appName: "Portal Omega",
      })
    ).toBe(
      "Hola 👋 Soy Cristofer Hernandez, tu asesor de Portal Omega. Reserva aquí: https://portal.test/r/9f2c1e6a"
    );
  });

  it("falls back to empty placeholders when inputs are missing", () => {
    expect(composeShareMessage({ t })).toBe(
      "Hola 👋 Soy , tu asesor de . Reserva aquí: "
    );
  });
});
