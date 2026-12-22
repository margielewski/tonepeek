import { type WebviewMessage } from "../src/provider/webview-message.types";

import { type PlaybackPoint } from "./playback-monitor";
import { StreamPlayer } from "./stream-player";

export class PlaybackSource {
  private stream: StreamPlayer | undefined;

  public constructor(
    private readonly audio: HTMLAudioElement,
    private readonly send: (message: WebviewMessage) => void,
    private readonly onError: (error: unknown) => void,
  ) {}

  public openFile(uri: string): void {
    this.audio.src = uri;
  }

  public openStream(duration: number): void {
    this.stream = new StreamPlayer(this.audio, duration, this.send);
    this.stream.start(0);
  }

  public restart({ time, playing }: PlaybackPoint): void {
    const { audio, stream } = this;

    if (stream) {
      stream.start(time);
    } else {
      audio.load();
    }

    audio.currentTime = time;

    if (playing) {
      audio.play().catch(this.onError);
    }
  }

  public append(streamId: number, data: Uint8Array): void {
    this.stream?.append(streamId, data).catch(this.onError);
  }

  public end(streamId: number): void {
    this.stream?.end(streamId);
  }
}
