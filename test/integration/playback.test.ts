import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { audioSamples, buildAudioSamples } from "./audio-samples.fixture";
import { VscodeWindow } from "./vscode-window";

const startPlayback = `
  document.querySelector("audio").volume = 0;
  document.querySelector(".play").click();
`;
const playbackState = `(() => {
  const { currentTime, paused, readyState, error } = document.querySelector("audio");
  const { visibilityState } = document;

  return { currentTime, paused, readyState, error: error?.message, visibilityState };
})()`;
const isHintVisible = `!document.querySelector(".ffmpeg-hint").hidden`;
const details = `document.querySelector(".details").innerText`;

const isPastStart = (time: number) => time > 1;

let samples: string;
let vscode: VscodeWindow;

const waitForExtension = () =>
  vi.waitFor(
    async () => {
      const probe = join(samples, `probe-${randomUUID()}.m4a`);

      await copyFile(join(samples, "tone.m4a"), probe);
      await vscode.open(probe, 3000);
    },
    { timeout: 60_000, interval: 250 },
  );

const launchWithExtension = async (environment?: NodeJS.ProcessEnv) => {
  vscode = await VscodeWindow.launch(environment);
  await waitForExtension();
};

const play = async (file: string): Promise<void> => {
  await vscode.open(file);
  await vscode.inPlayer(file, startPlayback);
};

const expectPlayback = (file: string) =>
  vi.waitFor(
    async () =>
      expect(await vscode.inPlayer(file, playbackState)).toEqual(
        expect.objectContaining({ currentTime: expect.toSatisfy(isPastStart) }),
      ),
    { timeout: 15_000, interval: 250 },
  );

beforeAll(async () => {
  samples = await mkdtemp(join(tmpdir(), "tp-samples-"));
  await buildAudioSamples(samples);
});

afterAll(() => rm(samples, { recursive: true, force: true }));

describe("playback with ffmpeg", () => {
  beforeAll(() => launchWithExtension());

  afterAll(() => vscode.close());

  it.each(audioSamples)("opens and plays %s", async (sample) => {
    const file = join(samples, sample);

    await play(file);

    await expectPlayback(file);
    await vi.waitFor(
      async () =>
        expect(await vscode.inPlayer(file, details)).toContain("44.1 kHz"),
      { timeout: 15_000, interval: 250 },
    );
  });
});

describe("playback without ffmpeg", () => {
  beforeAll(() => launchWithExtension({ ...process.env, PATH: samples }));

  afterAll(() => vscode.close());

  it("plays a format VS Code can decode", async () => {
    const file = join(samples, "tone.mp3");

    await play(file);

    await expectPlayback(file);
  });

  it("explains how to install ffmpeg for other formats", async () => {
    const file = join(samples, "tone.m4a");

    await play(file);

    await vi.waitFor(
      async () => expect(await vscode.inPlayer(file, isHintVisible)).toBe(true),
      { timeout: 15_000, interval: 250 },
    );
  });
});
