import { type WebviewMessage } from "../src/provider/webview-message.types";

import { secondsBufferedAhead } from "./seconds-buffered-ahead";

const streamType = 'audio/mp4; codecs="flac"';
const secondsToBuffer = 30;
const secondsToKeep = 20;
const seekPreroll = 0.05;

export class StreamPlayer {
  private mediaSource = new MediaSource();
  private buffer: SourceBuffer | undefined;
  private streamId = 0;
  private waitingForChunk = false;
  private streamEnded = false;

  public constructor(
    private readonly audio: HTMLAudioElement,
    private readonly duration: number,
    private readonly send: (message: WebviewMessage) => void,
  ) {
    audio.addEventListener("seeking", () => this.followSeek());
    audio.addEventListener("timeupdate", () => this.requestChunk());
  }

  public start(time: number): void {
    this.buffer = undefined;
    this.mediaSource = new MediaSource();
    this.mediaSource.addEventListener("sourceopen", () => this.open(time), {
      once: true,
    });
    this.audio.src = URL.createObjectURL(this.mediaSource);
  }

  public async append(streamId: number, data: Uint8Array): Promise<void> {
    const { buffer } = this;

    if (!buffer || streamId !== this.streamId) {
      return;
    }

    buffer.appendBuffer(Uint8Array.from(data));
    await this.whenIdle(buffer);

    if (streamId !== this.streamId) {
      return;
    }

    await this.dropPlayedAudio(buffer);

    if (streamId === this.streamId) {
      this.waitingForChunk = false;
      this.requestChunk();
    }
  }

  public end(streamId: number): void {
    if (streamId !== this.streamId) {
      return;
    }

    this.waitingForChunk = false;
    this.streamEnded = true;

    if (this.mediaSource.readyState === "open") {
      this.mediaSource.endOfStream();
    }
  }

  private open(time: number): void {
    URL.revokeObjectURL(this.audio.src);
    this.mediaSource.duration = this.duration;
    this.buffer = this.mediaSource.addSourceBuffer(streamType);
    void this.streamFrom(Math.max(0, time - seekPreroll));
  }

  private followSeek(): void {
    const { currentTime, buffered } = this.audio;

    if (secondsBufferedAhead(buffered, currentTime) === undefined) {
      void this.streamFrom(Math.max(0, currentTime - seekPreroll));
    } else {
      this.requestChunk();
    }
  }

  private async streamFrom(startTime: number): Promise<void> {
    const { buffer } = this;

    if (!buffer) {
      return;
    }

    this.streamId += 1;
    this.waitingForChunk = true;
    this.streamEnded = false;

    const { streamId } = this;

    await this.whenIdle(buffer);

    if (streamId !== this.streamId) {
      return;
    }

    if (this.mediaSource.readyState === "open") {
      buffer.abort();
    }

    buffer.remove(0, Number.POSITIVE_INFINITY);
    await this.whenIdle(buffer);

    if (streamId !== this.streamId) {
      return;
    }

    buffer.timestampOffset = startTime;
    this.send({ type: "open-stream", streamId, startTime });
    this.waitingForChunk = false;
    this.requestChunk();
  }

  private requestChunk(): void {
    const { currentTime, buffered } = this.audio;
    const ahead = secondsBufferedAhead(buffered, currentTime) ?? 0;

    if (this.waitingForChunk || this.streamEnded || ahead > secondsToBuffer) {
      return;
    }

    this.waitingForChunk = true;
    this.send({ type: "pull-stream", streamId: this.streamId });
  }

  private async dropPlayedAudio(buffer: SourceBuffer): Promise<void> {
    const { currentTime, buffered } = this.audio;
    const playedUntil = currentTime - secondsToKeep;

    if (buffered.length > 0 && playedUntil - buffered.start(0) > 5) {
      buffer.remove(0, playedUntil);
      await this.whenIdle(buffer);
    }
  }

  private async whenIdle(buffer: SourceBuffer): Promise<void> {
    while (buffer.updating) {
      await new Promise((resolve) => {
        buffer.addEventListener("updateend", resolve, { once: true });
      });
    }
  }
}
