import { describe, expect, it, vi } from "vitest";

import { buildAudioDetails } from "../provider/audio-details.fixture";

import {
  type CommandOutcome,
  type CommandRunner,
  type CommandStreamer,
} from "./command-runner.types";
import { FfmpegAudioDecoder } from "./ffmpeg-audio-decoder";

const buildDecoder = (outcome: CommandOutcome = { status: "missing" }) => {
  const runCommand = vi.fn<CommandRunner>(() => Promise.resolve(outcome));
  const streamCommand = vi.fn<CommandStreamer>(async function* () {
    yield await Promise.resolve(new Uint8Array(4));
  });
  const decoder = new FfmpegAudioDecoder(
    "/music/set.m4a",
    runCommand,
    streamCommand,
  );
  const streamedArguments = () =>
    streamCommand.mock.calls[0]?.[1].join(" ") ?? "";

  return { decoder, streamedArguments };
};

describe("FfmpegAudioDecoder", () => {
  it("has no details when ffprobe is not installed", async () => {
    const { decoder } = buildDecoder({ status: "missing" });

    const details = await decoder.inspect();

    expect(details).toBeUndefined();
  });

  it("throws when ffprobe cannot read the file", async () => {
    const { decoder } = buildDecoder({ status: "failed", detail: "no moov" });

    const inspecting = decoder.inspect();

    await expect(inspecting).rejects.toThrow("ffprobe: no moov");
  });

  it("seeks before decoding and keeps the source format", () => {
    const { decoder, streamedArguments } = buildDecoder();
    const details = buildAudioDetails({ sampleRate: 44100, channels: 1 });

    decoder.openStream(details, 61.5);

    expect(streamedArguments()).toContain("-ss 61.500 -i /music/set.m4a");
    expect(streamedArguments()).toContain("-ac 1 -ar 44100 -c:a flac");
  });

  it("reduces surround and high resolution audio for playback", () => {
    const { decoder, streamedArguments } = buildDecoder();
    const details = buildAudioDetails({ sampleRate: 96000, channels: 6 });

    decoder.openStream(details, 0);

    expect(streamedArguments()).toContain("-ac 2 -ar 48000");
  });

  it("lets ffmpeg older than 6 stream flac in mp4", () => {
    const { decoder, streamedArguments } = buildDecoder();

    decoder.openStream(buildAudioDetails(), 0);

    expect(streamedArguments()).toContain("-strict experimental -f mp4");
  });

  it("turns decoded samples into waveform levels", async () => {
    const { decoder } = buildDecoder();

    const { value } = await decoder.readWaveform(buildAudioDetails()).next();

    expect(value).toEqual(Uint8Array.of(0, 0));
  });
});
