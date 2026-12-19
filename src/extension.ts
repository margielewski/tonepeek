import { type ExtensionContext, window } from "vscode";

import { AudioEditorProvider } from "./provider/audio-editor-provider";

export function activate(context: ExtensionContext): void {
  context.subscriptions.push(
    window.registerCustomEditorProvider(
      AudioEditorProvider.viewType,
      new AudioEditorProvider(context.extensionUri),
      { supportsMultipleEditorsPerDocument: true },
    ),
  );
}
