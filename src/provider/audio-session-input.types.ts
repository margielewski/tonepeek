import { type AudioDecoder } from "./audio-decoder.types";
import { type PlaybackFailureInput } from "./playback-failure-input.types";
import { type HostMessage } from "./webview-message.types";

export interface AudioSessionInput extends Pick<
  PlaybackFailureInput,
  "transcode" | "reportError" | "messages"
> {
  decoder: AudioDecoder | undefined;
  post: (message: HostMessage) => void;
}
