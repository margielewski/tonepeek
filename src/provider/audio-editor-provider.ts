import {
  type CustomReadonlyEditorProvider,
  env,
  l10n,
  Uri,
  type Webview,
  type WebviewPanel,
} from "vscode";

import { AudioDocument } from "./audio-document";
import { type AudioEditorDependencies } from "./audio-editor-dependencies.types";
import { AudioSession } from "./audio-session";
import { buildWebviewHtml } from "./build-webview-html";
import { ExclusivePlayback } from "./exclusive-playback";
import { type WebviewLabels } from "./webview-html-input.types";
import { type WebviewMessage } from "./webview-message.types";

export class AudioEditorProvider implements CustomReadonlyEditorProvider<AudioDocument> {
  public static readonly viewType = "tonepeek.preview";

  private readonly exclusivePlayback = new ExclusivePlayback();

  public constructor(private readonly dependencies: AudioEditorDependencies) {}

  public openCustomDocument(uri: Uri): AudioDocument {
    return new AudioDocument(uri, this.dependencies);
  }

  public resolveCustomEditor(
    document: AudioDocument,
    panel: WebviewPanel,
  ): void {
    const { webview } = panel;
    const { extensionUri, conversion } = this.dependencies;
    const webviewRoot = Uri.joinPath(extensionUri, "dist", "webview");
    const toWebviewUri = (uri: Uri): string =>
      webview.asWebviewUri(uri).toString();
    const session = this.createSession(document, webview);

    webview.onDidReceiveMessage((message: WebviewMessage) => {
      void session.handle(message);
    });
    panel.onDidDispose(() => session.dispose());
    webview.options = {
      enableScripts: true,
      localResourceRoots: [
        webviewRoot,
        Uri.joinPath(document.uri, ".."),
        ...(conversion ? [conversion.transcoder.outputRoot] : []),
      ],
    };
    webview.html = buildWebviewHtml({
      cspSource: webview.cspSource,
      language: l10n.bundle ? env.language : "en",
      fileName: document.uri.path.split("/").pop() ?? "",
      audioUri: toWebviewUri(document.uri),
      scriptUri: toWebviewUri(Uri.joinPath(webviewRoot, "main.js")),
      styleUri: toWebviewUri(Uri.joinPath(webviewRoot, "style.css")),
      ffmpegInstallCommand: conversion?.ffmpegInstallCommand ?? "",
      labels: this.translateLabels(),
    });
  }

  private createSession(
    document: AudioDocument,
    webview: Webview,
  ): AudioSession {
    const { conversion, reportError } = this.dependencies;
    const transcode = async (): Promise<string | undefined> => {
      const transcoded = await document.transcode();

      return transcoded && webview.asWebviewUri(transcoded).toString();
    };

    return new AudioSession({
      decoder: conversion?.createDecoder(document.uri),
      transcode: conversion && transcode,
      exclusivePlayback: this.exclusivePlayback,
      post: (message): void => void webview.postMessage(message),
      reportError,
      messages: {
        unsupported: l10n.t("This audio format can't be played here."),
        decoderMissing: l10n.t("This audio format needs ffmpeg to play."),
        conversionFailed: l10n.t(
          "This audio file couldn't be converted for playback.",
        ),
      },
    });
  }

  private translateLabels(): WebviewLabels {
    return {
      play: l10n.t("Play"),
      position: l10n.t("Position"),
      speed: l10n.t("Playback speed"),
      mute: l10n.t("Mute"),
      volume: l10n.t("Volume"),
      mono: l10n.t("Mono"),
      stereo: l10n.t("Stereo"),
      converting: l10n.t("Converting audio for playback…"),
      installFfmpeg: l10n.t(
        "Install ffmpeg and restart {0} to play this format right away.",
        env.appName,
      ),
      downloadFfmpeg: l10n.t("Get the latest version from ffmpeg.org"),
    };
  }
}
