import { type AudioDecoder } from "../provider/audio-decoder.types";
import { type AudioDetails } from "../provider/audio-details.types";
import { waveformWindowsPerSecond } from "../waveform/waveform-resolution";

import { parseAudioProbe } from "./audio-probe.parser";
import {
  type CommandRunner,
  type CommandStreamer,
} from "./command-runner.types";
import { readWaveformLevels } from "./read-waveform-levels";

const quietArguments = ["-v", "error", "-nostdin"];
const waveformSampleRate = 11025;
const maximumStreamSampleRate = 48000;
const probedEntries = [
  "format=duration,bit_rate,size",
  "format_tags=title,artist",
  "stream=codec_name,sample_rate,channels,bits_per_sample,bits_per_raw_sample,bit_rate",
  "stream_tags=title,artist",
].join(":");

export class FfmpegAudioDecoder implements AudioDecoder {
  public constructor(
    private readonly sourcePath: string,
    private readonly runCommand: CommandRunner,
    private readonly streamCommand: CommandStreamer,
  ) {}

  public async inspect(): Promise<AudioDetails | undefined> {
    const outcome = await this.runCommand("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      probedEntries,
      "-of",
      "json",
      this.sourcePath,
    ]);

    if (outcome.status === "failed") {
      throw new Error(`ffprobe: ${outcome.detail}`);
    }

    return outcome.status === "completed"
      ? parseAudioProbe(outcome.output)
      : undefined;
  }

  public openStream(
    details: AudioDetails,
    startTime: number,
  ): AsyncGenerator<Uint8Array> {
    return this.streamCommand("ffmpeg", [
      ...quietArguments,
      "-ss",
      startTime.toFixed(3),
      ...this.firstAudioTrack(),
      "-ac",
      String(Math.min(details.channels, 2)),
      "-ar",
      String(Math.min(details.sampleRate, maximumStreamSampleRate)),
      "-c:a",
      "flac",
      "-sample_fmt",
      "s16",
      "-strict",
      "experimental",
      "-f",
      "mp4",
      "-movflags",
      "frag_keyframe+empty_moov+default_base_moof",
      "-frag_duration",
      "500000",
      "pipe:1",
    ]);
  }

  public readWaveform(details: AudioDetails): AsyncGenerator<Uint8Array> {
    const samples = this.streamCommand("ffmpeg", [
      ...quietArguments,
      ...this.firstAudioTrack(),
      "-ac",
      "1",
      "-ar",
      String(waveformSampleRate),
      "-f",
      "f32le",
      "pipe:1",
    ]);

    return readWaveformLevels(samples, {
      sampleRate: waveformSampleRate,
      windowsPerSecond: waveformWindowsPerSecond(details.duration),
    });
  }

  private firstAudioTrack(): string[] {
    return ["-i", this.sourcePath, "-map", "0:a:0"];
  }
}
