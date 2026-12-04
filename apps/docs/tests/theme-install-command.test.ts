/**
 * The builder's install command brings a theme's fonts for every code. A k2
 * code's item depends on its font items; a k1 item is frozen with the family
 * stack in `:root` (theme-route-k1.test.ts), which would override the
 * variable a font item sets, so a k1 command takes the item's `?only=theme`
 * part and adds the font items beside it.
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
  density: "default",
  font: "geist",
  heading: "geist",
  primaryC: 0.006,
  primaryH: 285.885,
  primaryL: 0.21,
  radius: "default",
};

const R = "https://keystoneui.io/r";

describe("theme install command", () => {
  it("is the bare theme URL for a k2 code", () => {
    expect(themeInstallCommand({ ...DEFAULT, heading: "source-serif" })).toBe(
      `npx shadcn@latest add ${R}/theme/k2_zinc_0.21_0.006_285.885_default_geist_source-serif_default.json`
    );
    expect(themeInstallCommand({ ...DEFAULT, density: "compact" })).toBe(
      `npx shadcn@latest add ${R}/theme/k2_zinc_0.21_0.006_285.885_default_geist_geist_compact.json`
    );
  });

  it("adds the font item beside a k1 code's theme part", async () => {
    expect(themeInstallCommand(DEFAULT)).toBe(
      `npx shadcn@latest add "${R}/theme/k1_zinc_0.21_0.006_285.885_default_geist.json?only=theme" ${R}/font-geist.json`
    );
    // The part it takes sets no font variable to fight the item's.
    const url = new URL(
      "http://localhost/r/theme/k1_zinc_0.21_0.006_285.885_default_geist.json?only=theme"
    );
    const res = await GET(new Request(url), {
      params: Promise.resolve({
        code: "k1_zinc_0.21_0.006_285.885_default_geist.json",
      }),
    });
    const item = await res.json();
    expect(
      Object.keys(item.cssVars.light).some((k) => k.startsWith("font-"))
    ).toBe(false);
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
