import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import OverdueAgeFilter from "./OverdueAgeFilter";

expect.extend(matchers);

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => key, locale: "en" }),
}));

describe("OverdueAgeFilter", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the four age buckets", () => {
    render(<OverdueAgeFilter value="" onChange={() => {}} />);

    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(
      screen.getByRole("radio", { name: "payments.overdueAgeAll" })
    ).toHaveAttribute("aria-checked", "true");
  });

  it("emits the selected bucket", () => {
    const onChange = vi.fn();
    render(<OverdueAgeFilter value="" onChange={onChange} />);

    fireEvent.click(screen.getByRole("radio", { name: "payments.overdueAge60" }));

    expect(onChange).toHaveBeenCalledWith("60");
  });

  it("marks the active bucket", () => {
    render(<OverdueAgeFilter value="90" onChange={() => {}} />);

    expect(
      screen.getByRole("radio", { name: "payments.overdueAge90Plus" })
    ).toHaveAttribute("aria-checked", "true");
  });
});
