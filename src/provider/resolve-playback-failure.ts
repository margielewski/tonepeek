import { type PlaybackFailureInput } from "./playback-failure-input.types";
import { type HostMessage } from "./webview-message.types";

const unavailable = (message: string): HostMessage => ({
  type: "playback-unavailable",
  message,
});

export const resolvePlaybackFailure = async (
  input: PlaybackFailureInput,
): Promise<HostMessage> => {
  const { messages, transcode } = input;

  if (!transcode) {
    return unavailable(messages.unsupported);
  }

  if (input.alreadyConverted) {
    return unavailable(messages.conversionFailed);
  }

  try {
    const details = await input.inspect();

    if (details) {
      return { type: "stream-ready", duration: details.duration };
    }

    const audioUri = await transcode();

    return audioUri
      ? { type: "transcoded", audioUri }
      : unavailable(messages.decoderMissing);
  } catch (error) {
    input.reportError(error);

    return unavailable(messages.conversionFailed);
  }
};
