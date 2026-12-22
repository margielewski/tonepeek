import { type ExtensionContext, window } from "vscode";

import { type AudioConversion } from "./provider/audio-editor-dependencies.types";
import { AudioEditorProvider } from "./provider/audio-editor-provider";

export const registerAudioEditor = (
  context: ExtensionContext,
  conversion?: AudioConversion,
): void => {
  const log = window.createOutputChannel("AudioPeek", { log: true });
  const provider = new AudioEditorProvider({
    extensionUri: context.extensionUri,
    conversion,
    reportError: (error: unknown): void =>
      log.error(error instanceof Error ? error : String(error)),
  });

  context.subscriptions.push(
    log,
    window.registerCustomEditorProvider(
      AudioEditorProvider.viewType,
      provider,
      {
        supportsMultipleEditorsPerDocument: true,
        webviewOptions: { retainContextWhenHidden: true },
      },
    ),
  );
};
