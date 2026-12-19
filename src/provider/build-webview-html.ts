import { escapeHtml } from "./escape-html";
import { type WebviewHtmlInput } from "./webview-html-input.types";

export const buildWebviewHtml = (input: WebviewHtmlInput): string => {
  const cspSource = escapeHtml(input.cspSource);
  const fileName = escapeHtml(input.fileName);

  return `<!doctype html>
<html lang="${escapeHtml(input.language)}">
  <head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src ${cspSource}; style-src ${cspSource}; script-src ${cspSource};">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="${escapeHtml(input.styleUri)}">
    <title>${fileName}</title>
  </head>
  <body>
    <main class="player">
      <h1 class="file-name">${fileName}</h1>
      <audio class="audio" controls preload="metadata" src="${escapeHtml(input.audioUri)}"></audio>
      <p class="playback-error" role="alert" hidden>${escapeHtml(input.playbackErrorMessage)}</p>
    </main>
    <script src="${escapeHtml(input.scriptUri)}"></script>
  </body>
</html>
`;
};
