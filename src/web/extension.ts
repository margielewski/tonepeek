import { type ExtensionContext } from "vscode";

import { registerAudioEditor } from "../register-audio-editor";

export function activate(context: ExtensionContext): void {
  registerAudioEditor(context);
}
