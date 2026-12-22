import { describe, expect, it, vi } from "vitest";

import { buildAudioDetails } from "./audio-details.fixture";
import { AudioSession } from "./audio-session";
import { type AudioSessionInput } from "./audio-session-input.types";
import { ExclusivePlayback } from "./exclusive-playback";
import { type HostMessage } from "./webview-message.types";

const chunk = (value: number) => Uint8Array.of(value);

async function* generate(...chunks: Uint8Array[]) {
  await Promise.resolve();
  yield* chunks;
}

const buildSession = (overrides: Partial<AudioSessionInput> = {}) => {
  const posted: HostMessage[] = [];
  const reportError = vi.fn();
  const session = new AudioSession({
    decoder: {
      inspect: () => Promise.resolve(buildAudioDetails()),
      openStream: () => generate(chunk(1), chunk(2)),
      readWaveform: () => generate(chunk(10), chunk(20)),
    },
    transcode: undefined,
    exclusivePlayback: new ExclusivePlayback(),
    post: (message) => posted.push(message),
    reportError,
    messages: {
      unsupported: "unsupported",
      decoderMissing: "decoder missing",
      conversionFailed: "conversion failed",
    },
    ...overrides,
  });

  return { session, posted, reportError };
};

describe("AudioSession", () => {
  it("sends details followed by the waveform once the webview is ready", async () => {
    const { session, posted } = buildSession();

    await session.handle({ type: "ready" });

    expect(posted).toEqual([
      { type: "details", details: buildAudioDetails() },
      { type: "waveform-levels", levels: chunk(10) },
      { type: "waveform-levels", levels: chunk(20) },
    ]);
  });

  it("leaves the waveform to the webview when there is no decoder", async () => {
    const { session, posted } = buildSession({ decoder: undefined });

    await session.handle({ type: "ready" });

    expect(posted).toEqual([{ type: "waveform-unavailable" }]);
  });

  it("reports an inspection error and leaves the waveform to the webview", async () => {
    const failure = new Error("ffprobe: invalid data");
    const { session, posted, reportError } = buildSession({
      decoder: {
        inspect: () => Promise.reject(failure),
        openStream: () => generate(),
        readWaveform: () => generate(),
      },
    });

    await session.handle({ type: "ready" });

    expect(posted).toEqual([{ type: "waveform-unavailable" }]);
    expect(reportError).toHaveBeenCalledWith(failure);
  });

  it("sends one stream chunk per pull and then the end", async () => {
    const { session, posted } = buildSession();
    await session.handle({ type: "open-stream", streamId: 1, startTime: 0 });

    await session.handle({ type: "pull-stream", streamId: 1 });
    await session.handle({ type: "pull-stream", streamId: 1 });
    await session.handle({ type: "pull-stream", streamId: 1 });

    expect(posted).toEqual([
      { type: "stream-chunk", streamId: 1, data: chunk(1) },
      { type: "stream-chunk", streamId: 1, data: chunk(2) },
      { type: "stream-end", streamId: 1 },
    ]);
  });

  it("answers a pull that arrives while the stream is still opening", async () => {
    const { session, posted } = buildSession();

    await Promise.all([
      session.handle({ type: "open-stream", streamId: 1, startTime: 0 }),
      session.handle({ type: "pull-stream", streamId: 1 }),
    ]);

    expect(posted).toEqual([
      { type: "stream-chunk", streamId: 1, data: chunk(1) },
    ]);
  });

  it("closes the previous stream when a new position is opened", async () => {
    const closed: number[] = [];
    const startTimes: number[] = [];
    const { session, posted } = buildSession({
      decoder: {
        inspect: () => Promise.resolve(buildAudioDetails()),
        openStream: async function* (_details, startTime) {
          startTimes.push(startTime);

          try {
            yield await Promise.resolve(chunk(1));
            yield chunk(2);
          } finally {
            closed.push(startTime);
          }
        },
        readWaveform: () => generate(),
      },
    });
    await session.handle({ type: "open-stream", streamId: 1, startTime: 5 });
    await session.handle({ type: "pull-stream", streamId: 1 });

    await session.handle({ type: "open-stream", streamId: 2, startTime: 60 });
    await session.handle({ type: "pull-stream", streamId: 1 });
    await session.handle({ type: "pull-stream", streamId: 2 });

    expect(startTimes).toEqual([5, 60]);
    expect(closed).toEqual([5]);
    expect(posted.at(-1)).toEqual({
      type: "stream-chunk",
      streamId: 2,
      data: chunk(1),
    });
    expect(posted).toHaveLength(2);
  });

  it("tells the webview when the stream breaks", async () => {
    const failure = new Error("ffmpeg: broken");
    const { session, posted, reportError } = buildSession({
      decoder: {
        inspect: () => Promise.resolve(buildAudioDetails()),
        openStream: async function* () {
          yield await Promise.reject<Uint8Array>(failure);
        },
        readWaveform: () => generate(),
      },
    });
    await session.handle({ type: "open-stream", streamId: 1, startTime: 0 });

    await session.handle({ type: "pull-stream", streamId: 1 });

    expect(posted).toEqual([
      { type: "playback-unavailable", message: "conversion failed" },
    ]);
    expect(reportError).toHaveBeenCalledWith(failure);
  });

  it("offers a stream after native playback fails and gives up the second time", async () => {
    const { session, posted } = buildSession({
      transcode: () => Promise.resolve(undefined),
    });

    await session.handle({ type: "playback-failed" });
    await session.handle({ type: "playback-failed" });

    expect(posted).toEqual([
      { type: "stream-ready", duration: 120 },
      { type: "playback-unavailable", message: "conversion failed" },
    ]);
  });

  it("mentions missing ffmpeg before falling back to a conversion", async () => {
    const { session, posted } = buildSession({
      decoder: {
        inspect: () => Promise.resolve(undefined),
        openStream: () => generate(),
        readWaveform: () => generate(),
      },
      transcode: () => Promise.resolve("https://webview.test/0.flac"),
    });

    await session.handle({ type: "playback-failed" });

    expect(posted).toEqual([
      { type: "ffmpeg-missing" },
      { type: "transcoded", audioUri: "https://webview.test/0.flac" },
    ]);
  });

  it("does not blame ffmpeg for a file it could not reach", async () => {
    const { session, posted } = buildSession({
      decoder: undefined,
      transcode: () => Promise.resolve(undefined),
    });

    await session.handle({ type: "playback-failed" });

    expect(posted).toEqual([
      { type: "playback-unavailable", message: "unsupported" },
    ]);
  });

  it("pauses the audio in another tab when playback starts", async () => {
    const exclusivePlayback = new ExclusivePlayback();
    const first = buildSession({ exclusivePlayback });
    const second = buildSession({ exclusivePlayback });
    await first.session.handle({ type: "playback-started" });

    await second.session.handle({ type: "playback-started" });

    expect(first.posted).toEqual([{ type: "pause" }]);
    expect(second.posted).toEqual([]);
  });

  it("does not message a closed tab when playback starts elsewhere", async () => {
    const exclusivePlayback = new ExclusivePlayback();
    const closed = buildSession({ exclusivePlayback });
    const open = buildSession({ exclusivePlayback });
    await closed.session.handle({ type: "playback-started" });
    closed.session.dispose();

    await open.session.handle({ type: "playback-started" });

    expect(closed.posted).toEqual([]);
  });

  it("stops reading the waveform when disposed", async () => {
    const { session, posted } = buildSession({
      decoder: {
        inspect: () => Promise.resolve(buildAudioDetails()),
        openStream: () => generate(),
        readWaveform: async function* () {
          yield await Promise.resolve(chunk(10));
          session.dispose();
          yield chunk(20);
        },
      },
    });

    await session.handle({ type: "ready" });

    expect(posted.at(-1)).toEqual({
      type: "waveform-levels",
      levels: chunk(10),
    });
  });
});
