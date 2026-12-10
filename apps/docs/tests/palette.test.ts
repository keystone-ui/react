/**
 * The palette must stay legible, and stay legible under colour-vision
 * deficiency.
 *
 * Nothing here asserts a standard the palette does not meet. Every threshold
 * is a **floor pinned at what the palette actually achieves today**, with the
 * measured figure in a comment beside it, so this fails when a change makes
 * something worse and not before. The point is to stop silent regression, not
 * to claim compliance.
 *
 * It reads the real sources a consumer installs -- `apps/docs/app/global.css`
 * for the app tokens and `packages/ui/registry/themes/*.json` for the
 * themes -- never a second copy of the values in TypeScript. A test that
 * asserts against its own duplicate of the data is the drift it exists to
 * catch.
 *
 * Not covered: tokens whose value is a `color-mix()` or a `var()` reference,
 * since resolving those needs a browser. That is most of the `--sidebar-*`
 * set, by design.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { chartIds, chartPalettes } from "@/app/(home)/theme-builder/constants";
import {
  baseColorIds,
  baseColors,
} from "@/app/(home)/theme-builder/theme-data";
import { resolveThemeVars } from "@/app/(home)/theme-builder/utils/generate-css-output";

import {
  ciede2000,
  closestPair,
  contrast,
  over,
  renderedContrast,
  simulate,
} from "./color-math";
import { MODES, type Mode, tokenSource } from "./css-tokens";
import { REPO_ROOT, type RegistryItem, readJson } from "./registry-paths";

const GLOBAL_CSS = join(REPO_ROOT, "apps", "docs", "app", "global.css");
const THEME_NAMES = [
  "default",
  "gray",
  "mauve",
  "mist",
  "neutral",
  "olive",
  "slate",
  "stone",
  "taupe",
  "zinc",
];

const RESOLVABLE_RE = /^(oklch|rgb|hsl|#)/;
const JSON_EXT_RE = /\.json$/;
const THEME_INLINE_RE = /@theme inline\s*\{([\s\S]*?)\n\}/;

const css = readFileSync(GLOBAL_CSS, "utf-8");
const appTokens = tokenSource(GLOBAL_CSS);

/** WCAG AA for normal text. */
const AA = 4.5;

/**
 * Every way `--destructive` is read as text or behind text, measured as a
 * browser paints it (out-of-gamut channels clipped, alpha composited):
 *
 *   - the destructive Button label, at rest and under `hover:bg-destructive/90`
 *     on each surface it can sit on;
 *   - `text-destructive` error copy on each surface.
 *
 * Returns one line per pair under AA, so a failure names the pair and ratio.
 */
function destructiveFailures(
  tokens: Record<string, string>,
  surfaces: readonly string[] = ["background", "card", "popover"]
): string[] {
  const fg = tokens["destructive-foreground"];
  const fill = tokens.destructive;
  const ratios: [string, number][] = [
    ["foreground on fill", renderedContrast(fg, fill)],
    ["foreground on fill (specified)", contrast(fg, fill)],
  ];
  for (const surface of surfaces) {
    const backdrop = tokens[surface];
    ratios.push(
      [
        `foreground on hover fill over ${surface}`,
        renderedContrast(fg, over(fill, 0.9, backdrop)),
      ],
      [`text-destructive on ${surface}`, renderedContrast(fill, backdrop)]
    );
  }
  return ratios
    .filter(([, ratio]) => ratio < AA)
    .map(([pair, ratio]) => `${pair}: ${ratio.toFixed(2)}`);
}

/**
 * Every status tone a component paints as text or as an icon, measured as a
 * browser paints it, on each surface it can sit on.
 *
 * The colour is resolved the way `base.css` resolves the utility:
 * `text-success-text` is `var(--success-text, var(--success))`, so a token
 * set without the text token is measured on its fill colour -- which is
 * exactly what an app on an older theme paints. `--info` and `--destructive`
 * have no text token: they are dark enough to be text as they are.
 *
 *   - status text (StatDelta, the docs' inline figures) and Toast's icon
 *     on the page, a card and a popover: AA for normal text, 4.5;
 *   - Alert's icon on its own 10% tint over a card: non-text contrast
 *     (WCAG 1.4.11), 3.
 */
const STATUS_TEXT = {
  destructive: "destructive",
  info: "info",
  success: "success-text",
  warning: "warning-text",
} as const;

/** WCAG 1.4.11 non-text contrast, for an icon. */
const NON_TEXT = 3;

function statusTextFailures(
  tokens: Record<string, string>,
  surfaces: readonly string[] = ["background", "card", "popover"]
): string[] {
  const failures: string[] = [];
  for (const [tone, textToken] of Object.entries(STATUS_TEXT)) {
    const text = tokens[textToken] ?? tokens[tone];
    for (const surface of surfaces) {
      const ratio = renderedContrast(text, tokens[surface]);
      if (ratio < AA) {
        failures.push(`${tone} text on ${surface}: ${ratio.toFixed(2)}`);
      }
    }
    const tint = over(tokens[tone], 0.1, tokens.card);
    const iconRatio = renderedContrast(text, tint);
    if (iconRatio < NON_TEXT) {
      failures.push(`${tone} Alert icon on its tint: ${iconRatio.toFixed(2)}`);
    }
  }
  return failures;
}

const chartRamp = (mode: Mode) =>
  [1, 2, 3, 4, 5].map((slot) => appTokens[mode][`chart-${slot}`]);

// Floors for every chart ramp, the shipped one and the builder's palettes.
// The comments in "chart ramp" below give the measured figures behind them.
const MIN_CARD_CONTRAST: Record<Mode, number> = { dark: 5, light: 1.8 };
const MIN_NORMAL: Record<Mode, number> = { dark: 26, light: 28 };
const MIN_CVD: Record<Mode, number> = { dark: 10, light: 10 };
const CVDS = ["protanopia", "deuteranopia", "tritanopia"] as const;

/** Every floor a ramp misses on `card`, one line each. */
function rampFailures(ramp: string[], card: string, mode: Mode): string[] {
  const failures: string[] = [];
  for (const color of ramp) {
    const ratio = contrast(color, card);
    if (ratio < MIN_CARD_CONTRAST[mode]) {
      failures.push(`${color} on card ${card}: ${ratio.toFixed(2)}`);
    }
  }
  const worst = closestPair(ramp);
  if (worst.delta < MIN_NORMAL[mode]) {
    failures.push(`closest pair ${worst.a} vs ${worst.b}: ${worst.delta}`);
  }
  for (const kind of CVDS) {
    const cvd = closestPair(ramp, (color) => simulate(color, kind));
    if (cvd.delta < MIN_CVD[mode]) {
      failures.push(`${kind}: ${cvd.a} vs ${cvd.b}: ${cvd.delta}`);
    }
  }
  return failures;
}

// ---------------------------------------------------------------------------
// Chart ramp
// ---------------------------------------------------------------------------

describe("chart ramp", () => {
  it.each(MODES)("declares five slots in %s", (mode) => {
    expect(chartRamp(mode).filter(Boolean)).toHaveLength(5);
  });

  // A "colour" that barely differs from the surface it sits on is a shade of
  // the card, not a category. Measured: 1.85 (light slot 5 — yellow on white is
  // intrinsically low-contrast, and pushing it darker turns it olive) / 5.24
  // (dark slot 3).

  it.each(MODES)("keeps every slot off the card surface in %s", (mode) => {
    const card = appTokens[mode].card;
    const failures = chartRamp(mode)
      .map((color, index) => ({
        ratio: contrast(color, card),
        slot: index + 1,
      }))
      .filter(({ ratio }) => ratio < MIN_CARD_CONTRAST[mode]);
    expect(failures).toEqual([]);
  });

  // Worst pair across ALL pairs, not adjacent ones: in a stacked chart or a
  // legend any two series can end up side by side.
  // Measured: 30.3 (light) / 27.9 (dark).

  it.each(MODES)("separates every pair in normal vision in %s", (mode) => {
    const worst = closestPair(chartRamp(mode));
    expect(
      worst.delta,
      `closest pair in ${mode}: ${worst.a} vs ${worst.b}`
    ).toBeGreaterThanOrEqual(MIN_NORMAL[mode]);
  });

  // The figures that actually shaped this ramp, and the argument for five slots
  // rather than twelve. Measured worst-of-three: 11.1 in both modes.
  //
  // Getting here took work. A ramp built by pairing each hue with its natural
  // lightness measured 6-7, and a straight port of a twelve-slot palette
  // measured 0.9 under tritanopia in light mode -- below a just-noticeable
  // difference, i.e. two series a tritanope cannot tell apart at all. The fix
  // is that separation comes from *lightness*, which every form of CVD
  // preserves, so the ramp deliberately staggers lightness rather than relying
  // on hue. Pushing it further (an aggressive stagger reached 22) turns the
  // yellow slot olive, which is where the trade-off was drawn.
  //
  // 11 is comfortably distinguishable; a just-noticeable difference is 1-2.
  // Colour is still never the only encoding in a keystone chart -- legends
  // carry labels and values.

  it.each(MODES)("separates every pair under simulated CVD in %s", (mode) => {
    const ramp = chartRamp(mode);
    const results = (["protanopia", "deuteranopia", "tritanopia"] as const).map(
      (kind) => ({
        kind,
        worst: closestPair(ramp, (color) => simulate(color, kind)),
      })
    );
    const failures = results.filter(({ worst }) => worst.delta < MIN_CVD[mode]);
    expect(
      failures.map((f) => `${f.kind}: ${f.worst.a} vs ${f.worst.b}`)
    ).toEqual([]);
  });

  it.each(MODES)("re-steps the ramp for %s rather than reusing", (mode) => {
    const other: Mode = mode === "light" ? "dark" : "light";
    // Not a style preference: the light ramp's lightness is tuned against a
    // white card, so reusing it on a dark one reads muddy.
    expect(chartRamp(mode)).not.toEqual(chartRamp(other));
  });

  // A slot with no Tailwind alias is invisible to the utility layer, and the
  // failure mode is a transparent band rather than an error.
  it("aliases every slot into Tailwind", () => {
    const baseCss = readFileSync(
      join(REPO_ROOT, "packages", "ui", "src", "base.css"),
      "utf-8"
    );
    const themeBlock = css.match(THEME_INLINE_RE)?.[1] ?? "";
    const missing = [1, 2, 3, 4, 5].filter(
      (slot) =>
        !(
          themeBlock.includes(`--color-chart-${slot}:`) ||
          baseCss.includes(`--color-chart-${slot}:`)
        )
    );
    expect(missing).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Status tones
// ---------------------------------------------------------------------------

describe("status tones", () => {
  // Text on a filled chip of the same tone. AA for normal text is 4.5.
  // Measured: success 4.60/6.55, warning 6.97/8.72.
  const MIN_ON_FILL = 4.5;

  it.each(MODES)(
    "keeps success, warning and info readable on their fill in %s",
    (mode) => {
      const failures: string[] = [];
      for (const tone of ["success", "warning", "info"]) {
        const ratio = contrast(
          appTokens[mode][`${tone}-foreground`],
          appTokens[mode][tone]
        );
        if (ratio < MIN_ON_FILL) {
          failures.push(`${tone}: ${ratio.toFixed(2)}`);
        }
      }
      expect(failures).toEqual([]);
    }
  );

  // The label on every destructive Button (and, in light mode, the check mark
  // of an invalid checked Checkbox/Radio: in dark mode their fill is primary,
  // a separate bug). Measured as painted: light 4.85 (4.54 under
  // hover), dark 5.58 (4.63 under hover). Before: light 4.36 as painted (4.47
  // as specified, since the old red lies outside sRGB) and dark 2.65, both
  // under AA. See destructiveFailures for everything it checks.
  it.each(MODES)(
    "destructive-foreground clears AA on destructive in %s",
    (mode) => {
      expect(destructiveFailures(appTokens[mode])).toEqual([]);
    }
  );

  // Status colour read as text: StatDelta, Toast and Alert icons, the
  // docs' inline figures. Measured as painted on white: success 4.94,
  // warning 5.47, info 5.26, destructive 5.30; as an Alert icon on its tint,
  // 4.41 / 5.06 / 4.55 / 4.42. Dark on the page: 8.73 / 11.58 / 7.54 / 6.88.
  // Before the text tokens, light success was 3.22 and warning 2.15 (2.87
  // and 1.98 as Alert icons).
  it.each(MODES)("status text clears AA on every surface in %s", (mode) => {
    expect(statusTextFailures(appTokens[mode])).toEqual([]);
  });

  // The reason --warning-foreground is dark rather than near-white like the
  // neutral and primary foregrounds. Near-white on amber-500 is about 1.9:1. The sample is
  // light mode's destructive-foreground in both modes: dark mode's is a dark
  // red, for the same reason this one is dark.
  it.each(MODES)("would fail with a near-white warning text in %s", (mode) => {
    const nearWhite = appTokens.light["destructive-foreground"];
    expect(contrast(nearWhite, appTokens[mode].warning)).toBeLessThan(
      MIN_ON_FILL
    );
  });

  // Success and destructive are the two tones a reader has to tell apart at a
  // glance in a metric delta, and they are the classic red/green trap.
  // Measured worst-of-three: 47.2 (light) / 39.4 (dark) -- they separate by
  // lightness, not hue, which is what makes a red/green pair safe here.
  it.each(MODES)(
    "keeps success and destructive apart under CVD in %s",
    (mode) => {
      const worst = Math.min(
        ...(["protanopia", "deuteranopia", "tritanopia"] as const).map((kind) =>
          ciede2000(
            simulate(appTokens[mode].success, kind),
            simulate(appTokens[mode].destructive, kind)
          )
        )
      );
      // They stay distinct by lightness, which is what makes them safe. Colour is
      // still never the only channel -- StatDelta ships an arrow and an sr-only
      // qualifier alongside.
      expect(worst).toBeGreaterThanOrEqual(35);
    }
  );
});

// ---------------------------------------------------------------------------
// Theme items
// ---------------------------------------------------------------------------

describe("theme legibility", () => {
  const themeTokens = (name: string) => {
    const item = readJson<RegistryItem>(
      join(REPO_ROOT, "packages", "ui", "registry", "themes", `${name}.json`)
    );
    return item.cssVars as Record<Mode, Record<string, string>>;
  };

  const styleTokens = readJson<RegistryItem>(
    join(REPO_ROOT, "packages", "ui", "registry", "default.json")
  ).cssVars as Record<Mode, Record<string, string>>;

  const cases = THEME_NAMES.flatMap((name) =>
    MODES.map((mode) => [name, mode] as const)
  );

  // Guards the list: a theme file added without a name here would ship
  // without a single contrast check.
  it("measures every theme in packages/ui/registry/themes", () => {
    const files = readdirSync(
      join(REPO_ROOT, "packages", "ui", "registry", "themes")
    )
      .filter((file) => JSON_EXT_RE.test(file))
      .map((file) => file.replace(JSON_EXT_RE, ""))
      .sort();
    expect([...THEME_NAMES].sort()).toEqual(files);
  });

  // Never measured before this test existed. AA for normal text is 4.5;
  // muted-foreground is body-adjacent copy, so it has to clear it.
  it.each(cases)(
    "%s/%s: muted-foreground clears AA on both surfaces",
    (name, mode) => {
      const tokens = themeTokens(name)[mode];
      const failures: string[] = [];
      for (const surface of ["background", "card"]) {
        const ratio = contrast(tokens["muted-foreground"], tokens[surface]);
        if (ratio < 4.5) {
          failures.push(`on ${surface}: ${ratio.toFixed(2)}`);
        }
      }
      expect(failures).toEqual([]);
    }
  );

  // Primary is a button fill, so its label has to be readable on it.
  // Measured minimum: 8.98.
  it.each(cases)(
    "%s/%s: primary-foreground clears AA on primary",
    (name, mode) => {
      const tokens = themeTokens(name)[mode];
      expect(
        contrast(tokens["primary-foreground"], tokens.primary)
      ).toBeGreaterThanOrEqual(4.5);
    }
  );

  // The destructive Button label and error text, in every theme a consumer can
  // install. Measured minimum as painted: 4.54 (light, label under hover);
  // dark-mode hover differs slightly per theme surface, minimum 4.61 (slate).
  it.each(cases)(
    "%s/%s: destructive clears AA as a fill and as text",
    (name, mode) => {
      expect(destructiveFailures(themeTokens(name)[mode])).toEqual([]);
    }
  );

  // Status tones are style-only (the theme items do not carry them), so a
  // consumer's tokens are the style item's with the theme's surfaces on top.
  // Light surfaces are white in every theme, so light matches the figures
  // above. Dark minimum as painted, on olive's card: success 7.44, warning
  // 9.87, info 6.43, destructive 5.86.
  it.each(cases)("%s/%s: status text clears AA", (name, mode) => {
    const tokens = { ...styleTokens[mode], ...themeTokens(name)[mode] };
    expect(statusTextFailures(tokens)).toEqual([]);
  });

  // Body text. Measured minimum: 15.6 -- comfortably AAA, and worth pinning
  // so a future theme cannot quietly ship at 5.
  it.each(cases)(
    "%s/%s: foreground is high-contrast on background",
    (name, mode) => {
      const tokens = themeTokens(name)[mode];
      expect(
        contrast(tokens.foreground, tokens.background)
      ).toBeGreaterThanOrEqual(12);
    }
  );

  it.each(THEME_NAMES)("%s declares only resolvable colour values", (name) => {
    // Guards the test itself: a token switched to color-mix() or var() would
    // otherwise silently drop out of every assertion above.
    const tokens = themeTokens(name);
    const checked = [
      "background",
      "card",
      "foreground",
      "muted-foreground",
      "primary",
      "primary-foreground",
      "popover",
      "destructive",
      "destructive-foreground",
    ];
    const unresolvable: string[] = [];
    for (const mode of MODES) {
      for (const token of checked) {
        const value = tokens[mode][token];
        if (!RESOLVABLE_RE.test(value)) {
          unresolvable.push(`${mode}.${token}: ${value}`);
        }
      }
    }
    expect(unresolvable).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Theme builder output
// ---------------------------------------------------------------------------

describe("theme builder chart palettes", () => {
  it("starts from the shipped ramp", () => {
    for (const mode of MODES) {
      expect(chartPalettes.default[mode]).toEqual(chartRamp(mode));
    }
  });

  // Every palette the Chart colours picker offers, on every base's card: a
  // palette that clears the floors on zinc can still sink into olive's.
  it.each(chartIds)("clears every chart floor on every base: %s", (chart) => {
    const failures: string[] = [];
    for (const mode of MODES) {
      for (const base of baseColorIds) {
        const card = baseColors[base][mode]["--card"];
        for (const f of rampFailures(chartPalettes[chart][mode], card, mode)) {
          failures.push(`${mode} ${base}: ${f}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});

describe("theme builder status colour", () => {
  // The builder and the /r/theme/<code> route both serve resolveThemeVars, so
  // a theme generated per request carries the same destructive pair as the
  // registry themes. Checked against every base, since the surfaces differ.
  const cases = baseColorIds.flatMap((base) =>
    MODES.map((mode) => [base, mode] as const)
  );

  it.each(cases)(
    "%s/%s: destructive and status text clear AA",
    (base, mode) => {
      const { darkVars, lightVars } = resolveThemeVars({
        base,
        chart: "default",
        density: "default",
        style: "default",
        font: "geist",
        heading: "geist",
        primaryC: 0.006,
        primaryH: 285.885,
        primaryL: 0.21,
        radius: "default",
      });
      const vars = mode === "light" ? lightVars : { ...lightVars, ...darkVars };
      const tokens = Object.fromEntries(
        Object.entries(vars).map(([name, value]) => [name.slice(2), value])
      );
      expect(destructiveFailures(tokens)).toEqual([]);
      expect(statusTextFailures(tokens)).toEqual([]);
    }
  );
});
