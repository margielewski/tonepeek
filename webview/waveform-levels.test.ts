import { describe, expect, it } from "vitest";

import { WaveformLevels } from "./waveform-levels";

describe("WaveformLevels", () => {
  it("scales bars to the loudest part", () => {
    const levels = new WaveformLevels(4);
    levels.append(Uint8Array.of(50, 0, 50, 0, 100, 0, 100, 0));

    const bars = levels.toBars(2);

    expect(bars.map((bar) => bar.height)).toEqual([0.5, 1]);
  });

  it("scales bass to the part with the most bass", () => {
    const levels = new WaveformLevels(2);
    levels.append(Uint8Array.of(100, 20, 100, 80));

    const bars = levels.toBars(2);

    expect(bars.map((bar) => bar.bass)).toEqual([0.25, 1]);
  });

  it("leaves bars that are not read yet empty", () => {
    const levels = new WaveformLevels(4);
    levels.append(Uint8Array.of(100, 255, 100, 255));

    const bars = levels.toBars(2);

    expect(bars).toEqual([
      { height: 1, bass: 1 },
      { height: 0, bass: 0 },
    ]);
  });

  it("repeats windows when there are more bars than windows", () => {
    const levels = new WaveformLevels(1);
    levels.append(Uint8Array.of(100, 0));

    const bars = levels.toBars(3);

    expect(bars.map((bar) => bar.height)).toEqual([1, 1, 1]);
  });

  it("ignores levels past the expected length", () => {
    const levels = new WaveformLevels(1);

    levels.append(Uint8Array.of(100, 0, 200, 0));

    expect(levels.toBars(1)).toEqual([{ height: 1, bass: 0 }]);
  });

  it("draws silence flat", () => {
    const levels = new WaveformLevels(2);
    levels.append(new Uint8Array(4));

    const bars = levels.toBars(1);

    expect(bars).toEqual([{ height: 0, bass: 0 }]);
  });
});
