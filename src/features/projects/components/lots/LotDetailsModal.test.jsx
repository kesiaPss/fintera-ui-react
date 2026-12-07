// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import LotDetailsModal from "./LotDetailsModal";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key) => key;
  return { useLocale: () => ({ t }) };
});

vi.mock("../../../../shared/utils/statusUtils", () => ({
  getStatusLabel: (value) => value,
}));

const baseLot = {
  id: 239,
  name: "Lote 239",
  project_name: "Residencial Nueva Vista",
  status: "available",
  length: 20,
  width: 10,
  area: 286.2, // unit-native: 200 m² = 286.2 varas²
  price: 28620,
  effective_price: 28620,
  measurement_unit: "vara2",
};

describe("LotDetailsModal", () => {
  it("renders the unit-native area and meter dimensions verbatim", () => {
    render(<LotDetailsModal lot={baseLot} onClose={() => {}} />);

    expect(screen.getByText(/10 × 20 m/)).toBeInTheDocument();
    expect(screen.getByText(/286.2 varas²/)).toBeInTheDocument();
    expect(screen.getByText(/28,620/)).toBeInTheDocument();
  });

  it("shows the override area as stored", () => {
    render(
      <LotDetailsModal
        lot={{ ...baseLot, override_area: 300, effective_price: 30000 }}
        onClose={() => {}}
      />
    );

    expect(screen.getByText(/300 varas²/)).toBeInTheDocument();
    expect(screen.getByText(/30,000/)).toBeInTheDocument();
  });
});
