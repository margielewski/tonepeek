import { type AudioDetails } from "./audio-details.types";

export interface PlaybackFailureMessages {
  unsupported: string;
  decoderMissing: string;
  conversionFailed: string;
}

export interface PlaybackFailureInput {
  alreadyConverted: boolean;
  inspect: () => Promise<AudioDetails | undefined>;
  transcode: (() => Promise<string | undefined>) | undefined;
  reportError: (error: unknown) => void;
  messages: PlaybackFailureMessages;
}
