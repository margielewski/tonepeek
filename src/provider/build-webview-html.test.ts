import { describe, expect, it } from "vitest";

import { buildWebviewHtml } from "./build-webview-html";
import { buildWebviewHtmlInput } from "./webview-html-input.fixture";

describe("buildWebviewHtml", () => {
  it("leaves loading the audio to the script so that no media event is missed", () => {
    const input = buildWebviewHtmlInput({
      audioUri: "https://webview.test/samples/snare.wav",
    });

    const html = buildWebviewHtml(input);

    expect(html).toContain(
      '<audio preload="metadata" data-src="https://webview.test/samples/snare.wav">',
    );
  });

  it("allows only webview resources through the content security policy", () => {
    const input = buildWebviewHtmlInput({ cspSource: "https://csp.test" });

    const html = buildWebviewHtml(input);

    expect(html).toContain(
      `content="default-src 'none'; media-src https://csp.test blob:; connect-src https://csp.test; style-src https://csp.test; script-src https://csp.test;"`,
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

    expect(html).toContain('data-src="https://webview.test/a&quot;.wav"');
  });

  it("labels the controls in the display language", () => {
    const { labels } = buildWebviewHtmlInput();
    const input = buildWebviewHtmlInput({
      labels: { ...labels, play: "Abspielen", converting: "Wird konvertiert…" },
    });

    const html = buildWebviewHtml(input);

    expect(html).toContain('aria-label="Abspielen"');
    expect(html).toContain(
      '<p class="playback-status" role="status" hidden>Wird konvertiert…</p>',
    );
  });

  it("renders an empty hidden slot for the playback error", () => {
    const input = buildWebviewHtmlInput();

    const html = buildWebviewHtml(input);

    expect(html).toContain(
      '<p class="playback-error" role="alert" hidden></p>',
    );
  });

  it("explains how to install ffmpeg in a hidden hint", () => {
    const input = buildWebviewHtmlInput({
      ffmpegInstallCommand: "brew install ffmpeg",
    });

    const html = buildWebviewHtml(input);

    expect(html).toContain('<div class="ffmpeg-hint" hidden>');
    expect(html).toContain("<code>brew install ffmpeg</code>");
    expect(html).toContain('href="https://ffmpeg.org/download.html"');
  });

  it("leaves out the install command when the platform has none", () => {
    const input = buildWebviewHtmlInput({ ffmpegInstallCommand: "" });

    const html = buildWebviewHtml(input);

    expect(html).not.toContain("<code>");
  });

  it("declares the display language", () => {
    const input = buildWebviewHtmlInput({ language: "de" });

    const html = buildWebviewHtml(input);

    expect(html).toContain('<html lang="de">');
  });
});
