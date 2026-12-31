/**
 * The builder's install command is the bare theme URL for every code: a k1
 * or k2 item depends on its font items itself and sets no font variable, so
 * one command installs the theme and its fonts.
 */

import { describe, expect, it } from "vitest";
import {
  fontInstallCommand,
  themeInstallCommand,
} from "@/app/(home)/theme-builder/utils/install-command";
import type { ThemeSettings } from "@/app/(home)/theme-builder/utils/theme-code";
import { GET } from "@/app/r/theme/[code]/route";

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

const R = "https://keystoneui.io/r";

describe("theme install command", () => {
  it("uses the bare theme URL for a heading font or Compact density", () => {
    expect(themeInstallCommand({ ...DEFAULT, heading: "source-serif" })).toBe(
      `npx shadcn@latest add ${R}/theme/k2_zinc_0.21_0.006_285.885_default_geist_source-serif_default.json`
    );
    expect(themeInstallCommand({ ...DEFAULT, density: "compact" })).toBe(
      `npx shadcn@latest add ${R}/theme/k4_zinc_0.21_0.006_285.885_default_geist_geist_compact_default_default.json`
    );
  });

  it("is the bare theme URL for a k1 code, whose item brings the font", async () => {
    const code = "k1_zinc_0.21_0.006_285.885_default_geist";
    expect(themeInstallCommand(DEFAULT)).toBe(
      `npx shadcn@latest add ${R}/theme/${code}.json`
    );
    const res = await GET(
      new Request(new URL(`http://localhost/r/theme/${code}.json`)),
      { params: Promise.resolve({ code: `${code}.json` }) }
    );
    const item = await res.json();
    expect(item.registryDependencies).toEqual([`${R}/font-geist.json`]);
    // No font variable to fight the one the font item sets.
    for (const mode of ["light", "dark"] as const) {
      expect(
        Object.keys(item.cssVars[mode]).some((k) => k.startsWith("font-"))
      ).toBe(false);
    }
  });
});

describe("font install command", () => {
  it("names the body item, and the heading item only for a heading font", () => {
    expect(fontInstallCommand(DEFAULT)).toBe(
      `npx shadcn@latest add ${R}/font-geist.json`
    );
    expect(fontInstallCommand({ ...DEFAULT, heading: "source-serif" })).toBe(
      `npx shadcn@latest add ${R}/font-geist.json ${R}/font-heading-source-serif.json`
    );
  });
});
