import {
  type CustomDocument,
  type CustomReadonlyEditorProvider,
  env,
  l10n,
  Uri,
  type WebviewPanel,
} from "vscode";

import { buildWebviewHtml } from "./build-webview-html";

export class AudioEditorProvider implements CustomReadonlyEditorProvider {
  public static readonly viewType = "audiopeek.preview";

  public constructor(private readonly extensionUri: Uri) {}

  public openCustomDocument(uri: Uri): CustomDocument {
    return { uri, dispose: (): void => undefined };
  }

  public resolveCustomEditor(
    document: CustomDocument,
    panel: WebviewPanel,
  ): void {
    const { webview } = panel;
    const webviewRoot = Uri.joinPath(this.extensionUri, "dist", "webview");
    const toWebviewUri = (uri: Uri): string =>
      webview.asWebviewUri(uri).toString();

    webview.options = {
      enableScripts: true,
      localResourceRoots: [webviewRoot, Uri.joinPath(document.uri, "..")],
    };
    webview.html = buildWebviewHtml({
      cspSource: webview.cspSource,
      language: env.language,
      fileName: document.uri.path.split("/").pop() ?? "",
      audioUri: toWebviewUri(document.uri),
      scriptUri: toWebviewUri(Uri.joinPath(webviewRoot, "main.js")),
      styleUri: toWebviewUri(Uri.joinPath(webviewRoot, "style.css")),
      playbackErrorMessage: l10n.t("This audio format can't be played here."),
    });
  }
}
