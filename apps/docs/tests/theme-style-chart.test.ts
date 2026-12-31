/**
 * k3: the Style and Chart colours settings, on top of k2's density.
 *
 * Existing k1 and k2 install URLs keep their /r/theme bodies (the route
 * tests pin those byte for byte). New Compact themes use k4. What k3
 * adds: a style's shape tokens in `:root`, chart ramps in both modes, and a
 * radius Sharp forces to 0. Density and style are independent settings, so
 * every pair of them must combine.
 */

import { describe, expect, it } from "vitest";
import {
  chartIds,
  chartPalettes,
  compactDensityVars,
  densityIds,
  densityVars,
  styleIds,
  styleVars,
} from "@/app/(home)/theme-builder/constants";
import { generateCssOutput } from "@/app/(home)/theme-builder/utils/generate-css-output";
import {
  decodeThemeCode,
  encodeThemeCode,
  type ThemeSettings,
} from "@/app/(home)/theme-builder/utils/theme-code";
import { GET } from "@/app/r/theme/[code]/route";
import { parseThemeCode } from "../../../packages/keystoneui-mcp/src/theme";

const DEFAULT: ThemeSettings = {
  base: "zinc",
  chart: "default",
  font: "geist",
  heading: "geist",
  primaryC: 0.006,
  primaryH: 285.885,
  primaryL: 0.21,
  radius: "default",
  density: "default",
  style: "default",
};

const K1 = "k1_zinc_0.21_0.006_285.885_default_geist";
/** The N of `calc(var(--spacing) * N)`: one unit is 4px. */
const SPACING_UNITS = /\* (\d+)/;

async function item(code: string) {
  const url = new URL(`http://localhost/r/theme/${code}.json`);
  const res = await GET(new Request(url), {
    params: Promise.resolve({ code: `${code}.json` }),
  });
  return res.json();
}

describe("k3 codes", () => {
  it("uses k1 for defaults and k4 for new Compact themes", () => {
    expect(encodeThemeCode(DEFAULT)).toBe(K1);
    expect(encodeThemeCode({ ...DEFAULT, density: "compact" })).toBe(
      "k4_zinc_0.21_0.006_285.885_default_geist_geist_compact_default_default"
    );
  });

  it.each([
    [{ style: "soft" }, "geist_default_soft_default"],
    [{ style: "sharp" }, "geist_default_sharp_default"],
    [{ chart: "teal" }, "geist_default_default_teal"],
    [{ chart: "green", density: "cozy" }, "geist_cozy_default_green"],
    [{ density: "cozy", style: "soft" }, "geist_cozy_soft_default"],
    [{ density: "cozy" }, "geist_cozy_default_default"],
  ] as const)("spells %o as k3", (change, tail) => {
    expect(encodeThemeCode({ ...DEFAULT, ...change })).toBe(
      `k3_zinc_0.21_0.006_285.885_default_geist_${tail}`
    );
  });

  it("round-trips every density, style and chart colour", () => {
    for (const density of densityIds) {
      for (const style of styleIds) {
        for (const chart of chartIds) {
          const settings = {
            ...DEFAULT,
            chart,
            density,
            heading: "inter",
            style,
          } as const;
          expect(decodeThemeCode(encodeThemeCode(settings))).toEqual(settings);
        }
      }
    }
  });

  it("rejects a style spelled as a k2 density, so a theme has one code", () => {
    expect(
      decodeThemeCode("k2_zinc_0.21_0.006_285.885_default_geist_geist_soft")
    ).toBeNull();
  });

  it("rejects cozy spelled as k2: it came with k3", () => {
    expect(
      decodeThemeCode("k2_zinc_0.21_0.006_285.885_default_geist_geist_cozy")
    ).toBeNull();
  });

  it.each([
    [
      "unknown density",
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_airy_soft_default",
    ],
    [
      "unknown style",
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_default_round_default",
    ],
    [
      "unknown chart",
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_default_soft_neon",
    ],
    [
      "missing density (the 9-field draft)",
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_soft_teal",
    ],
  ])("rejects a k3 code with an %s", (_, code) => {
    expect(decodeThemeCode(code)).toBeNull();
  });

  it("is accepted by the keystoneui CLI for every density, style and chart colour", () => {
    for (const density of densityIds) {
      for (const style of styleIds) {
        for (const chart of chartIds) {
          const code = encodeThemeCode({ ...DEFAULT, chart, density, style });
          const parsed = parseThemeCode(code);
          expect(parsed?.density, code).toBe(density);
          expect(parsed?.style, code).toBe(style);
          expect(parsed?.chart, code).toBe(chart);
        }
      }
    }
  });
});

describe("style tokens", () => {
  it("serves a style's tokens in :root only", async () => {
    const body = await item(encodeThemeCode({ ...DEFAULT, style: "soft" }));
    expect(body.cssVars.light["ks-control-radius"]).toBe("9999px");
    expect(body.cssVars.light["ks-card-shadow"]).toBeDefined();
    expect(body.cssVars.dark["ks-control-radius"]).toBeUndefined();
  });

  it("has Sharp square every corner, whatever radius was picked", async () => {
    const body = await item(
      encodeThemeCode({ ...DEFAULT, radius: "large", style: "sharp" })
    );
    expect(body.cssVars.light.radius).toBe("0");
    expect(body.cssVars.light["ks-pill-radius"]).toBe("0px");
  });

  // Density sets sizes and a style sets shape: no style may touch a
  // variable a density sets, or one of them would silently win.
  it("never lets a style set a density variable", () => {
    for (const style of styleIds) {
      for (const name of Object.keys(styleVars[style])) {
        expect(name in compactDensityVars, `${style} ${name}`).toBe(false);
      }
    }
  });

  // shadcn's default button is h-9: Cozy matches it, on the 4px grid.
  it("serves cozy density as a 36px default control", async () => {
    const body = await item(encodeThemeCode({ ...DEFAULT, density: "cozy" }));
    expect(body.cssVars.light["ks-control-md"]).toBe(
      "calc(var(--spacing) * 9)"
    );
    expect(body.cssVars.light["ks-control-lg"]).toBe(
      "calc(var(--spacing) * 11)"
    );
    expect(body.cssVars.dark["ks-control-md"]).toBeUndefined();
    expect(body.title).toContain("cozy density");
  });

  it("allows only Compact small and default controls to share a height", () => {
    const px = (v: string) => Number(SPACING_UNITS.exec(v)?.[1]) * 4;
    for (const density of densityIds) {
      if (density === "default") {
        continue;
      }
      const vars = densityVars[density];
      const ladder = ["xs", "sm", "md", "lg"].map((rung) =>
        px(vars[`--ks-control-${rung}`] ?? "")
      );
      expect(ladder[0], density).toBeGreaterThanOrEqual(24);
      for (let i = 1; i < ladder.length; i++) {
        if (density === "compact" && i === 2) {
          expect(ladder.slice(1, 3)).toEqual([32, 32]);
          continue;
        }
        expect(ladder[i], `${density} ${ladder}`).toBeGreaterThan(
          ladder[i - 1]
        );
      }
    }
  });

  it("keeps shared compact links stable and aligns new ones at 32px", async () => {
    const old = await item(
      "k3_zinc_0.21_0.006_285.885_default_geist_geist_compact_soft_default"
    );
    expect(old.cssVars.light["ks-control-sm"]).toBe("calc(var(--spacing) * 7)");
    const current = await item(
      encodeThemeCode({ ...DEFAULT, density: "compact" })
    );
    expect(current.cssVars.light["ks-control-sm"]).toBe(
      "calc(var(--spacing) * 8)"
    );
    expect(current.cssVars.light["ks-control-md"]).toBe(
      "calc(var(--spacing) * 8)"
    );
  });

  it("serves compact density and a style together", async () => {
    const body = await item(
      encodeThemeCode({ ...DEFAULT, density: "compact", style: "soft" })
    );
    for (const [name, value] of Object.entries(compactDensityVars)) {
      expect(body.cssVars.light[name.slice(2)], name).toBe(value);
    }
    expect(body.cssVars.light["ks-control-radius"]).toBe("9999px");
    expect(body.title).toContain("compact density");
    expect(body.title).toContain("soft style");
  });

  it("names the density and the style in the copy-paste header", () => {
    const css = generateCssOutput({
      ...DEFAULT,
      density: "compact",
      style: "soft",
    });
    expect(css).toContain("Density: compact.");
    expect(css).toContain("Style: soft.");
  });
});

describe("chart colours", () => {
  it("leaves the default ramp to the registry style in /r/theme", async () => {
    const body = await item(K1);
    expect(body.cssVars.light["chart-1"]).toBeUndefined();
  });

  it("serves a chosen ramp for both modes", async () => {
    const body = await item(encodeThemeCode({ ...DEFAULT, chart: "teal" }));
    expect(body.cssVars.light["chart-1"]).toBe(chartPalettes.teal.light[0]);
    expect(body.cssVars.dark["chart-1"]).toBe(chartPalettes.teal.dark[0]);
  });

  // The file replaces global.css, so it must carry the ramp and its Tailwind
  // aliases even at the default colours, or `fill-chart-1` paints nothing.
  it("puts the ramp and its aliases in the copy-paste CSS at every setting", () => {
    for (const chart of chartIds) {
      const css = generateCssOutput({ ...DEFAULT, chart });
      for (const slot of [1, 2, 3, 4, 5]) {
        expect(css).toContain(`--color-chart-${slot}: var(--chart-${slot});`);
        expect(css).toContain(
          `--chart-${slot}: ${chartPalettes[chart].light[slot - 1]};`
        );
        expect(css).toContain(
          `--chart-${slot}: ${chartPalettes[chart].dark[slot - 1]};`
        );
      }
    }
  });
});
