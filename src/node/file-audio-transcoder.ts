import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { Uri } from "vscode";

import { type AudioTranscoder } from "../provider/audio-transcoder.types";

import { type AfconvertTranscoder } from "./afconvert-transcoder";
import { isLocalFile } from "./is-local-file";

export class FileAudioTranscoder implements AudioTranscoder {
  public readonly outputRoot: Uri;
  private nextOutputId = 0;

  public constructor(
    private readonly outputDirectory: string,
    private readonly afconvertTranscoder: AfconvertTranscoder,
  ) {
    this.outputRoot = Uri.file(outputDirectory);
  }

  public async transcode(source: Uri): Promise<Uri | undefined> {
    if (!isLocalFile(source)) {
      return undefined;
    }

    const outputPath = join(this.outputDirectory, `${this.nextOutputId}.flac`);

    this.nextOutputId += 1;
    await mkdir(this.outputDirectory, { recursive: true });

    const transcoded = await this.afconvertTranscoder.transcode(
      source.fsPath,
      outputPath,
    );

    return transcoded ? Uri.file(outputPath) : undefined;
  }
}
