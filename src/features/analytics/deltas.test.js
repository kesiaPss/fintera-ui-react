import { describe, expect, it } from "vitest";
import {
  percentDelta,
  absoluteDelta,
  pointsDelta,
  rate,
} from "./deltas";

describe("analytics deltas", () => {
  it("computes percent deltas against the previous range", () => {
    expect(percentDelta(112, 100)).toBe("+12.0%");
    expect(percentDelta(95, 100)).toBe("-5.0%");
  });

  it("suppresses fabricated percents when the previous range has no data", () => {
    expect(percentDelta(50, 0)).toBeNull();
    expect(percentDelta(50, null)).toBeNull();
    expect(percentDelta(undefined, 10)).toBeNull();
  });

  it("computes absolute deltas for counts", () => {
    expect(absoluteDelta(21, 16)).toBe("+5");
    expect(absoluteDelta(14, 16)).toBe("-2");
    expect(absoluteDelta(14, null)).toBeNull();
  });

  it("computes point deltas for rates", () => {
    expect(pointsDelta(78, 74)).toBe("+4 pts");
    expect(pointsDelta(70, 74)).toBe("-4 pts");
    expect(pointsDelta(null, 74)).toBeNull();
  });

  it("guards conversion against zero reservations", () => {
    expect(rate(21, 27)).toBeCloseTo(77.78, 1);
    expect(rate(21, 0)).toBeNull();
    expect(rate(21, undefined)).toBeNull();
  });
});
