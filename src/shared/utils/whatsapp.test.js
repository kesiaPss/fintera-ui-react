import { describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import {
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
  openWhatsApp,
} from "./whatsapp";

expect.extend(matchers);

describe("whatsapp utils", () => {
  it("normalizes phone numbers to digits", () => {
    expect(normalizeWhatsAppPhone("+504 9999-8888")).toBe("50499998888");
    expect(normalizeWhatsAppPhone(null)).toBe("");
  });

  it("builds a client chat url with prefilled text", () => {
    const url = buildWhatsAppUrl({
      phone: "+504 9999-8888",
      text: "Hola Ana\nReserva aquí: https://fintera.hn/r/ana",
    });

    expect(url).toBe(
      "https://wa.me/50499998888?text=Hola%20Ana%0AReserva%20aqu%C3%AD%3A%20https%3A%2F%2Ffintera.hn%2Fr%2Fana"
    );
  });

  it("builds a contact picker url when no phone is provided", () => {
    expect(buildWhatsAppUrl({ text: "Hola" })).toBe(
      "https://wa.me/?text=Hola"
    );
  });

  it("opens WhatsApp with the composed text", () => {
    const open = vi.fn();
    expect(openWhatsApp({ phone: "50499998888", text: "Hola", open })).toBe(
      true
    );
    expect(open).toHaveBeenCalledWith(
      "https://wa.me/50499998888?text=Hola"
    );
  });

  it("does not open WhatsApp without text", () => {
    const open = vi.fn();
    expect(openWhatsApp({ text: "   ", open })).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
});
