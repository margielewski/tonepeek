import { type CommandRunner } from "./command-runner.types";

export class AfconvertTranscoder {
  public constructor(private readonly runCommand: CommandRunner) {}

  public async transcode(
    sourcePath: string,
    outputPath: string,
  ): Promise<boolean> {
    const outcome = await this.runCommand("afconvert", [
      "-f",
      "flac",
      "-d",
      "flac",
      sourcePath,
      outputPath,
    ]);

    if (outcome.status === "failed") {
      throw new Error(`afconvert: ${outcome.detail}`);
    }

    return outcome.status === "completed";
  }
}
