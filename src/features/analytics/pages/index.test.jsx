import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import en from "../../../locales/en.json";
import Analytics from "./index";
import { analyticsApi } from "../api";
import { projectsApi } from "@/features/projects/api";

expect.extend(matchers);

const mockShowToast = vi.fn();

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

vi.mock("../../payments/api", () => {
  const getStats = vi.fn();
  return {
    paymentsApi: { getStats, getStatsCached: (...args) => getStats(...args) },
  };
});

vi.mock("@/features/projects/api", () => ({
  projectsApi: { list: vi.fn(), get: vi.fn() },
}));

vi.mock("react-chartjs-2", () => ({
  Line: () => null,
  Bar: () => null,
  Doughnut: () => null,
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

vi.mock("../components/ExportDropdown", () => ({
  default: ({ startDate, endDate }) => (
    <div data-testid="export-props" data-start={startDate} data-end={endDate} />
  ),
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "en" }),
}));

beforeEach(() => {
  analyticsApi.getOverview.mockResolvedValue({ revenue_trend: [] });
  analyticsApi.getDistribution.mockResolvedValue({});
  analyticsApi.getPerformance.mockResolvedValue([]);
  analyticsApi.getSellers.mockResolvedValue([]);
  projectsApi.list.mockResolvedValue({
    projects: [{ id: 1, name: "Altos del Valle" }],
    pagination: { total: 1 },
  });
  projectsApi.get.mockResolvedValue({ project: { id: 1, name: "Altos del Valle" } });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Analytics project filter", () => {
  it("does not request 100 projects on load", async () => {
    render(<MemoryRouter><Analytics /></MemoryRouter>);

    await waitFor(() => expect(analyticsApi.getOverview).toHaveBeenCalled());

    const requested = projectsApi.list.mock.calls.map(([params]) => params);
    expect(requested.some((params) => params.per_page === 100)).toBe(false);
  });

  it("loads projects on demand in pages of 20 when the filter opens", async () => {
    render(<MemoryRouter><Analytics /></MemoryRouter>);

    await waitFor(() => expect(analyticsApi.getOverview).toHaveBeenCalled());
    expect(projectsApi.list).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getAllByRole("button", { name: t("analytics.allProjects") })[0]
    );

    expect(
      await screen.findByRole("option", { name: "Altos del Valle" })
    ).toBeInTheDocument();
    expect(projectsApi.list).toHaveBeenCalledWith({
      page: 1,
      per_page: 20,
      search_term: "",
    });
  });
});

describe("Analytics period orchestration", () => {
  it("fetches the current and previous-year overviews plus growth and sellers once", async () => {
    render(<MemoryRouter><Analytics /></MemoryRouter>);

    await waitFor(() =>
      expect(analyticsApi.getOverview).toHaveBeenCalledTimes(2)
    );
    expect(analyticsApi.getPerformance).toHaveBeenCalledTimes(1);
    expect(analyticsApi.getSellers).toHaveBeenCalledTimes(1);
    expect(analyticsApi.getDistribution).toHaveBeenCalledTimes(1);

    const [currentCall] = analyticsApi.getOverview.mock.calls;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    expect(currentCall[0]).toMatchObject({
      start_date: `${now.getFullYear()}-01-01`,
      end_date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate()
      )}`,
      year: now.getFullYear(),
    });
    const [previousCall] = analyticsApi.getOverview.mock.calls.slice(1);
    expect(previousCall[0].start_date).toBe(`${now.getFullYear() - 1}-01-01`);
  });

  it("refetches period surfaces but not snapshots when the range changes", async () => {
    render(<MemoryRouter><Analytics /></MemoryRouter>);
    await waitFor(() =>
      expect(analyticsApi.getOverview).toHaveBeenCalledTimes(2)
    );

    fireEvent.click(screen.getByLabelText(t("analytics.periodLabel")));
    fireEvent.click(
      screen.getByRole("menuitem", { name: t("analytics.periodMonth") })
    );

    await waitFor(() =>
      expect(analyticsApi.getOverview).toHaveBeenCalledTimes(4)
    );
    expect(analyticsApi.getDistribution).toHaveBeenCalledTimes(1);
    const { paymentsApi } = await import("../../payments/api");
    expect(paymentsApi.getStats).toHaveBeenCalledTimes(1);
  });

  it("renders neutral cards when the overview request rejects", async () => {
    analyticsApi.getOverview.mockRejectedValueOnce(new Error("boom"));
    analyticsApi.getOverview.mockRejectedValueOnce(new Error("boom"));
    render(<MemoryRouter><Analytics /></MemoryRouter>);

    await waitFor(() =>
      expect(analyticsApi.getOverview).toHaveBeenCalledTimes(2)
    );
    expect(
      screen.getAllByText(t("analytics.noPrevious")).length
    ).toBeGreaterThan(0);
  });

  it("exports the same derived range the period surfaces use", async () => {
    render(<MemoryRouter><Analytics /></MemoryRouter>);
    await waitFor(() =>
      expect(analyticsApi.getOverview).toHaveBeenCalledTimes(2)
    );

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const expectedEnd = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )}`;

    const exportNode = screen.getByTestId("export-props");
    expect(exportNode.getAttribute("data-start")).toBe(
      `${now.getFullYear()}-01-01`
    );
    expect(exportNode.getAttribute("data-end")).toBe(expectedEnd);
    expect(analyticsApi.getOverview.mock.calls[0][0].end_date).toBe(
      expectedEnd
    );
  });
});
