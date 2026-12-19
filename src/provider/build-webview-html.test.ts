import { describe, expect, it } from "vitest";

import { buildWebviewHtml } from "./build-webview-html";
import { buildWebviewHtmlInput } from "./webview-html-input.fixture";

describe("buildWebviewHtml", () => {
  it("renders an audio player pointing at the audio uri", () => {
    const input = buildWebviewHtmlInput({
      audioUri: "https://webview.test/samples/snare.wav",
    });

    const html = buildWebviewHtml(input);

    expect(html).toContain(
      '<audio class="audio" controls preload="metadata" src="https://webview.test/samples/snare.wav">',
    );
  });

  it("allows only webview resources through the content security policy", () => {
    const input = buildWebviewHtmlInput({ cspSource: "https://csp.test" });

    const html = buildWebviewHtml(input);

    expect(html).toContain(
      `content="default-src 'none'; media-src https://csp.test; style-src https://csp.test; script-src https://csp.test;"`,
    );
  });

  it("loads the webview script and stylesheet", () => {
    const input = buildWebviewHtmlInput();

    const html = buildWebviewHtml(input);

    expect(html).toContain(`<script src="${input.scriptUri}"></script>`);
    expect(html).toContain(`<link rel="stylesheet" href="${input.styleUri}">`);
  });

  it("escapes the file name", () => {
    const input = buildWebviewHtmlInput({ fileName: "<img src=x>.wav" });

    const html = buildWebviewHtml(input);

    expect(html).toContain("&lt;img src=x&gt;.wav");
    expect(html).not.toContain("<img src=x>");
  });

  it("escapes attribute values", () => {
    const input = buildWebviewHtmlInput({
      audioUri: 'https://webview.test/a".wav',
    });

    const html = buildWebviewHtml(input);

    expect(html).toContain('src="https://webview.test/a&quot;.wav"');
  });

  it("keeps the localized playback error hidden until playback fails", () => {
    const input = buildWebviewHtmlInput({
      playbackErrorMessage: "Nie można odtworzyć tego formatu.",
    });

    const html = buildWebviewHtml(input);

    expect(html).toContain(
      '<p class="playback-error" role="alert" hidden>Nie można odtworzyć tego formatu.</p>',
    );
  });

  it("declares the display language", () => {
    const input = buildWebviewHtmlInput({ language: "pl" });

    const html = buildWebviewHtml(input);

    expect(html).toContain('<html lang="pl">');
  });
});
