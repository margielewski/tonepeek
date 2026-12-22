import { describe, expect, it } from "vitest";

import { buildAudioDetails } from "../src/provider/audio-details.fixture";

import { formatDetails } from "./format-details";

const channelNames = { mono: "Mono", stereo: "Stereo" };

describe("formatDetails", () => {
  it("lists what is known about the file", () => {
    const details = buildAudioDetails({
      codec: "flac",
      sampleRate: 44100,
      bitDepth: 24,
      bitRate: 96001,
      fileSize: 32502924,
    });

    const formatted = formatDetails(details, channelNames);

    expect(formatted).toEqual([
      "FLAC",
      "44.1 kHz",
      "24 bit",
      "Stereo",
      "96 kb/s",
      "31 MB",
    ]);
  });

  it("skips unknown values and names mono", () => {
    const details = buildAudioDetails({ sampleRate: 48000, channels: 1 });

    const formatted = formatDetails(details, channelNames);

    expect(formatted).toEqual(["AAC", "48 kHz", "Mono"]);
  });

  it("shows the channel count and small sizes", () => {
    const details = buildAudioDetails({
      codec: "pcm_s16le",
      channels: 6,
      fileSize: 34816,
    });

    const formatted = formatDetails(details, channelNames);

    expect(formatted).toEqual(["PCM", "44.1 kHz", "6 ch", "34 KB"]);
  });
});
