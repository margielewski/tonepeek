import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type ExtensionContext } from "vscode";

import { registerAudioEditor } from "../register-audio-editor";

import { AfconvertTranscoder } from "./afconvert-transcoder";
import { FfmpegAudioDecoder } from "./ffmpeg-audio-decoder";
import { ffmpegInstallCommand } from "./ffmpeg-install-command";
import { FileAudioTranscoder } from "./file-audio-transcoder";
import { isLocalFile } from "./is-local-file";
import { runCommand } from "./run-command";
import { streamCommandOutput } from "./stream-command-output";

export function activate(context: ExtensionContext): void {
  const outputDirectory = join(tmpdir(), `audiopeek-${randomUUID()}`);

  context.subscriptions.push({
    dispose: (): void =>
      rmSync(outputDirectory, { recursive: true, force: true }),
  });
  registerAudioEditor(context, {
    ffmpegInstallCommand: ffmpegInstallCommand(process.platform),
    createDecoder: (source) =>
      isLocalFile(source)
        ? new FfmpegAudioDecoder(source.fsPath, runCommand, streamCommandOutput)
        : undefined,
    transcoder: new FileAudioTranscoder(
      outputDirectory,
      new AfconvertTranscoder(runCommand),
    ),
  });
}
