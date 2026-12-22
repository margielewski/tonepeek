import { describe, expect, it } from "vitest";

import { readWaveformLevels } from "./read-waveform-levels";

const toBytes = (samples: Float32Array) =>
  new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);

const collect = async (batches: AsyncIterable<Uint8Array>) => {
  const collected: Uint8Array[] = [];

  for await (const batch of batches) {
    collected.push(batch);
  }

  return collected;
};

async function* split(bytes: Uint8Array, size: number) {
  for (let start = 0; start < bytes.length; start += size) {
    yield await Promise.resolve(bytes.slice(start, start + size));
  }
}

describe("readWaveformLevels", () => {
  it("joins samples that are split between chunks", async () => {
    const bytes = toBytes(new Float32Array(1000).fill(0.5));
    const format = { sampleRate: 1000, windowsPerSecond: 10 };

    const aligned = await collect(
      readWaveformLevels(split(bytes, 400), format),
    );
    const misaligned = await collect(
      readWaveformLevels(split(bytes, 333), format),
    );

    expect(misaligned.flatMap((batch) => [...batch])).toEqual(
      aligned.flatMap((batch) => [...batch]),
    );
  });

  it("groups levels into batches", async () => {
    const bytes = toBytes(new Float32Array(2000).fill(0.5));
    const format = { sampleRate: 1000, windowsPerSecond: 1000 };

    const batches = await collect(readWaveformLevels(split(bytes, 40), format));

    expect(batches.length).toBeLessThan(6);
    expect(batches.reduce((sum, batch) => sum + batch.length, 0)).toBe(4000);
  });
});
