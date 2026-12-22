import { describe, expect, it } from "vitest";

import { findDigitTime } from "./find-digit-time";

describe("findDigitTime", () => {
  it.each([
    ["0", 0],
    ["5", 100],
    ["9", 180],
  ])("maps %s to its tenth of the duration", (key, time) => {
    expect(findDigitTime(key, 200)).toBe(time);
  });

  it.each(["m", " ", "F5", "10", ""])("ignores the key %j", (key) => {
    expect(findDigitTime(key, 200)).toBeUndefined();
  });
});
