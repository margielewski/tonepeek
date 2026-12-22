import { describe, expect, it } from "vitest";

import { parseAudioProbe } from "./audio-probe.parser";

describe("parseAudioProbe", () => {
  it("reads stream, container and tag details", () => {
    const output = JSON.stringify({
      streams: [
        {
          codec_name: "flac",
          sample_rate: "48000",
          channels: 2,
          bits_per_sample: 0,
          bits_per_raw_sample: "24",
        },
      ],
      format: {
        duration: "61.5",
        bit_rate: "900000",
        size: "6918750",
        tags: { TITLE: "Mexico", artist: "Le Wanski" },
      },
    });

    const details = parseAudioProbe(output);

    expect(details).toEqual({
      duration: 61.5,
      codec: "flac",
      sampleRate: 48000,
      channels: 2,
      bitDepth: 24,
      bitRate: 900000,
      fileSize: 6918750,
      title: "Mexico",
      artist: "Le Wanski",
    });
  });

  it("omits what the file does not declare", () => {
    const output = JSON.stringify({
      streams: [
        {
          codec_name: "aac",
          sample_rate: "44100",
          channels: 1,
          bits_per_sample: 0,
        },
      ],
      format: { duration: "10" },
    });

    const details = parseAudioProbe(output);

    expect(details).toEqual({
      duration: 10,
      codec: "aac",
      sampleRate: 44100,
      channels: 1,
    });
  });

  it("reads tags stored on the stream", () => {
    const output = JSON.stringify({
      streams: [
        {
          codec_name: "vorbis",
          sample_rate: "44100",
          channels: 2,
          tags: { title: "Glass" },
        },
      ],
      format: { duration: "2" },
    });

    const details = parseAudioProbe(output);

    expect(details.title).toBe("Glass");
  });

  it("rejects a file without an audio stream", () => {
    const output = JSON.stringify({ streams: [], format: { duration: "10" } });

    const parse = () => parseAudioProbe(output);

    expect(parse).toThrow("no audio stream");
  });

  it("rejects a file without a known duration", () => {
    const output = JSON.stringify({
      streams: [{ codec_name: "aac", sample_rate: "44100", channels: 2 }],
      format: {},
    });

    const parse = () => parseAudioProbe(output);

    expect(parse).toThrow("unknown duration");
  });
});
