import { type WebviewHtmlInput } from "./webview-html-input.types";

export const buildWebviewHtmlInput = (
  overrides: Partial<WebviewHtmlInput> = {},
): WebviewHtmlInput => ({
  cspSource: "https://webview.test",
  language: "en",
  fileName: "kick.wav",
  audioUri: "https://webview.test/samples/kick.wav",
  scriptUri: "https://webview.test/dist/webview/main.js",
  styleUri: "https://webview.test/dist/webview/style.css",
  playbackErrorMessage: "This audio format can't be played here.",
  ...overrides,
});
