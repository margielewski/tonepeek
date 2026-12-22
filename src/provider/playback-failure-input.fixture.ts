import { type PlaybackFailureInput } from "./playback-failure-input.types";

export const buildPlaybackFailureInput = (
  overrides: Partial<PlaybackFailureInput> = {},
): PlaybackFailureInput => ({
  alreadyConverted: false,
  inspect: () => Promise.resolve(undefined),
  transcode: () => Promise.resolve("https://webview.test/transcoded/0.flac"),
  reportError: () => undefined,
  messages: {
    unsupported: "unsupported",
    decoderMissing: "decoder missing",
    conversionFailed: "conversion failed",
  },
  ...overrides,
});
