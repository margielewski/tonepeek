import { type AudioDetails } from "./audio-details.types";

export type WebviewMessage =
  | { type: "ready" }
  | { type: "playback-started" }
  | { type: "playback-failed" }
  | { type: "open-stream"; streamId: number; startTime: number }
  | { type: "pull-stream"; streamId: number };

export type HostMessage =
  | { type: "details"; details: AudioDetails }
  | { type: "waveform-levels"; levels: Uint8Array }
  | { type: "waveform-unavailable" }
  | { type: "stream-ready"; duration: number }
  | { type: "stream-chunk"; streamId: number; data: Uint8Array }
  | { type: "stream-end"; streamId: number }
  | { type: "pause" }
  | { type: "ffmpeg-missing" }
  | { type: "transcoded"; audioUri: string }
  | { type: "playback-unavailable"; message: string };
