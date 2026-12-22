import { escapeHtml } from "./escape-html";
import { type WebviewHtmlInput } from "./webview-html-input.types";

const escapeFields = <Fields extends object>(fields: Fields): Fields =>
  Object.fromEntries(
    Object.entries(fields).map(([name, value]) => [
      name,
      escapeHtml(String(value)),
    ]),
  ) as Fields;

export const buildWebviewHtml = (input: WebviewHtmlInput): string => {
  const { labels: rawLabels, ...rawFields } = input;
  const labels = escapeFields(rawLabels);
  const fields = escapeFields(rawFields);
  const installCommand =
    fields.ffmpegInstallCommand &&
    `<code>${fields.ffmpegInstallCommand}</code>`;

  return `<!doctype html>
<html lang="${fields.language}">
  <head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src ${fields.cspSource} blob:; connect-src ${fields.cspSource}; style-src ${fields.cspSource}; script-src ${fields.cspSource};">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="${fields.styleUri}">
    <title>${fields.fileName}</title>
  </head>
  <body>
    <main class="player">
      <header class="summary">
        <h1 class="file-name">${fields.fileName}</h1>
        <p class="tags" hidden></p>
        <ul class="details" data-mono="${labels.mono}" data-stereo="${labels.stereo}"></ul>
      </header>
      <div class="waveform" role="slider" tabindex="0" aria-label="${labels.position}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">
        <canvas class="waveform-canvas"></canvas>
        <span class="hover-time" aria-hidden="true" hidden></span>
      </div>
      <div class="controls">
        <button class="play" type="button" aria-label="${labels.play}" aria-pressed="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path class="when-off" d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2Z"/><path class="when-on" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
        </button>
        <p class="clock"><span class="elapsed">0:00</span><span class="duration">0:00</span></p>
        <button class="speed" type="button" aria-label="${labels.speed}">1×</button>
        <button class="mute" type="button" aria-label="${labels.mute}" aria-pressed="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z"/><path class="when-off line" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="when-on line" d="m16 9.5 5 5m0-5-5 5"/></svg>
        </button>
        <input class="volume" type="range" min="0" max="1" step="0.01" value="1" aria-label="${labels.volume}">
      </div>
      <p class="playback-status" role="status" hidden>${labels.converting}</p>
      <p class="playback-error" role="alert" hidden></p>
      <div class="ffmpeg-hint" hidden>
        <p>${labels.installFfmpeg}</p>
        ${installCommand}
        <a href="https://ffmpeg.org/download.html">${labels.downloadFfmpeg}</a>
      </div>
      <audio preload="metadata" data-src="${fields.audioUri}"></audio>
    </main>
    <script src="${fields.scriptUri}"></script>
  </body>
</html>
`;
};
