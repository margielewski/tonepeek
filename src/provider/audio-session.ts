import { type AudioDetails } from "./audio-details.types";
import { type AudioSessionInput } from "./audio-session-input.types";
import { resolvePlaybackFailure } from "./resolve-playback-failure";
import { type WebviewMessage } from "./webview-message.types";

interface OpenStream {
  id: number;
  chunks: AsyncGenerator<Uint8Array>;
}

export class AudioSession {
  private inspection: Promise<AudioDetails | undefined> | undefined;
  private stream: OpenStream | undefined;
  private requestedStreamId = 0;
  private opening: Promise<void> | undefined;
  private alreadyConverted = false;
  private disposed = false;

  public constructor(private readonly input: AudioSessionInput) {}

  public async handle(message: WebviewMessage): Promise<void> {
    switch (message.type) {
      case "ready":
        return this.describeAudio();
      case "playback-started":
        return this.input.exclusivePlayback.start(this);
      case "playback-failed":
        return this.recoverPlayback();
      case "open-stream":
        this.opening = this.openStream(message.streamId, message.startTime);
        return this.opening;
      case "pull-stream":
        return this.sendNextChunk(message.streamId);
    }
  }

  public pause(): void {
    this.input.post({ type: "pause" });
  }

  public dispose(): void {
    this.disposed = true;
    this.input.exclusivePlayback.release(this);
    this.closeStream();
  }

  private inspect(): Promise<AudioDetails | undefined> {
    this.inspection ??=
      this.input.decoder?.inspect() ?? Promise.resolve(undefined);

    return this.inspection;
  }

  private async describeAudio(): Promise<void> {
    const { decoder, post, reportError } = this.input;

    try {
      const details = await this.inspect();

      if (!decoder || !details) {
        post({ type: "waveform-unavailable" });
        return;
      }

      post({ type: "details", details });

      for await (const levels of decoder.readWaveform(details)) {
        if (this.disposed) {
          return;
        }

        post({ type: "waveform-levels", levels });
      }
    } catch (error) {
      reportError(error);
      post({ type: "waveform-unavailable" });
    }
  }

  private async recoverPlayback(): Promise<void> {
    const { decoder, transcode, reportError, messages, post } = this.input;
    const convertWithoutFfmpeg =
      decoder &&
      transcode &&
      ((): Promise<string | undefined> => {
        post({ type: "ffmpeg-missing" });
        return transcode();
      });
    const reply = await resolvePlaybackFailure({
      alreadyConverted: this.alreadyConverted,
      inspect: () => this.inspect(),
      transcode: convertWithoutFfmpeg,
      reportError,
      messages,
    });

    this.alreadyConverted ||= reply.type !== "playback-unavailable";
    post(reply);
  }

  private async openStream(id: number, startTime: number): Promise<void> {
    this.requestedStreamId = id;
    this.closeStream();

    const details = await this.inspect();

    if (this.disposed || this.requestedStreamId !== id) {
      return;
    }

    const chunks =
      details && this.input.decoder?.openStream(details, startTime);

    this.stream = chunks && { id, chunks };
  }

  private async sendNextChunk(streamId: number): Promise<void> {
    const { post, reportError, messages } = this.input;

    try {
      await this.opening;

      const { stream } = this;

      if (stream?.id !== streamId) {
        return;
      }

      const next = await stream.chunks.next();

      if (this.stream !== stream) {
        return;
      }

      post(
        next.done
          ? { type: "stream-end", streamId }
          : { type: "stream-chunk", streamId, data: next.value },
      );
    } catch (error) {
      reportError(error);
      post({
        type: "playback-unavailable",
        message: messages.conversionFailed,
      });
    }
  }

  private closeStream(): void {
    const { stream } = this;

    this.stream = undefined;
    stream?.chunks.return(undefined).catch(this.input.reportError);
  }
}
