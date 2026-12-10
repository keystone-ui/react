/**
 * The builder's preview and the theme a user installs come from one token
 * set. The preview used to build its own, and its dark primary was a flat
 * lightness bump where the export uses each preset's own dark value, so the
 * preview showed a dark theme the CSS and /r/theme never install.
 */

import { describe, expect, it } from "vitest";
import {
  chartVars,
  THEME_PREVIEW_ID,
} from "@/app/(home)/theme-builder/constants";
import { primaryPresets } from "@/app/(home)/theme-builder/theme-data";
import { resolveThemeVars } from "@/app/(home)/theme-builder/utils/generate-css-output";
import { previewThemeCss } from "@/app/(home)/theme-builder/utils/preview-theme";
import type { ThemeSettings } from "@/app/(home)/theme-builder/utils/theme-code";

const DEFAULT: ThemeSettings = {
  base: "zinc",
  chart: "default",
  density: "default",
  style: "default",
  font: "geist",
  heading: "geist",
  primaryC: 0.006,
  primaryH: 285.885,
  primaryL: 0.21,
  radius: "default",
};

const SETTINGS: [string, ThemeSettings][] = [
  ["the builder's defaults", DEFAULT],
  [
    "a custom dark primary",
    { ...DEFAULT, primaryL: 0.3, primaryC: 0.12, primaryH: 140 },
  ],
  [
    "a heading font, compact density and a set radius",
    {
      ...DEFAULT,
      base: "slate",
      density: "compact",
      heading: "source-serif",
      primaryL: 0.55,
      primaryC: 0.2,
      primaryH: 262.5,
      radius: "large",
    },
  ],
  [
    "a soft style with teal charts",
    { ...DEFAULT, chart: "teal", style: "soft" },
  ],
  [
    "a new base colour with no radius",
    {
      ...DEFAULT,
      base: "mauve",
      font: "figtree",
      heading: "figtree",
      radius: "none",
    },
  ],
];

const DECLARATION = /^\s*(--[\w-]+):\s*(.+);$/;

/** The declarations of the preview's block for one mode. */
function previewBlock(css: string, mode: "dark" | "light") {
  const start = css.indexOf(`#${THEME_PREVIEW_ID}[data-mode="${mode}"] {`);
  expect(start, `no ${mode} block`).toBeGreaterThanOrEqual(0);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries(
    body
      .split("\n")
      .map((line) => DECLARATION.exec(line))
      .filter((match) => match !== null)
      .map((match) => [match[1], match[2]])
  );
}

describe("the theme builder's preview", () => {
  it.each(SETTINGS)("uses the exported tokens for %s", (_, settings) => {
    const css = previewThemeCss(settings);
    const { darkVars, lightVars } = resolveThemeVars(settings);
    // Plus the chart ramp for the preview's own mode, which the export leaves
    // to the registry style at the default colours.
    const light = { ...chartVars(settings.chart, "light"), ...lightVars };
    const dark = { ...darkVars, ...chartVars(settings.chart, "dark") };
    expect(previewBlock(css, "light")).toEqual(light);
    // The export's `.dark` overrides only the colours, over `:root`.
    expect(previewBlock(css, "dark")).toEqual({ ...light, ...dark });
  });

  it("uses the preset's dark primary, not a lightness bump", () => {
    const zinc = primaryPresets.zinc;
    const dark = previewBlock(previewThemeCss(DEFAULT), "dark");
    expect(dark["--primary"]).toBe(
      `oklch(${zinc.darkLightness} ${zinc.darkChroma} ${zinc.darkHue})`
    );
  });
});
