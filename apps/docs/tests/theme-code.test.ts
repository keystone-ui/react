/**
 * Theme-builder codes and the `/r/theme/<code>.json` route that serves them
 * as shadcn `registry:theme` items. A code is the whole theme, so the route
 * computes the item rather than reading it — nothing here touches the
 * filesystem, which is what lets it run on the Worker.
 */

import { registryItemSchema } from "shadcn/schema";
import { describe, expect, it } from "vitest";
import {
  compactDensityVars,
  densityIds,
  fontIds,
  fontMap,
  radiusIds,
} from "@/app/(home)/theme-builder/constants";
import {
  type BaseColorTokens,
  baseColorIds,
  baseColors,
} from "@/app/(home)/theme-builder/theme-data";
import { fontsourceFamily } from "@/app/(home)/theme-builder/utils/font-items";
import {
  decodeThemeCode,
  encodeThemeCode,
  type ThemeSettings,
} from "@/app/(home)/theme-builder/utils/theme-code";
import { GET } from "@/app/r/theme/[code]/route";
import { parseThemeCode } from "../../../packages/keystoneui-mcp/src/theme";
import { readRegistry } from "./registry-paths";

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

function call(path: string): Promise<Response> {
  const url = new URL(`http://localhost/r/theme/${path}`);
  const code = url.pathname.split("/").pop() ?? "";
  return GET(new Request(url), { params: Promise.resolve({ code }) });
}

describe("theme codes", () => {
  it("encodes to a readable, versioned code", () => {
    expect(encodeThemeCode(DEFAULT)).toBe(
      "k1_zinc_0.21_0.006_285.885_default_geist"
    );
  });

  it("round-trips", () => {
    const custom: ThemeSettings = {
      ...DEFAULT,
      base: "slate",
      font: "dm-sans",
      primaryC: 0.2,
      primaryH: 262.5,
      primaryL: 0.55,
      radius: "large",
    };
    expect(decodeThemeCode(encodeThemeCode(custom))).toEqual(custom);
  });

  it.each(baseColorIds)("round-trips the %s base", (base) => {
    const settings: ThemeSettings = { ...DEFAULT, base };
    const code = encodeThemeCode(settings);
    expect(code).toContain(`_${base}_`);
    expect(decodeThemeCode(code)).toEqual(settings);
  });

  it("trims colour-picker float noise", () => {
    expect(
      encodeThemeCode({ ...DEFAULT, primaryL: 0.210_000_000_1 })
    ).toContain("_0.21_");
  });

  it.each(fontIds)(
    "emits k1 while headings use the body font (%s) and density is default",
    (font) => {
      const code = encodeThemeCode({ ...DEFAULT, font, heading: font });
      expect(code).toBe(`k1_zinc_0.21_0.006_285.885_default_${font}`);
    }
  );

  it.each([
    [{ heading: "source-serif" }, "geist_source-serif_default"],
  ] as const)("emits and round-trips k2 for %o", (change, tail) => {
    const settings: ThemeSettings = { ...DEFAULT, ...change };
    const code = encodeThemeCode(settings);
    expect(code).toBe(`k2_zinc_0.21_0.006_285.885_default_${tail}`);
    expect(decodeThemeCode(code)).toEqual(settings);
  });

  it("decodes a k1 code to the body font for headings and default density", () => {
    expect(
      decodeThemeCode("k1_slate_0.55_0.2_262.5_large_inter")
    ).toMatchObject({
      density: "default",
      style: "default",
      chart: "default",
      font: "inter",
      heading: "inter",
    });
  });

  // Well-formed, just longer than it needs to be: it describes the same
  // theme as the k1 code, which is what the builder writes back.
  it("accepts a k2 code that sets neither new field, and re-encodes it as k1", () => {
    const settings = decodeThemeCode(
      "k2_zinc_0.21_0.006_285.885_default_geist_geist_default"
    );
    expect(settings).toEqual(DEFAULT);
    expect(settings && encodeThemeCode(settings)).toBe(
      "k1_zinc_0.21_0.006_285.885_default_geist"
    );
  });

  it.each([
    [
      "k2 prefix with k1's field count",
      "k2_zinc_0.21_0.006_285.885_default_geist",
    ],
    [
      "k1 prefix with k2's field count",
      "k1_zinc_0.21_0.006_285.885_default_geist_inter_compact",
    ],
    ["k2 without a density", "k2_zinc_0.21_0.006_285.885_default_geist_inter"],
    [
      "k2 with an extra field",
      "k2_zinc_0.21_0.006_285.885_default_geist_inter_compact_x",
    ],
    [
      "unknown heading font",
      "k2_zinc_0.21_0.006_285.885_default_geist_comic_compact",
    ],
    ["empty heading font", "k2_zinc_0.21_0.006_285.885_default_geist__compact"],
    ["unknown density", "k2_zinc_0.21_0.006_285.885_default_geist_inter_cozy"],
    ["empty density", "k2_zinc_0.21_0.006_285.885_default_geist_inter_"],
    [
      "unknown body font in a k2",
      "k2_zinc_0.21_0.006_285.885_default_comic_inter_compact",
    ],
    [
      "unknown version",
      "k3_zinc_0.21_0.006_285.885_default_geist_inter_compact",
    ],
    ["unknown base", "k1_purple_0.21_0.006_285.885_default_geist"],
    ["unknown font", "k1_zinc_0.21_0.006_285.885_default_comic"],
    ["unknown radius", "k1_zinc_0.21_0.006_285.885_huge_geist"],
    ["lightness out of range", "k1_zinc_1.5_0.006_285.885_default_geist"],
    ["not a number", "k1_zinc_abc_0.006_285.885_default_geist"],
    ["exponent notation", "k1_zinc_1e-1_0.006_285.885_default_geist"],
    ["too few fields", "k1_zinc_0.21"],
  ])("rejects %s", (_, code) => {
    expect(decodeThemeCode(code)).toBeNull();
  });
});

describe("the keystoneui CLI", () => {
  // `keystoneui theme <code>` checks a code's shape on its own, so it never
  // has to ship the site's theme data. Every code the builder can produce
  // must pass that check.
  it("accepts every code the builder can produce", () => {
    const rejected: string[] = [];
    for (const base of baseColorIds) {
      for (const radius of radiusIds) {
        for (const font of fontIds) {
          for (const heading of fontIds) {
            for (const density of densityIds) {
              const code = encodeThemeCode({
                ...DEFAULT,
                base,
                density,
                font,
                heading,
                radius,
              });
              const parsed = parseThemeCode(code);
              if (parsed?.heading !== heading || parsed.density !== density) {
                rejected.push(code);
              }
            }
          }
        }
      }
    }
    expect(rejected).toEqual([]);
  });
});

describe("GET /r/theme/[code]", () => {
  it("serves a schema-valid registry:theme item", async () => {
    const res = await call("k1_slate_0.55_0.2_262.5_large_inter.json");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("immutable");
    const item = await res.json();
    expect(registryItemSchema.safeParse(item).success).toBe(true);
    expect(item.type).toBe("registry:theme");
    expect(item.cssVars.light.primary).toBe("oklch(0.55 0.2 262.5)");
    expect(item.cssVars.light.radius).toBe("0.875rem");
    expect(item.registryDependencies).toEqual([
      "https://keystoneui.io/r/font-inter.json",
    ]);
    expect(item.cssVars.light["font-sans"]).toBeUndefined();
    // Registry items name variables without the leading dashes.
    expect(Object.keys(item.cssVars.light).some((k) => k.startsWith("-"))).toBe(
      false
    );
    expect(item.cssVars.dark.primary).toBeDefined();
  });

  it("applies only the theme or only the font", async () => {
    const theme = await (
      await call("k1_zinc_0.21_0.006_285.885_default_geist.json?only=theme")
    ).json();
    expect(theme.cssVars.light["font-sans"]).toBeUndefined();
    expect(theme.cssVars.light.primary).toBeDefined();
    expect(theme.registryDependencies).toBeUndefined();

    const font = await (
      await call("k1_zinc_0.21_0.006_285.885_default_geist.json?only=font")
    ).json();
    expect(font.registryDependencies).toEqual([
      "https://keystoneui.io/r/font-geist.json",
    ]);
    expect(font.cssVars).toEqual({ light: {}, dark: {} });
  });

  // The route knows a base only through baseColorIds, so a base added there
  // is served without a change to the route.
  it.each(["mauve", "olive", "mist", "taupe"] as const)(
    "serves a k1_%s code with that base's surfaces",
    async (base) => {
      // Built with the encoder, so the test follows the code format.
      const code = encodeThemeCode({
        ...DEFAULT,
        base,
        primaryC: 0.2,
        primaryH: 262.5,
        primaryL: 0.55,
      });
      expect(code).toContain(`_${base}_`);
      const res = await call(`${code}.json?only=theme`);
      expect(res.status).toBe(200);
      const item = await res.json();
      expect(registryItemSchema.safeParse(item).success).toBe(true);
      expect(item.title).toContain(base);
      for (const mode of ["light", "dark"] as const) {
        for (const token of ["foreground", "muted-foreground", "border"]) {
          expect(item.cssVars[mode][token], `${mode}.${token}`).toBe(
            baseColors[base][mode][`--${token}` as keyof BaseColorTokens]
          );
        }
      }
      // Not zinc's surfaces under another name.
      expect(item.cssVars.light.foreground).not.toBe(
        baseColors.zinc.light["--foreground"]
      );
      expect(item.cssVars.light.primary).toBe("oklch(0.55 0.2 262.5)");
    }
  );

  it("answers 404 for a malformed code", async () => {
    const res = await call("k1_purple_0.21_0.006_285.885_default_geist.json");
    expect(res.status).toBe(404);
  });

  it("answers 404 for a malformed k2 code", async () => {
    for (const code of [
      "k2_zinc_0.21_0.006_285.885_default_geist",
      "k2_zinc_0.21_0.006_285.885_default_geist_comic_compact",
      "k2_zinc_0.21_0.006_285.885_default_geist_inter_cozy",
    ]) {
      // biome-ignore lint/performance/noAwaitInLoops: a handful of calls, read in order
      expect((await call(`${code}.json`)).status, code).toBe(404);
    }
  });
});

describe("k2 codes on /r/theme", () => {
  const HEADING =
    "k2_zinc_0.21_0.006_285.885_default_geist_source-serif_default";
  const COMPACT = "k2_zinc_0.21_0.006_285.885_default_geist_geist_compact";
  const BOTH = "k2_slate_0.55_0.2_262.5_large_inter_source-serif_compact";
  const RUNGS = Object.keys(compactDensityVars).map((v) => v.slice(2));

  const item = async (path: string) => {
    const res = await call(path);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(registryItemSchema.safeParse(json).success).toBe(true);
    return json;
  };
  const isDensity = (name: string) => name.startsWith("ks-control-");
  const isFont = (name: string) => name.startsWith("font-");

  it("installs the heading font item only for a heading font", async () => {
    const heading = await item(`${HEADING}.json`);
    expect(heading.registryDependencies).toEqual([
      "https://keystoneui.io/r/font-geist.json",
      "https://keystoneui.io/r/font-heading-source-serif.json",
    ]);
    expect(Object.keys(heading.cssVars.light).some(isDensity)).toBe(false);
    expect(heading.title).toBe(
      "Keystone theme (zinc, Geist, Source Serif 4 headings)"
    );

    const compact = await item(`${COMPACT}.json`);
    expect(compact.registryDependencies).toEqual([
      "https://keystoneui.io/r/font-geist.json",
    ]);
  });

  // A theme item's `:root` value would override the `@theme inline`
  // variable the font item sets: outside Next.js, `"Source Serif 4"` beat
  // the item's `'Source Serif 4 Variable'` and titles rendered in Times.
  it("leaves the font variables to the font items", async () => {
    for (const code of [HEADING, COMPACT, BOTH]) {
      // biome-ignore lint/performance/noAwaitInLoops: a handful of calls, read in order
      const all = await item(`${code}.json`);
      for (const mode of ["light", "dark"] as const) {
        expect(Object.keys(all.cssVars[mode]).some(isFont), code).toBe(false);
      }
    }
  });

  it("points every font dependency at a font item the registry ships", async () => {
    const shipped = new Set(
      readRegistry()
        .items.filter((i) => i.type === "registry:font")
        .map((i) => `https://keystoneui.io/r/${i.name}.json`)
    );
    for (const font of fontIds) {
      for (const heading of fontIds) {
        const code = encodeThemeCode({
          ...DEFAULT,
          density: "compact",
          font,
          heading,
        });
        // biome-ignore lint/performance/noAwaitInLoops: 49 in-process calls, read in order
        const deps: string[] = (await item(`${code}.json`))
          .registryDependencies;
        expect(deps.length, code).toBe(font === heading ? 1 : 2);
        for (const dep of deps) {
          expect(shipped.has(dep), `${code} -> ${dep}`).toBe(true);
        }
      }
    }
  });

  it("preserves the original Compact ladder for k2 links", async () => {
    const compact = await item(`${COMPACT}.json`);
    const light = Object.keys(compact.cssVars.light).filter(isDensity);
    expect(light).toEqual(RUNGS);
    expect(compact.cssVars.light).toMatchObject({
      "ks-control-xs": "calc(var(--spacing) * 6)",
      "ks-control-sm": "calc(var(--spacing) * 7)",
      "ks-control-md": "calc(var(--spacing) * 8)",
      "ks-control-lg": "calc(var(--spacing) * 10)",
    });
    expect(Object.keys(compact.cssVars.dark).some(isDensity)).toBe(false);
    expect(compact.title).toBe("Keystone theme (zinc, Geist, compact density)");

    const heading = await item(`${HEADING}.json`);
    expect(Object.keys(heading.cssVars.light).some(isDensity)).toBe(false);
  });

  it("splits a k2 code into theme, font and density parts", async () => {
    const all = await item(`${BOTH}.json`);
    const font = await item(`${BOTH}.json?only=font`);
    const density = await item(`${BOTH}.json?only=density`);
    const theme = await item(`${BOTH}.json?only=theme`);

    // The font part is the two font items and no variables.
    const fontItems = [
      "https://keystoneui.io/r/font-inter.json",
      "https://keystoneui.io/r/font-heading-source-serif.json",
    ];
    expect(font.registryDependencies).toEqual(fontItems);
    expect(font.cssVars).toEqual({ light: {}, dark: {} });
    expect(all.registryDependencies).toEqual(fontItems);

    expect(Object.keys(density.cssVars.light)).toEqual(RUNGS);
    expect(density.cssVars.dark).toEqual({});
    expect(density.registryDependencies).toBeUndefined();

    const themeKeys = Object.keys(theme.cssVars.light);
    expect(themeKeys.some((k) => isFont(k) || isDensity(k))).toBe(false);
    expect(theme.cssVars.light.primary).toBe("oklch(0.55 0.2 262.5)");
    expect(theme.cssVars.dark).toEqual(all.cssVars.dark);
    expect(theme.registryDependencies).toBeUndefined();

    // The theme and density parts make up the whole item's variables, and
    // nothing is in both.
    expect({
      ...theme.cssVars.light,
      ...density.cssVars.light,
    }).toEqual(all.cssVars.light);
    expect(themeKeys.length + Object.keys(density.cssVars.light).length).toBe(
      Object.keys(all.cssVars.light).length
    );

    const fontAndDensity = await item(`${BOTH}.json?only=density,font`);
    expect(Object.keys(fontAndDensity.cssVars.light)).toEqual(RUNGS);
    expect(fontAndDensity.registryDependencies).toEqual(fontItems);
  });

  // theme-route-k1.test.ts pins six k1 bodies byte for byte; this states the
  // rule for every font: a k1 code depends on its body font's item and sets
  // no font variable, like a k2 code.
  it.each(fontIds)(
    "installs a k1 %s code's font as its font item",
    async (font) => {
      const code = encodeThemeCode({ ...DEFAULT, font, heading: font });
      const k1 = await item(`${code}.json`);
      expect(k1.registryDependencies).toEqual([
        `https://keystoneui.io/r/font-${font}.json`,
      ]);
      for (const mode of ["light", "dark"] as const) {
        expect(Object.keys(k1.cssVars[mode]).filter(isFont)).toEqual([]);
      }
    }
  );

  // Before k2, `density` was an unknown part and fell back to the whole
  // theme. A k1 code has no density to give.
  it("serves a k1 code's density part as empty", async () => {
    const k1 = await item(
      "k1_zinc_0.21_0.006_285.885_default_geist.json?only=density"
    );
    expect(k1.cssVars).toEqual({ light: {}, dark: {} });
  });
});

describe("compact density", () => {
  // The builder and /r/theme import the built item (no filesystem on the
  // Worker); this reads registry.json to prove the import is the shipped one.
  it("uses the values the density/compact registry item ships", () => {
    const shipped = readRegistry().items.find(
      (i) => i.name === "density/compact"
    );
    expect(shipped?.cssVars?.light).toBeDefined();
    expect(compactDensityVars).toEqual(
      Object.fromEntries(
        Object.entries(shipped?.cssVars?.light ?? {}).map(([k, v]) => [
          `--${k}`,
          v,
        ])
      )
    );
  });
});

describe("fonts", () => {
  // A theme item names no family; the font item does, and falls back to the
  // font's own generic family.
  it("falls back to the font's own generic family", () => {
    expect(fontsourceFamily(fontMap["source-serif"])).toBe(
      "'Source Serif 4 Variable', serif"
    );
    expect(fontsourceFamily(fontMap["jetbrains-mono"])).toBe(
      "'JetBrains Mono Variable', monospace"
    );
  });
});
