/**
 * The builder's URL state, parsed by nuqs exactly as the page parses it,
 * into the code the Code panel shows. An untouched builder must show the
 * k1 code it always has; the two k2 settings appear only once set.
 */

import { createLoader } from "nuqs";
import { describe, expect, it } from "vitest";
import {
  themeSettingsOf,
  themeStateParsers,
} from "@/app/(home)/theme-builder/hooks/use-theme-state";
import { encodeThemeCode } from "@/app/(home)/theme-builder/utils/theme-code";

const load = createLoader(themeStateParsers);
const codeFor = (search: string) =>
  encodeThemeCode(themeSettingsOf(load(search)));

describe("theme builder state", () => {
  it("encodes an untouched builder to today's default k1 code", () => {
    expect(codeFor("")).toBe("k1_zinc_0.21_0.006_285.885_default_geist");
  });

  it("keeps headings on the body font until a heading font is picked", () => {
    expect(load("").heading).toBeNull();
    expect(codeFor("?font=inter")).toBe(
      "k1_zinc_0.21_0.006_285.885_default_inter"
    );
  });

  it("emits k2 once a heading font or compact density is set", () => {
    expect(codeFor("?heading=source-serif")).toBe(
      "k2_zinc_0.21_0.006_285.885_default_geist_source-serif_default"
    );
    expect(codeFor("?density=compact")).toBe(
      "k2_zinc_0.21_0.006_285.885_default_geist_geist_compact"
    );
  });

  it("encodes a heading font picked equal to the body font as k1", () => {
    expect(codeFor("?font=inter&heading=inter")).toBe(
      "k1_zinc_0.21_0.006_285.885_default_inter"
    );
  });

  it("ignores an unknown heading font or density", () => {
    expect(codeFor("?heading=comic&density=cozy")).toBe(
      "k1_zinc_0.21_0.006_285.885_default_geist"
    );
  });
});
