import { describe, expect, it } from "vitest";

import runtimeMessages from "../../l10n/bundle.l10n.json";
import runtimeMessagesPl from "../../l10n/bundle.l10n.pl.json";
import manifestMessages from "../../package.nls.json";
import manifestMessagesPl from "../../package.nls.pl.json";

describe("translation parity", () => {
  it("translates every manifest string to Polish", () => {
    const englishKeys = Object.keys(manifestMessages).sort();

    const polishKeys = Object.keys(manifestMessagesPl).sort();

    expect(polishKeys).toEqual(englishKeys);
  });

  it("translates every runtime string to Polish", () => {
    const englishKeys = Object.keys(runtimeMessages).sort();

    const polishKeys = Object.keys(runtimeMessagesPl).sort();

    expect(polishKeys).toEqual(englishKeys);
  });
});
