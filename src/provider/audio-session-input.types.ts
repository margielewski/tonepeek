import { type AudioDecoder } from "./audio-decoder.types";
import { type ExclusivePlayback } from "./exclusive-playback";
import { type PlaybackFailureInput } from "./playback-failure-input.types";
import { type HostMessage } from "./webview-message.types";

export interface AudioSessionInput extends Pick<
  PlaybackFailureInput,
  "transcode" | "reportError" | "messages"
> {
  decoder: AudioDecoder | undefined;
  exclusivePlayback: ExclusivePlayback;
  post: (message: HostMessage) => void;
}
