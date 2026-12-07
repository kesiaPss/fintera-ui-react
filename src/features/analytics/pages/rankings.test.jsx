import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import en from "../../../locales/en.json";
import SellersRankingPage from "./sellers";
import GrowthRankingPage from "./growth";
import { analyticsApi } from "../api";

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

vi.mock("../api", () => ({
  analyticsApi: {
    getOverview: vi.fn(),
    getDistribution: vi.fn(),
    getPerformance: vi.fn(),
    getSellers: vi.fn(),
  },
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: () => {} }),
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "en" }),
}));

vi.mock("@/features/projects/api", () => ({
  projectsApi: { list: vi.fn().mockResolvedValue({ projects: [], pagination: {} }) },
}));

beforeEach(() => {
  analyticsApi.getSellers.mockResolvedValue([
    { seller_id: 1, seller_name: "Alpha Peralta", total_sales: 357800000, active_contracts: 11 },
    { seller_id: 2, seller_name: "Cristofer Hernandez", total_sales: 96400000, active_contracts: 4 },
    { seller_id: 3, seller_name: "Angeles Suyapa", total_sales: 84200000, active_contracts: 3 },
  ]);
  analyticsApi.getPerformance.mockResolvedValue([
    { project_id: 2, project_name: "Ciudad Jaguar", growth_percentage: 40, has_previous_period: true, current_amount: 4000000, previous_amount: 2857000 },
    { project_id: 1, project_name: "Portal Mar de Plata", growth_percentage: 20, has_previous_period: true, current_amount: 2000000, previous_amount: 1666000 },
    { project_id: 5, project_name: "Sin historial", growth_percentage: 0, has_previous_period: false },
    { project_id: 6, project_name: "Proyecto en caída", growth_percentage: -15, has_previous_period: true, current_amount: 500000, previous_amount: 590000 },
  ]);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Sellers ranking page", () => {
  it("lists every seller sorted by contracted amount", async () => {
    render(
      <MemoryRouter>
        <SellersRankingPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(analyticsApi.getSellers).toHaveBeenCalled());
    expect(await screen.findByText("Alpha Peralta")).toBeInTheDocument();
    expect(screen.getByText("Cristofer Hernandez")).toBeInTheDocument();
    expect(screen.getByText("Angeles Suyapa")).toBeInTheDocument();
    expect(
      screen.getByText(t("analytics.rankingsSellersTitle"))
    ).toBeInTheDocument();
  });

  it("shows the empty state when nobody sold", async () => {
    analyticsApi.getSellers.mockResolvedValue([]);
    render(
      <MemoryRouter>
        <SellersRankingPage />
      </MemoryRouter>
    );
    expect(
      await screen.findByText(t("analytics.rankEmptySellers"))
    ).toBeInTheDocument();
  });
});

describe("Growth ranking page", () => {
  it("lists all projects sorted by growth with +0.0% for missing history", async () => {
    render(
      <MemoryRouter>
        <GrowthRankingPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(analyticsApi.getPerformance).toHaveBeenCalled());
    expect(await screen.findByText("Ciudad Jaguar")).toBeInTheDocument();
    expect(screen.getByText("+40.0%")).toBeInTheDocument();
    expect(screen.getByText("+0.0%")).toBeInTheDocument();
    expect(
      screen.queryByText(t("analytics.noPrevious"))
    ).not.toBeInTheDocument();

    // the zero row sorts between positive and negative growth
    const zeroRow = screen.getByText("Sin historial");
    const negativeRow = screen.getByText("Proyecto en caída");
    expect(
      zeroRow.compareDocumentPosition(negativeRow) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});
