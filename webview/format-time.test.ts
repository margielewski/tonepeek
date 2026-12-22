import { describe, expect, it } from "vitest";

import { formatTime } from "./format-time";

describe("formatTime", () => {
  it.each([
    [0, "0:00"],
    [65.9, "1:05"],
    [2670, "44:30"],
    [3723, "1:02:03"],
    [Number.NaN, "0:00"],
  ])("formats %s seconds as %s", (seconds, expected) => {
    const formatted = formatTime(seconds);

    expect(formatted).toBe(expected);
  });

  it("shows fractions of a second for short sounds", () => {
    const shortDuration = 0.4;

    const formatted = formatTime(0.256, shortDuration);

    expect(formatted).toBe("0.26 s");
  });
});
