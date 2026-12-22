import { describe, expect, it } from "vitest";

import { WaveformAccumulator } from "./waveform-accumulator";

const sampleRate = 8000;

const buildTone = (frequency: number, seconds: number, amplitude = 1) =>
  Float32Array.from(
    { length: sampleRate * seconds },
    (_, index) =>
      amplitude * Math.sin((2 * Math.PI * frequency * index) / sampleRate),
  );

const loudnessOf = (levels: Uint8Array) =>
  [...levels].filter((_, index) => index % 2 === 0);

const bassOf = (levels: Uint8Array) =>
  [...levels].filter((_, index) => index % 2 === 1);

describe("WaveformAccumulator", () => {
  it("emits a loudness and bass pair for every completed window", () => {
    const accumulator = new WaveformAccumulator(sampleRate, 10);

    const levels = accumulator.push(new Float32Array(sampleRate));

    expect(levels).toHaveLength(20);
  });

  it("gives the same result regardless of how samples are split", () => {
    const tone = buildTone(440, 1);
    const whole = new WaveformAccumulator(sampleRate, 30);
    const split = new WaveformAccumulator(sampleRate, 30);

    const expected = [...whole.push(tone), ...whole.flush()];
    const actual = [
      ...split.push(tone.subarray(0, 777)),
      ...split.push(tone.subarray(777)),
      ...split.flush(),
    ];

    expect(actual).toEqual(expected);
  });

  it("reports louder audio with a higher level", () => {
    const accumulator = new WaveformAccumulator(sampleRate, 1);

    const [quiet] = loudnessOf(accumulator.push(buildTone(440, 1, 0.1)));
    const [loud] = loudnessOf(accumulator.push(buildTone(440, 1, 0.9)));

    expect(loud).toBeGreaterThan(quiet ?? Number.NaN);
  });

  it("tells bass from treble", () => {
    const low = new WaveformAccumulator(sampleRate, 1);
    const high = new WaveformAccumulator(sampleRate, 1);

    const [lowBass] = bassOf(low.push(buildTone(50, 1)));
    const [highBass] = bassOf(high.push(buildTone(3000, 1)));

    expect(lowBass).toBeGreaterThan(180);
    expect(highBass).toBeLessThan(10);
  });

  it("reports silence as zero", () => {
    const accumulator = new WaveformAccumulator(sampleRate, 1);

    const levels = accumulator.push(new Float32Array(sampleRate));

    expect([...levels]).toEqual([0, 0]);
  });

  it("flushes the unfinished last window once", () => {
    const accumulator = new WaveformAccumulator(sampleRate, 1);
    accumulator.push(new Float32Array(100));

    const flushed = accumulator.flush();

    expect(flushed).toHaveLength(2);
    expect(accumulator.flush()).toHaveLength(0);
  });
});
