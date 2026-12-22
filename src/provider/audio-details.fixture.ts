import { type AudioDetails } from "./audio-details.types";

export const buildAudioDetails = (
  overrides: Partial<AudioDetails> = {},
): AudioDetails => ({
  duration: 120,
  codec: "aac",
  sampleRate: 44100,
  channels: 2,
  ...overrides,
});
