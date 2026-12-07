import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import IncomeMixCard from "./IncomeMixCard";
import MoraCard from "./MoraCard";
import GrowthByProject from "./GrowthByProject";
import AvailabilityByProject from "./AvailabilityByProject";
import ClosingInsight from "./ClosingInsight";
import { buildClosingInsight } from "./insights";

expect.extend(matchers);

afterEach(cleanup);

vi.mock("react-router-dom", async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    Link: ({ to, children }) => <a href={to}>{children}</a>,
  };
});

vi.mock("@/shared/ui", () => ({
  Select: ({ children, ...props }) => <select {...props}>{children}</select>,
  Card: ({ title, action, children, bodyClassName }) => (
    <div className={bodyClassName}>
      <h3>{title}</h3>
      {action}
      {children}
    </div>
  ),
  Banner: ({ children, action }) => (
    <div role="note">
      {children}
      {action}
    </div>
  ),
  Skeleton: ({ rows }) => <div data-testid="skeleton" data-rows={rows} />,
}));

vi.mock("./ChartDataTable", () => ({
  default: () => null,
}));

const t = (key, params = {}) => {
  const value = key;
  return Object.entries(params).reduce(
    (text, [name, replacement]) =>
      text.replaceAll(`{${name}}`, String(replacement)),
    value
  );
};
const formatCurrency = (v) => `L ${v}`;

describe("IncomeMixCard", () => {
  it("renders a neutral state when income_mix is absent", () => {
    render(
      <IncomeMixCard incomeMix={null} t={t} formatCurrency={formatCurrency} />
    );
    expect(screen.getByText("analytics.incomeMixUnavailable")).toBeInTheDocument();
  });

  it("renders amounts and shares per category", () => {
    render(
      <IncomeMixCard
        incomeMix={{
          down_payment: 492917,
          installments: 700461,
          late_interest: 77829,
          other: 25943,
        }}
        total={1297150}
        rangeLabel="Ene–Nov 2026"
        t={t}
        formatCurrency={formatCurrency}
      />
    );
    expect(screen.getByText("analytics.mixInstallments")).toBeInTheDocument();
    expect(screen.getByText("L 700461")).toBeInTheDocument();
    expect(screen.getByText("54.0%")).toBeInTheDocument();
    expect(
      screen.getByText(/analytics.mixInsight/)
    ).toBeInTheDocument();
  });

  it("shows a skeleton while loading instead of the unavailable message", () => {
    render(
      <IncomeMixCard
        incomeMix={null}
        isLoading
        t={t}
        formatCurrency={formatCurrency}
      />
    );
    expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    expect(
      screen.queryByText("analytics.incomeMixUnavailable")
    ).not.toBeInTheDocument();
  });
});

describe("MoraCard", () => {
  it("renders aging buckets that reconcile with the total", () => {
    render(
      <MoraCard
        amount={1985948}
        installments={12}
        clients={8}
        aging={{
          days_30: { amount: 1012834, installments: 4, clients: 3 },
          days_60: { amount: 615644, installments: 3, clients: 2 },
          days_90_plus: {
            amount: 357470,
            previous_amount: 319170,
            installments: 5,
            clients: 3,
          },
        }}
        previousMonthTotal={1838000}
        topClients={{ count: 3, share: 62 }}
        compareLabel="octubre"
        t={t}
        formatCurrency={formatCurrency}
      />
    );
    expect(screen.getByText("analytics.moraBucket30")).toBeInTheDocument();
    expect(screen.getByText("L 1012834")).toBeInTheDocument();
    expect(
      screen.getByText("analytics.moraConcentration")
    ).toBeInTheDocument();
    expect(screen.getByText("+8%")).toBeInTheDocument();
    // 90+ went from 319,170 to 357,470 (+12%) and the clause uses the bucket delta.
    expect(screen.getByText("analytics.mora90Grew")).toBeInTheDocument();
  });

  it("omits the 90+ clause when the bucket has no previous amount", () => {
    render(
      <MoraCard
        amount={1000}
        installments={2}
        clients={1}
        aging={{
          days_30: { amount: 1000, installments: 2, clients: 1 },
          days_60: { amount: 0, installments: 0, clients: 0 },
          days_90_plus: { amount: 0, installments: 0, clients: 0 },
        }}
        t={t}
        formatCurrency={formatCurrency}
      />
    );
    expect(screen.queryByText("analytics.mora90Grew")).not.toBeInTheDocument();
    expect(screen.queryByText("analytics.mora90Fell")).not.toBeInTheDocument();
  });

  it("falls back to totals when aging is absent", () => {
    render(
      <MoraCard
        amount={5000}
        installments={4}
        clients={2}
        aging={null}
        t={t}
        formatCurrency={formatCurrency}
      />
    );
    expect(screen.getByText("L 5000")).toBeInTheDocument();
    expect(
      screen.queryByText("analytics.moraBucket30")
    ).not.toBeInTheDocument();
  });

  it("shows a skeleton while loading", () => {
    render(
      <MoraCard isLoading t={t} formatCurrency={formatCurrency} />
    );
    expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    expect(
      screen.queryByText("analytics.moraBucket30")
    ).not.toBeInTheDocument();
  });
});

describe("GrowthByProject", () => {
  const listedNames = ["A", "B", "C", "D", "E", "F", "I", "J", "G"];
  const elevenProjects = [
    { project_id: 1, project_name: "A", growth_percentage: 40, has_previous_period: true, current_amount: 400, previous_amount: 286 },
    { project_id: 2, project_name: "B", growth_percentage: 30, has_previous_period: true, current_amount: 300, previous_amount: 231 },
    { project_id: 3, project_name: "C", growth_percentage: 20, has_previous_period: true, current_amount: 200, previous_amount: 167 },
    { project_id: 4, project_name: "D", growth_percentage: 15, has_previous_period: true, current_amount: 150, previous_amount: 130 },
    { project_id: 5, project_name: "E", growth_percentage: 5, has_previous_period: true, current_amount: 105, previous_amount: 100 },
    { project_id: 6, project_name: "F", growth_percentage: 3, has_previous_period: true, current_amount: 103, previous_amount: 100 },
    { project_id: 7, project_name: "G", growth_percentage: -2, has_previous_period: true, current_amount: 98, previous_amount: 100 },
    { project_id: 8, project_name: "H", growth_percentage: -5, has_previous_period: true, current_amount: 95, previous_amount: 100 },
    { project_id: 9, project_name: "I", growth_percentage: 0, has_previous_period: false, current_amount: 90 },
    { project_id: 10, project_name: "J", growth_percentage: 0, has_previous_period: false, current_amount: 80 },
    { project_id: 11, project_name: "K", growth_percentage: -10, has_previous_period: true, current_amount: 90, previous_amount: 100 },
  ];

  it("lists the nine highest-growth projects plus a weighted aggregate row", () => {
    render(<GrowthByProject performance={elevenProjects} t={t} />);
    listedNames.forEach((name) =>
      expect(screen.getByText(name)).toBeInTheDocument()
    );
    expect(screen.queryByText("H")).not.toBeInTheDocument();
    expect(screen.queryByText("K")).not.toBeInTheDocument();
    expect(
      screen.getByText("analytics.othersProjects")
    ).toBeInTheDocument();
    // weighted: (95+90 - 100-100) / 200 = -7.5%
    expect(screen.getByText("-7.5%")).toBeInTheDocument();
  });

  it("sorts every row by displayed growth and counts missing history as zero", () => {
    const { container } = render(
      <GrowthByProject
        performance={[
          { project_id: 1, project_name: "A", growth_percentage: 40, has_previous_period: true, current_amount: 400, previous_amount: 286 },
          { project_id: 2, project_name: "B", growth_percentage: -10, has_previous_period: true, current_amount: 90, previous_amount: 100 },
          { project_id: 3, project_name: "C", growth_percentage: 0, has_previous_period: false, current_amount: 900 },
          { project_id: 4, project_name: "D", growth_percentage: 0, has_previous_period: false, current_amount: 800 },
          { project_id: 5, project_name: "E", growth_percentage: 25, has_previous_period: true, current_amount: 250, previous_amount: 200 },
        ]}
        t={t}
      />
    );
    const names = [...container.querySelectorAll("span[title]")].map((el) =>
      el.getAttribute("title")
    );
    // highest first; zero-growth rows tie-break by current amount
    expect(names).toEqual(["A", "E", "C", "D", "B"]);
    expect(screen.getAllByText("+0.0%")).toHaveLength(2);
  });

  it("shows +0.0% when the previous window is missing", () => {
    render(
      <GrowthByProject
        performance={[
          {
            project_id: 9,
            project_name: "New",
            growth_percentage: 0,
            has_previous_period: false,
          },
        ]}
        t={t}
      />
    );
    expect(screen.getByText("+0.0%")).toBeInTheDocument();
    expect(screen.queryByText("analytics.noPrevious")).not.toBeInTheDocument();
  });

  it("shows a skeleton while loading instead of the empty message", () => {
    render(<GrowthByProject performance={[]} isLoading t={t} />);
    expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    expect(
      screen.queryByText("analytics.growthNoProjects")
    ).not.toBeInTheDocument();
  });
});

describe("AvailabilityByProject", () => {
  it("lists the three largest projects and aggregates the rest", () => {
    render(
      <AvailabilityByProject
        distribution={{
          total_lots: 47,
          available: 15,
          reserved: 13,
          financed: 10,
          fully_paid: 9,
          projects: [
            { project_id: 1, project_name: "Mar de Plata", available: 3, reserved: 4, financed: 3, fully_paid: 2, total: 12 },
            { project_id: 2, project_name: "Jaguar", available: 5, reserved: 2, financed: 3, fully_paid: 1, total: 11 },
            { project_id: 3, project_name: "Costamar", available: 3, reserved: 3, financed: 2, fully_paid: 0, total: 8 },
            { project_id: 4, project_name: "Valle", available: 4, reserved: 4, financed: 2, fully_paid: 6, total: 16 },
          ],
        }}
        t={t}
      />
    );
    // largest by total: Valle(16), Mar de Plata(12), Jaguar(11); Costamar aggregated
    expect(screen.getByText("Valle")).toBeInTheDocument();
    expect(screen.getByText("Jaguar")).toBeInTheDocument();
    expect(screen.queryByText("Costamar")).not.toBeInTheDocument();
    expect(
      screen.getByText("analytics.othersProjects")
    ).toBeInTheDocument();
  });

  it("falls back to global counts when projects are absent", () => {
    render(
      <AvailabilityByProject
        distribution={{
          total_lots: 31,
          available: 18,
          reserved: 7,
          financed: 4,
          fully_paid: 2,
        }}
        t={t}
      />
    );
    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("shows a skeleton while loading", () => {
    render(<AvailabilityByProject distribution={null} isLoading t={t} />);
    expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    expect(screen.queryByText("18")).not.toBeInTheDocument();
  });
});

describe("buildClosingInsight", () => {
  it("pairs growth with remaining inventory", () => {
    const insight = buildClosingInsight(
      [
        { project_id: 2, project_name: "Jaguar", growth_percentage: 40, has_previous_period: true },
        { project_id: 1, project_name: "Mar de Plata", growth_percentage: 20, has_previous_period: true },
      ],
      {
        projects: [
          { project_id: 2, total: 11, available: 5 },
          { project_id: 1, total: 12, available: 8 },
        ],
      },
      t
    );
    expect(insight.text).toBe("analytics.insightGrowthInventory");
    expect(insight.link).toBe("/projects/2");
  });

  it("returns null when nothing grew", () => {
    const insight = buildClosingInsight(
      [{ project_id: 1, project_name: "A", growth_percentage: 0, has_previous_period: true }],
      { projects: [] },
      t
    );
    expect(insight).toBeNull();
  });

  it("never repeats mora: mora-only data yields no insight", () => {
    render(
      <ClosingInsight insight={null} t={t} />
    );
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
