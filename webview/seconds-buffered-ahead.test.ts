import { describe, expect, it } from "vitest";

import { secondsBufferedAhead } from "./seconds-buffered-ahead";

const buildRanges = (...ranges: [number, number][]) => ({
  length: ranges.length,
  start: (index: number) => ranges[index]?.[0] ?? Number.NaN,
  end: (index: number) => ranges[index]?.[1] ?? Number.NaN,
});

describe("secondsBufferedAhead", () => {
  it("measures the range that contains the position", () => {
    const ranges = buildRanges([0, 10], [60, 90]);

    const ahead = secondsBufferedAhead(ranges, 70);

    expect(ahead).toBe(20);
  });

  it("returns undefined outside every range", () => {
    const ranges = buildRanges([0, 10]);

    const ahead = secondsBufferedAhead(ranges, 30);

    expect(ahead).toBeUndefined();
  });

  it("tolerates a tiny gap before the range", () => {
    const ranges = buildRanges([60.02, 90.02]);

    const ahead = secondsBufferedAhead(ranges, 60);

    expect(ahead).toBeCloseTo(30.02);
  });
});
