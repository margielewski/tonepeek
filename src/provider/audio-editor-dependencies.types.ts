import { type Uri } from "vscode";

import { type AudioDecoder } from "./audio-decoder.types";
import { type AudioTranscoder } from "./audio-transcoder.types";

export interface AudioConversion {
  createDecoder: (source: Uri) => AudioDecoder | undefined;
  transcoder: AudioTranscoder;
  ffmpegInstallCommand: string;
}

export interface AudioEditorDependencies {
  extensionUri: Uri;
  conversion: AudioConversion | undefined;
  reportError: (error: unknown) => void;
}
