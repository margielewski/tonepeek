import { type Uri } from "vscode";

export interface AudioTranscoder {
  readonly outputRoot: Uri;
  transcode(source: Uri): Promise<Uri | undefined>;
}
