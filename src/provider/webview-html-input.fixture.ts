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
  ffmpegInstallCommand: "",
  labels: {
    play: "Play",
    position: "Position",
    speed: "Playback speed",
    mute: "Mute",
    volume: "Volume",
    mono: "Mono",
    stereo: "Stereo",
    converting: "Converting audio for playback…",
    installFfmpeg: "Install ffmpeg",
    downloadFfmpeg: "Download ffmpeg",
  },
  ...overrides,
});
