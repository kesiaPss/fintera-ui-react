import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import StatsGrid from "./StatsGrid";

expect.extend(matchers);
afterEach(cleanup);

const t = (key) => key;

const stats = [
  { label: "Revenue", value: "L 100", change: "+10%" },
  { label: "Contracts", value: "4", change: "+2" },
  { label: "Ticket", value: "L 25", change: "-1%" },
  { label: "Conversion", value: "40%", caption: "2 of 5" },
];

describe("StatsGrid", () => {
  it("renders the KPI values when loaded", () => {
    render(<StatsGrid stats={stats} t={t} />);
    expect(screen.getByText("L 100")).toBeInTheDocument();
    expect(screen.getByText("Conversion")).toBeInTheDocument();
  });

  it("renders shimmer placeholders while loading", () => {
    const { container } = render(<StatsGrid stats={stats} t={t} isLoading />);
    expect(container.querySelectorAll(".motion-shimmer")).toHaveLength(12);
    expect(screen.queryByText("L 100")).not.toBeInTheDocument();
  });
});
