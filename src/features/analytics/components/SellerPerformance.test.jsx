import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import SellerPerformance from "./SellerPerformance";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("react-router-dom", async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    Link: ({ to, children }) => <a href={to}>{children}</a>,
  };
});

vi.mock("react-chartjs-2", () => ({
  Bar: ({ data, options }) => (
    <div
      data-testid="chart"
      data-bar-order={data.datasets[0]?.order}
      data-line-order={data.datasets[1]?.order}
      data-tooltip-title={options?.plugins?.tooltip?.callbacks?.title?.([
        { dataIndex: 0, label: data.labels[0] },
      ])}
    >
      {data.labels.join("|")}
    </div>
  ),
}));
vi.mock("./ChartDataTable", () => ({ default: () => null }));
vi.mock("@/shared/ui", () => ({
  Select: ({ children, ...props }) => <select {...props}>{children}</select>,
  Skeleton: ({ rows }) => <div data-testid="skeleton" data-rows={rows} />,
}));

const t = (key, params = {}) =>
  Object.entries(params).reduce(
    (text, [name, replacement]) =>
      text.replaceAll(`{${name}}`, String(replacement)),
    key
  );

const makeSellers = (count) =>
  Array.from({ length: count }, (_, i) => ({
    seller_id: i + 1,
    seller_name: `Seller ${String(i + 1).padStart(2, "0")}`,
    total_sales: (count - i) * 1000,
    active_contracts: count - i,
  }));

const renderCard = (sellers, onMonthChange = () => {}, isLoading = false) =>
  render(
    <SellerPerformance
      sellersPerformance={sellers}
      sellerChartOptions={{}}
      monthFilter="all"
      setMonthFilter={onMonthChange}
      rangeLabel="Ene–Nov 2026"
      isLoading={isLoading}
      t={t}
      formatCurrency={(v) => `L ${v}`}
      monthOptions={[{ value: "0", label: "January" }]}
    />
  );

describe("SellerPerformance", () => {
  it("does not render an Otros column with ten or fewer sellers", () => {
    renderCard(makeSellers(10));
    expect(screen.getByTestId("chart").textContent).not.toContain(
      "analytics.othersSellers"
    );
    expect(screen.getByText("Seller 01")).toBeInTheDocument();
  });

  it("collapses the long tail into a muted Otros column", () => {
    renderCard(makeSellers(12));
    expect(screen.getByTestId("chart").textContent).toContain(
      "analytics.othersSellers"
    );
    // Sellers 11 and 12 are not shown individually
    expect(screen.getByTestId("chart").textContent).not.toContain("Seller 11");
    expect(screen.getByTestId("chart").textContent).not.toContain("Seller 12");
    expect(screen.getByTestId("chart").textContent).toContain("Seller 10");
  });

  it("shortens long seller names on the axis while keeping the full name in the tooltip", () => {
    renderCard([
      {
        seller_id: 1,
        seller_name: "Cristofer Hernandez Lopez",
        total_sales: 3000,
        active_contracts: 3,
      },
      {
        seller_id: 2,
        seller_name: "Ana Perez",
        total_sales: 2000,
        active_contracts: 2,
      },
    ]);

    const chart = screen.getByTestId("chart");
    expect(chart.textContent).toContain("Cristofer Hernandez");
    expect(chart.textContent).not.toContain("Lopez");
    expect(chart).toHaveAttribute(
      "data-tooltip-title",
      "Cristofer Hernandez Lopez"
    );
  });

  it("exposes a card-local month filter and a link to the full ranking", () => {
    const onMonthChange = vi.fn();
    renderCard(makeSellers(3), onMonthChange);
    fireEvent.click(screen.getByLabelText("analytics.sellerMonthFilter"));
    fireEvent.click(screen.getByRole("menuitem", { name: "January" }));
    expect(onMonthChange).toHaveBeenCalledWith("0");
    expect(screen.getByText("analytics.viewAll")).toBeInTheDocument();
    expect(
      screen.getByText("analytics.sellerLocalFilterNotice")
    ).toBeInTheDocument();
  });

  it("draws the approved line above the bars", () => {
    renderCard(makeSellers(3));
    const chart = screen.getByTestId("chart");
    // Chart.js draws lower order values last, so the line (0) sits on top of
    // the bars (1).
    expect(Number(chart.getAttribute("data-bar-order"))).toBeGreaterThan(
      Number(chart.getAttribute("data-line-order"))
    );
  });

  it("shows skeletons while loading", () => {
    renderCard(makeSellers(3), () => {}, true);
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });
});
