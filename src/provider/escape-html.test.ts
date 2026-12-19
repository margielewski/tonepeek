import { describe, expect, it } from "vitest";

import { escapeHtml } from "./escape-html";

describe("escapeHtml", () => {
  it("escapes characters that are significant in HTML", () => {
    const text = `<a href="x" title='y'>Tom & Jerry</a>`;

    const escaped = escapeHtml(text);

    expect(escaped).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;Tom &amp; Jerry&lt;/a&gt;",
    );
  });

  it("returns plain text unchanged", () => {
    const text = "kick-drum 01.wav";

    const escaped = escapeHtml(text);

    expect(escaped).toBe(text);
  });
});
