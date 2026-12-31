/**
 * The builder's URL state, parsed by nuqs exactly as the page parses it,
 * into the code the Code panel shows. An untouched builder must show the
 * k1 code it always has; the two k2 settings appear only once set.
 */

import { createLoader } from "nuqs";
import { describe, expect, it } from "vitest";
import {
  chartIds,
  densityIds,
  fontIds,
  styleIds,
} from "@/app/(home)/theme-builder/constants";
import {
  themeSettingsOf,
  themeStateParsers,
} from "@/app/(home)/theme-builder/hooks/use-theme-state";
import { encodeThemeCode } from "@/app/(home)/theme-builder/utils/theme-code";
import { themeBuilderUrl } from "../../../packages/keystoneui-mcp/src/theme";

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

  it("uses k2 for a heading font and k4 for Compact", () => {
    expect(codeFor("?heading=source-serif")).toBe(
      "k2_zinc_0.21_0.006_285.885_default_geist_source-serif_default"
    );
    expect(codeFor("?density=compact")).toBe(
      "k4_zinc_0.21_0.006_285.885_default_geist_geist_compact_default_default"
    );
  });

  it("encodes a heading font picked equal to the body font as k1", () => {
    expect(codeFor("?font=inter&heading=inter")).toBe(
      "k1_zinc_0.21_0.006_285.885_default_inter"
    );
  });

  it("encodes a Soft or Sharp style or chart colors as k3", () => {
    expect(codeFor("?style=soft&chart=teal")).toBe(
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_default_soft_teal"
    );
    expect(codeFor("?chart=green")).toBe(
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_default_default_green"
    );
  });

  // Density and style are separate settings: a link can carry both.
  it("keeps compact density alongside a style", () => {
    expect(codeFor("?density=compact&style=soft")).toBe(
      "k4_zinc_0.21_0.006_285.885_default_geist_geist_compact_soft_default"
    );
  });

  it("ignores an unknown heading font or density", () => {
    expect(codeFor("?heading=comic&density=airy")).toBe(
      "k1_zinc_0.21_0.006_285.885_default_geist"
    );
  });

  // `keystoneui theme <code>` prints an Edit link into the builder; opening
  // it must show the theme the code describes, from k1 through k4.
  it("reopens every code from the CLI's builder link", () => {
    const mismatched: string[] = [];
    for (const font of fontIds) {
      for (const heading of fontIds) {
        for (const density of densityIds) {
          for (const style of styleIds) {
            for (const chart of chartIds) {
              const code = encodeThemeCode({
                ...themeSettingsOf(load("")),
                chart,
                density,
                style,
                font,
                heading,
              });
              const link = themeBuilderUrl(code, "https://keystoneui.io");
              if (codeFor(new URL(link ?? "").search) !== code) {
                mismatched.push(code);
              }
            }
          }
        }
      }
    }
    expect(mismatched).toEqual([]);
  });
});
