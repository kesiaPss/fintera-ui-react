import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import en from "../../../../locales/en.json";
import SellerQuestion from "./SellerQuestion";

expect.extend(matchers);

const getValue = (object, path) =>
  path.split(".").reduce((current, key) => current?.[key], object);

const t = (key, params = {}) => {
  const value = getValue(en, key) ?? key;
  return Object.entries(params).reduce(
    (text, [name, replacement]) =>
      text.replaceAll(`{${name}}`, String(replacement)),
    value
  );
};

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "en" }),
}));

const sellers = [
  { id: 1, full_name: "Cristofer Mejía", address: "Omoa", sales_count: 12 },
  { id: 2, full_name: "Juan Pérez", address: "Tegucigalpa", sales_count: 8 },
  { id: 3, full_name: "María López", address: "San Pedro Sula", sales_count: 3 },
  { id: 4, full_name: "Ana Torres", address: "La Ceiba", sales_count: 1 },
];

afterEach(cleanup);

describe("SellerQuestion", () => {
  it("selects a suggested seller as a manual assignment", () => {
    const onModeChange = vi.fn();
    render(
      <SellerQuestion
        sellers={sellers}
        mode="automatic"
        onModeChange={onModeChange}
      />
    );

    expect(screen.getByText("Omoa · 12 sales")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Cristofer Mejía/ }));

    expect(onModeChange).toHaveBeenCalledWith("manual", sellers[0]);
  });

  it("filters the list with Buscar otro vendedor", () => {
    const onModeChange = vi.fn();
    render(
      <SellerQuestion
        sellers={sellers}
        mode="automatic"
        onModeChange={onModeChange}
      />
    );

    expect(screen.queryByText("Ana Torres")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Search another seller" }));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "ana" },
    });
    fireEvent.click(screen.getByRole("radio", { name: /Ana Torres/ }));

    expect(onModeChange).toHaveBeenCalledWith("manual", sellers[3]);
  });

  it("selects automatic assignment when nobody attended the client", () => {
    const onModeChange = vi.fn();
    render(
      <SellerQuestion
        sellers={sellers}
        mode="manual"
        selectedSellerId={1}
        onModeChange={onModeChange}
      />
    );

    fireEvent.click(screen.getByRole("radio", { name: /No one assisted me/ }));

    expect(onModeChange).toHaveBeenCalledWith("automatic", null);
  });

  it("disables automatic assignment when there are no sellers", () => {
    const onModeChange = vi.fn();
    render(
      <SellerQuestion
        sellers={[]}
        mode="automatic"
        onModeChange={onModeChange}
      />
    );

    const automatic = screen.getByRole("radio", { name: /No one assisted me/ });
    expect(
      screen.getByText(
        "No active sellers are available, so the reservation cannot be created yet."
      )
    ).toBeInTheDocument();
    expect(automatic).toHaveAttribute("aria-disabled", "true");
    expect(automatic).not.toBeChecked();
    expect(
      screen.queryByText(
        "If you don't choose a seller, we'll automatically assign an available one. You can change it later."
      )
    ).toBeNull();

    fireEvent.click(automatic);
    expect(onModeChange).not.toHaveBeenCalled();
  });

  it("keeps the automatic mode when the seller list fails to load", () => {
    const onModeChange = vi.fn();
    render(
      <SellerQuestion
        sellers={[]}
        error="We couldn't load the sellers."
        mode="automatic"
        onModeChange={onModeChange}
      />
    );

    // On a load failure the options are not rendered: the parent keeps its
    // automatic mode and the API is the source of truth at submission time.
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't load the sellers."
    );
    expect(screen.queryByRole("radio")).toBeNull();
    expect(onModeChange).not.toHaveBeenCalled();
  });
});
