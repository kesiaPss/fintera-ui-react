import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import Slider from "./Slider";

expect.extend(matchers);

afterEach(cleanup);

describe("Slider", () => {
  it("renders the label, value, hints and notice", () => {
    render(
      <Slider
        label="Reservation amount"
        description="Deposit to lock the lot today."
        value={25000}
        min={5000}
        max={50000}
        onChange={vi.fn()}
        formatValue={(value) => `HNL ${value}`}
        minLabel="Minimum: HNL 5,000"
        maxLabel="Maximum: HNL 50,000"
        notice="100% creditable"
      />
    );

    expect(screen.getByText("Reservation amount")).toBeInTheDocument();
    expect(
      screen.getByText("Deposit to lock the lot today.")
    ).toBeInTheDocument();
    expect(screen.getByText("Minimum: HNL 5,000")).toBeInTheDocument();
    expect(screen.getByText("Maximum: HNL 50,000")).toBeInTheDocument();
    expect(screen.getByText("100% creditable")).toBeInTheDocument();

    const slider = screen.getByRole("slider", { name: "Reservation amount" });
    expect(slider.value).toBe("25000");
    expect(slider).toHaveAttribute("min", "5000");
    expect(slider).toHaveAttribute("max", "50000");
    expect(slider).toHaveAttribute("aria-valuetext", "HNL 25000");
  });

  it("reports numeric changes", () => {
    const onChange = vi.fn();
    render(
      <Slider
        label="Term"
        value={12}
        min={3}
        max={24}
        onChange={onChange}
      />
    );

    fireEvent.change(screen.getByRole("slider", { name: "Term" }), {
      target: { value: "18" },
    });

    expect(onChange).toHaveBeenCalledWith(18);
  });

  it("clamps the visual value to the configured range", () => {
    render(
      <Slider
        label="Term"
        value={30}
        min={3}
        max={24}
        onChange={vi.fn()}
        formatValue={(value) => `${value} months`}
      />
    );

    const slider = screen.getByRole("slider", { name: "Term" });
    expect(slider.value).toBe("24");
    expect(slider).toHaveAttribute("aria-valuetext", "24 months");
  });

  it("renders a value badge and quick options with aria-pressed", () => {
    const onQuickSelect = vi.fn();
    render(
      <Slider
        label="Initial down payment"
        value={150000}
        min={150000}
        max={600000}
        onChange={vi.fn()}
        valueBadge="20%"
        quickOptions={[
          { label: "Minimum", value: 150000 },
          { label: "Maximum", value: 600000 },
        ]}
        onQuickSelect={onQuickSelect}
      />
    );

    expect(screen.getByText("20%")).toBeInTheDocument();
    const minimum = screen.getByRole("button", { name: "Minimum" });
    const maximum = screen.getByRole("button", { name: "Maximum" });
    expect(minimum).toHaveAttribute("aria-pressed", "true");
    expect(maximum).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(maximum);
    expect(onQuickSelect).toHaveBeenCalledWith(600000);
  });

  it("supports disabled and invalid states", () => {
    render(
      <Slider
        label="Amount"
        ariaLabel="Amount slider"
        value={10}
        min={0}
        max={100}
        onChange={vi.fn()}
        disabled
        invalid
      />
    );

    const slider = screen.getByRole("slider", { name: "Amount slider" });
    expect(slider).toBeDisabled();
    expect(slider).toHaveAttribute("aria-invalid", "true");
  });
});
