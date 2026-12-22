import { type CustomDocument, type Uri, workspace } from "vscode";

import { type AudioEditorDependencies } from "./audio-editor-dependencies.types";

export class AudioDocument implements CustomDocument {
  private transcoded: Promise<Uri | undefined> | undefined;

  public constructor(
    public readonly uri: Uri,
    private readonly dependencies: AudioEditorDependencies,
  ) {}

  public transcode(): Promise<Uri | undefined> {
    this.transcoded ??=
      this.dependencies.conversion?.transcoder.transcode(this.uri) ??
      Promise.resolve(undefined);

    return this.transcoded;
  }

  public dispose(): void {
    void this.removeTranscodedAudio();
  }

  private async removeTranscodedAudio(): Promise<void> {
    const [transcoding] = await Promise.allSettled([this.transcoded]);

    if (transcoding.status !== "fulfilled" || !transcoding.value) {
      return;
    }

    try {
      await workspace.fs.delete(transcoding.value);
    } catch (error) {
      this.dependencies.reportError(error);
    }
  }
}
