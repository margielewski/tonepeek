import { describe, expect, it } from "vitest";

import { waveformWindowsPerSecond } from "./waveform-resolution";

describe("waveformWindowsPerSecond", () => {
  it("spreads a fixed number of windows over a typical track", () => {
    const duration = 40;

    const windowsPerSecond = waveformWindowsPerSecond(duration);

    expect(windowsPerSecond).toBe(100);
  });

  it("keeps enough detail for long recordings", () => {
    const duration = 7200;

    const windowsPerSecond = waveformWindowsPerSecond(duration);

    expect(windowsPerSecond).toBe(20);
  });

  it("limits the detail of very short sounds", () => {
    const duration = 0.05;

    const windowsPerSecond = waveformWindowsPerSecond(duration);

    expect(windowsPerSecond).toBe(1000);
  });
});
