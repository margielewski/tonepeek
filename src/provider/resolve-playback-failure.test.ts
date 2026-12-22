import { describe, expect, it, vi } from "vitest";

import { buildAudioDetails } from "./audio-details.fixture";
import { buildPlaybackFailureInput } from "./playback-failure-input.fixture";
import { resolvePlaybackFailure } from "./resolve-playback-failure";

describe("resolvePlaybackFailure", () => {
  it("streams the audio when a streaming decoder understands the file", async () => {
    const transcode = vi.fn(() => Promise.resolve("https://webview.test/x"));
    const input = buildPlaybackFailureInput({
      inspect: () => Promise.resolve(buildAudioDetails({ duration: 2670 })),
      transcode,
    });

    const reply = await resolvePlaybackFailure(input);

    expect(reply).toEqual({ type: "stream-ready", duration: 2670 });
    expect(transcode).not.toHaveBeenCalled();
  });

  it("replies with the transcoded audio when conversion succeeds", async () => {
    const input = buildPlaybackFailureInput({
      transcode: () => Promise.resolve("https://webview.test/out.flac"),
    });

    const reply = await resolvePlaybackFailure(input);

    expect(reply).toEqual({
      type: "transcoded",
      audioUri: "https://webview.test/out.flac",
    });
  });

  it("reports the format as unsupported when the host cannot transcode", async () => {
    const input = buildPlaybackFailureInput({ transcode: undefined });

    const reply = await resolvePlaybackFailure(input);

    expect(reply).toEqual({
      type: "playback-unavailable",
      message: "unsupported",
    });
  });

  it("asks for a decoder when none is installed", async () => {
    const input = buildPlaybackFailureInput({
      transcode: () => Promise.resolve(undefined),
    });

    const reply = await resolvePlaybackFailure(input);

    expect(reply).toEqual({
      type: "playback-unavailable",
      message: "decoder missing",
    });
  });

  it("reports a failed conversion and passes the error on", async () => {
    const failure = new Error("ffmpeg: invalid data");
    const reportError = vi.fn();
    const input = buildPlaybackFailureInput({
      transcode: () => Promise.reject(failure),
      reportError,
    });

    const reply = await resolvePlaybackFailure(input);

    expect(reply).toEqual({
      type: "playback-unavailable",
      message: "conversion failed",
    });
    expect(reportError).toHaveBeenCalledWith(failure);
  });

  it("does not convert again when the converted audio fails too", async () => {
    const transcode = vi.fn(() => Promise.resolve("https://webview.test/x"));
    const input = buildPlaybackFailureInput({
      alreadyConverted: true,
      transcode,
    });

    const reply = await resolvePlaybackFailure(input);

    expect(reply).toEqual({
      type: "playback-unavailable",
      message: "conversion failed",
    });
    expect(transcode).not.toHaveBeenCalled();
  });
});
