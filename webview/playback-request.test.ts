import { describe, expect, it, vi } from "vitest";

import { PlaybackRequest } from "./playback-request";

const buildAudio = () => {
  const audio = {
    paused: true,
    play: vi.fn(() => {
      audio.paused = false;

      return Promise.resolve();
    }),
    pause: vi.fn(() => {
      audio.paused = true;
    }),
  };

  return audio;
};
const rejectOnce = (audio: ReturnType<typeof buildAudio>) =>
  audio.play.mockImplementationOnce(() =>
    Promise.reject(new Error("no supported sources")),
  );
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe("PlaybackRequest", () => {
  it("plays and announces the start", async () => {
    const audio = buildAudio();
    const announce = vi.fn();
    const request = new PlaybackRequest(audio, announce, vi.fn());

    request.toggle();
    await settle();

    expect(audio.paused).toBe(false);
    expect(announce).toHaveBeenCalledOnce();
    expect(request.active).toBe(true);
  });

  it("pauses a playing file", async () => {
    const audio = buildAudio();
    const request = new PlaybackRequest(audio, vi.fn(), vi.fn());

    request.toggle();
    await settle();
    request.toggle();

    expect(audio.paused).toBe(true);
    expect(request.active).toBe(false);
  });

  it("remembers a play request until a playable source is ready", async () => {
    const audio = buildAudio();
    const request = new PlaybackRequest(audio, vi.fn(), vi.fn());

    rejectOnce(audio);
    request.toggle();
    await settle();

    expect(request.active).toBe(true);

    request.resume();
    await settle();

    expect(audio.paused).toBe(false);
  });

  it("does not start a ready source nobody asked to play", () => {
    const audio = buildAudio();
    const request = new PlaybackRequest(audio, vi.fn(), vi.fn());

    request.resume();

    expect(audio.play).not.toHaveBeenCalled();
  });

  it("forgets the request when toggled again while waiting", async () => {
    const audio = buildAudio();
    const request = new PlaybackRequest(audio, vi.fn(), vi.fn());

    rejectOnce(audio);
    request.toggle();
    await settle();
    request.toggle();
    request.resume();

    expect(request.active).toBe(false);
    expect(audio.play).toHaveBeenCalledOnce();
  });

  it("forgets the request when playback is stopped from outside", async () => {
    const audio = buildAudio();
    const request = new PlaybackRequest(audio, vi.fn(), vi.fn());

    rejectOnce(audio);
    request.toggle();
    await settle();
    request.cancel();
    request.resume();

    expect(audio.play).toHaveBeenCalledOnce();
  });

  it("stays paused after the user pauses a started file", async () => {
    const audio = buildAudio();
    const request = new PlaybackRequest(audio, vi.fn(), vi.fn());

    request.toggle();
    await settle();
    audio.pause();
    request.resume();

    expect(audio.paused).toBe(true);
  });

  it("reports a rejected start", async () => {
    const audio = buildAudio();
    const reportError = vi.fn();
    const request = new PlaybackRequest(audio, vi.fn(), reportError);

    rejectOnce(audio);
    request.toggle();
    await settle();

    expect(reportError).toHaveBeenCalledOnce();
  });
});
