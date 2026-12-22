import { WaveformAccumulator } from "../waveform/waveform-accumulator";

export interface WaveformFormat {
  sampleRate: number;
  windowsPerSecond: number;
}

const bytesPerSample = Float32Array.BYTES_PER_ELEMENT;
const batchSize = 1024;

export async function* readWaveformLevels(
  chunks: AsyncIterable<Uint8Array>,
  format: WaveformFormat,
): AsyncGenerator<Uint8Array> {
  const accumulator = new WaveformAccumulator(
    format.sampleRate,
    format.windowsPerSecond,
  );
  let remainder = Buffer.alloc(0);
  let batch = Buffer.alloc(0);

  for await (const chunk of chunks) {
    const bytes = Buffer.concat([remainder, chunk]);
    const usableLength = bytes.length - (bytes.length % bytesPerSample);
    const samples = new Float32Array(usableLength / bytesPerSample);

    new Uint8Array(samples.buffer).set(bytes.subarray(0, usableLength));
    remainder = bytes.subarray(usableLength);
    batch = Buffer.concat([batch, accumulator.push(samples)]);

    if (batch.length >= batchSize) {
      yield Uint8Array.from(batch);
      batch = Buffer.alloc(0);
    }
  }

  batch = Buffer.concat([batch, accumulator.flush()]);

  if (batch.length > 0) {
    yield Uint8Array.from(batch);
  }
}
