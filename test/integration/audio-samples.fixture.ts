import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const encoders = {
  "tone.wav": ["-c:a", "pcm_s16le"],
  "tone.mp3": ["-c:a", "libmp3lame"],
  "tone.ogg": ["-c:a", "vorbis", "-strict", "experimental"],
  "tone.flac": ["-c:a", "flac"],
  "tone.m4a": ["-c:a", "aac"],
  "lossless.m4a": ["-c:a", "alac"],
  "tone.aac": ["-c:a", "aac"],
} as const;

export type AudioSample = keyof typeof encoders;

export const audioSamples = Object.keys(encoders) as AudioSample[];

export const buildAudioSamples = async (directory: string): Promise<void> => {
  await Promise.all(
    audioSamples.map((sample) =>
      run("ffmpeg", [
        ...[
          "-v",
          "error",
          "-f",
          "lavfi",
          "-i",
          "sine=frequency=440:duration=20",
        ],
        ...["-ac", "2", ...encoders[sample], join(directory, sample)],
      ]),
    ),
  );
};
