/**
 * A soft status Badge's text has to stay readable on every table row it can
 * sit on: plain, hovered and selected, in both themes.
 *
 * Badge text is 12px at weight 400 (10px at weight 500 at `size="sm"`), not large
 * text, so WCAG 2.x SC 1.4.3 asks for 4.5:1. A selected or hovered row paints
 * a darker surface than the page, and a soft Badge's translucent fill lets
 * that surface through, so the row can pull the text under 4.5 where the page
 * background does not.
 *
 * Everything is read from the sources a consumer gets, never a copy in this
 * file: the soft classes from `packages/ui/src/badge.tsx`, the palette steps
 * from Tailwind's own `theme.css`, the surfaces from `apps/docs/app/global.css`
 * and the background utilities TableRow applies from `packages/ui/src/table.tsx`.
 * Each colour carries its own alpha and its `/NN` opacity modifier (none means
 * opaque). The row surface is painted over the page, the Badge fill over the
 * row and the text over the fill, in gamma-encoded sRGB, the way Chromium
 * paints it, with every colour clipped to the sRGB gamut first. A class the
 * test cannot model (an unknown variant, a modifier that is not a number, a
 * colour it cannot resolve) throws with the class in the message rather than
 * being skipped.
 *
 * Compared with figures measured in Chromium, this pipeline agrees to within
 * 0.08. Not covered: a row both hovered and selected, P3 displays, other
 * engines, APCA.
 */

import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { parse } from "culori";
import { describe, expect, it } from "vitest";

import { contrast, rgb } from "./color-math";
import { MODES, type Mode, tokenSource } from "./css-tokens";
import { REPO_ROOT } from "./registry-paths";

const MIN_TEXT_CONTRAST = 4.5;

const BADGE_SOURCE = readFileSync(
  join(REPO_ROOT, "packages", "ui", "src", "badge.tsx"),
  "utf-8"
);
const TABLE_SOURCE = readFileSync(
  join(REPO_ROOT, "packages", "ui", "src", "table.tsx"),
  "utf-8"
);
const TAILWIND_THEME = readFileSync(
  createRequire(import.meta.url).resolve("tailwindcss/theme.css"),
  "utf-8"
);
const tokens = tokenSource(
  join(REPO_ROOT, "apps", "docs", "app", "global.css")
);

/** A theme's tokens per mode, by name without the leading `--`. */
type TokenSet = Record<Mode, Record<string, string>>;

const THEMES_DIR = join(REPO_ROOT, "packages", "ui", "registry", "themes");
const JSON_EXT_RE = /\.json$/;

/**
 * Every theme a consumer can install from the registry, as token sets. A
 * Badge has to hold its contrast on each, not only on the docs theme.
 */
const REGISTRY_THEMES: [string, TokenSet][] = readdirSync(THEMES_DIR)
  .filter((file) => JSON_EXT_RE.test(file))
  .sort()
  .map((file) => {
    const theme = JSON.parse(readFileSync(join(THEMES_DIR, file), "utf-8"));
    return [file.replace(JSON_EXT_RE, ""), theme.cssVars as TokenSet];
  });

const STATUS_COLORS_RE = /const STATUS_COLORS = \{([\s\S]*?)\n\} as const;/;
const TONE_RE =
  /(\w+):\s*\{\s*\[SOLID\]:\s*"[^"]*",\s*\[SOFT\]:\s*"([^"]*)",?\s*\}/g;
const TABLE_ROW_RE = /const TableRow = [\s\S]*?className=\{cn\(\s*"([^"]*)"/;
const WHITESPACE_RE = /\s+/;
const ARBITRARY_RE = /^\[(.+)\]$/;
const UNDERSCORE_RE = /_/g;
const MODIFIER_RE = /^\d+(\.\d+)?$/;

const DARK = "dark";
const HOVER = "hover";
/** Both ways TableRow marks a selected row: shadcn's and Base UI's. */
const SELECTED = new Set(["data-[state=selected]", "data-selected"]);

/** Every soft tone's class string, keyed by tone, as `badge.tsx` ships it. */
function softClasses(): Record<string, string> {
  const block = BADGE_SOURCE.match(STATUS_COLORS_RE)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(block.matchAll(TONE_RE), ([, tone, soft]) => [tone, soft])
  );
}

/** TableRow's own class string, the first argument of its `cn()`. */
function tableRowClasses(): string {
  const classes = TABLE_SOURCE.match(TABLE_ROW_RE)?.[1];
  if (!classes) {
    throw new Error("No TableRow cn() class string in table.tsx");
  }
  return classes;
}

/**
 * Split at each `separator` that sits outside `[…]`, the way
 * Tailwind reads `variant:variant:utility` and `utility/modifier`.
 */
function splitOutsideBrackets(value: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    if (char === "[") {
      depth += 1;
    } else if (char === "]") {
      depth -= 1;
    } else if (char === separator && depth === 0) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(value.slice(start));
  return parts;
}

/** A class as its variants and its utility. */
function readClass(token: string): { utility: string; variants: string[] } {
  const parts = splitOutsideBrackets(token, ":");
  return { utility: parts.at(-1) ?? "", variants: parts.slice(0, -1) };
}

interface Paint {
  /** Overall alpha: the colour's own alpha times the `/NN` modifier. */
  alpha: number;
  color: string;
}

/**
 * The colour a `<prefix>-<value>[/<modifier>]` utility paints, or undefined
 * when the utility has another prefix. `resolve` turns a named value into a
 * CSS colour; an arbitrary `[…]` value is used as written.
 */
function readPaint(
  token: string,
  utility: string,
  prefix: string,
  resolve: (name: string) => string | undefined
): Paint | undefined {
  if (!utility.startsWith(`${prefix}-`)) {
    return;
  }
  const [value, modifier, ...rest] = splitOutsideBrackets(
    utility.slice(prefix.length + 1),
    "/"
  );
  if (
    rest.length > 0 ||
    (modifier !== undefined && !MODIFIER_RE.test(modifier))
  ) {
    throw new Error(`Unmodelled opacity modifier in "${token}"`);
  }
  const arbitrary = value.match(ARBITRARY_RE)?.[1];
  const color = arbitrary
    ? arbitrary.replace(UNDERSCORE_RE, " ")
    : resolve(value);
  const parsed = color === undefined ? undefined : parse(color);
  if (color === undefined || parsed === undefined) {
    throw new Error(`Cannot resolve the colour of "${token}"`);
  }
  const ownAlpha = parsed.alpha ?? 1;
  const modifierAlpha = modifier === undefined ? 1 : Number(modifier) / 100;
  return { alpha: ownAlpha * modifierAlpha, color };
}

/** A palette step from Tailwind's theme. */
function paletteStep(name: string): string | undefined {
  return TAILWIND_THEME.match(
    new RegExp(`--color-${name}:\\s*([^;]+);`)
  )?.[1]?.trim();
}

/** The text and fill paint a soft tone has in a mode. */
function softPaint(classes: string, mode: Mode) {
  let text: Paint | undefined;
  let fill: Paint | undefined;
  for (const token of classes.split(WHITESPACE_RE)) {
    const { utility, variants } = readClass(token);
    const isDark = variants.length === 1 && variants[0] === DARK;
    if (variants.length > 0 && !isDark) {
      throw new Error(`Unmodelled variant on a soft Badge class "${token}"`);
    }
    if (isDark && mode === "light") {
      continue;
    }
    // A dark: class wins over the base one, as it does in the cascade.
    const textPaint = readPaint(token, utility, "text", paletteStep);
    if (textPaint && (isDark || text === undefined)) {
      text = textPaint;
    }
    const fillPaint = readPaint(token, utility, "bg", paletteStep);
    if (fillPaint && (isDark || fill === undefined)) {
      fill = fillPaint;
    }
  }
  if (!(text && fill)) {
    throw new Error(`No soft text or fill in "${classes}" for ${mode}`);
  }
  return { fill, text };
}

type RowState = "plain" | "hovered" | "selected";

/**
 * The background each row state gets from TableRow's classes in a mode.
 *
 * A `group-…` or arbitrary `[…]` variant only narrows where a background
 * applies (a hoverable table, a body row), so it is passed over; `hover` and
 * `data-[state=selected]` pick the state and `dark` the mode. Any other
 * variant on a background utility is one this test does not model, and
 * throws.
 */
function rowBackgrounds(
  mode: Mode,
  set: TokenSet = tokens
): Partial<Record<RowState, Paint>> {
  const found: Partial<Record<RowState, Paint>> = {};
  for (const token of tableRowClasses().split(WHITESPACE_RE)) {
    const { utility, variants } = readClass(token);
    const paint = readPaint(token, utility, "bg", (name) => set[mode][name]);
    if (!paint) {
      continue;
    }
    let state: RowState = "plain";
    let darkOnly = false;
    for (const variant of variants) {
      if (variant === HOVER || SELECTED.has(variant)) {
        if (state !== "plain") {
          throw new Error(`Unmodelled row state in "${token}"`);
        }
        state = variant === HOVER ? "hovered" : "selected";
      } else if (variant === DARK) {
        darkOnly = true;
      } else if (!(variant.startsWith("group-") || variant.startsWith("["))) {
        throw new Error(`Unmodelled variant on a row background "${token}"`);
      }
    }
    if (darkOnly && mode === "light") {
      continue;
    }
    // Two selectors for one state are fine when they paint the same; two
    // different paints would leave the measured surface ambiguous.
    if (
      found[state] &&
      !darkOnly &&
      JSON.stringify(found[state]) !== JSON.stringify(paint)
    ) {
      throw new Error(`Two backgrounds for a ${state} row, at "${token}"`);
    }
    found[state] = paint;
  }
  return found;
}

const clip = (value: number) => Math.min(1, Math.max(0, value));

/** A colour clipped to sRGB, as `[r, g, b]` in 0–1, its alpha ignored. */
function srgb(color: string): [number, number, number] {
  const { b, g, r } = rgb(color);
  return [clip(r), clip(g), clip(b)];
}

/** `top` painted over the opaque `bottom`, in gamma-encoded sRGB. */
function over(top: Paint, bottom: string): string {
  const a = srgb(top.color);
  const b = srgb(bottom);
  const mixed = a.map(
    (channel, i) => top.alpha * channel + (1 - top.alpha) * b[i]
  );
  return `color(srgb ${mixed.join(" ")})`;
}

/** The opaque surface of each row state, painted over the page. */
function rowSurfaces(
  mode: Mode,
  set: TokenSet = tokens
): Record<RowState, string> {
  const page = over({ alpha: 1, color: set[mode].background }, "white");
  const backgrounds = rowBackgrounds(mode, set);
  const surface = (state: RowState) => {
    const paint = backgrounds[state] ?? backgrounds.plain;
    const plain = backgrounds.plain ? over(backgrounds.plain, page) : page;
    return paint && state !== "plain" ? over(paint, plain) : plain;
  };
  return {
    plain: surface("plain"),
    hovered: surface("hovered"),
    selected: surface("selected"),
  };
}

const TONES = ["success", "warning", "info", "red"];

/** The neutral variants whose text is a translucent theme colour. */
const NEUTRALS = ["secondary", "outline", "ghost"] as const;

const NEUTRAL_TINT_RE = /const NEUTRAL_TINT =\s*"([^"]*)";/;
const TINT_VAR_RE = /^(dark:)?\[--badge-tint:(\d+(?:\.\d+)?)%\]$/;
const TINT_MODIFIER = "/(--badge-tint)";

/**
 * The neutral tint each mode resolves, read from the `NEUTRAL_TINT` classes
 * Badge's base sets (`[--badge-tint:6%] dark:[--badge-tint:10%]`).
 */
function neutralTint(mode: Mode): number {
  const classes = BADGE_SOURCE.match(NEUTRAL_TINT_RE)?.[1];
  if (!classes) {
    throw new Error("No NEUTRAL_TINT in badge.tsx");
  }
  let tint: number | undefined;
  for (const token of classes.split(WHITESPACE_RE)) {
    const match = token.match(TINT_VAR_RE);
    if (!match) {
      continue;
    }
    const isDark = match[1] !== undefined;
    if (isDark ? mode === "dark" : tint === undefined || mode === "light") {
      tint = Number(match[2]);
    }
  }
  if (tint === undefined) {
    throw new Error(`No --badge-tint for ${mode} in "${classes}"`);
  }
  return tint;
}

/** A neutral variant's class string, as the cva `variant` map ships it. */
function neutralClasses(variant: (typeof NEUTRALS)[number]): string {
  const classes = BADGE_SOURCE.match(
    new RegExp(`\\n\\s+${variant}:\\s*"([^"]*)"`)
  )?.[1];
  if (!classes) {
    throw new Error(`No ${variant} variant in badge.tsx`);
  }
  return classes;
}

/**
 * The text and fill a neutral variant paints in a mode, resolved from the
 * theme tokens. A class with a state variant (`[a]:hover:`) is passed over:
 * it is not what the Badge paints at rest. No fill means the row shows
 * through.
 */
function neutralPaint(classes: string, mode: Mode, set: TokenSet = tokens) {
  let text: Paint | undefined;
  let fill: Paint | undefined;
  for (const raw of classes.split(WHITESPACE_RE)) {
    // The tint is a variable modifier; resolve it to this mode's percentage.
    const token = raw.replace(TINT_MODIFIER, `/${neutralTint(mode)}`);
    const { utility, variants } = readClass(token);
    if (variants.length > 0) {
      continue;
    }
    const resolve = (name: string) => set[mode][name];
    text = readPaint(token, utility, "text", resolve) ?? text;
    fill = readPaint(token, utility, "bg", resolve) ?? fill;
  }
  if (!text) {
    throw new Error(`No text colour in "${classes}" for ${mode}`);
  }
  return { fill, text };
}

describe("soft status Badge text on table rows", () => {
  it("reads every soft tone and every row surface from the sources", () => {
    // Guards the test: a parse that found nothing would pass every check below.
    expect(Object.keys(softClasses()).sort()).toEqual([...TONES].sort());
    // The two row states this test models are both painted by TableRow.
    for (const mode of MODES) {
      const states = Object.keys(rowBackgrounds(mode));
      expect(states).toContain("hovered");
      expect(states).toContain("selected");
    }
  });

  it.each(MODES)(
    "keeps every soft tone at 4.5:1 on every row in %s",
    (mode) => {
      const classes = softClasses();
      const failures: string[] = [];
      for (const tone of TONES) {
        const { fill, text } = softPaint(classes[tone], mode);
        for (const [row, surface] of Object.entries(rowSurfaces(mode))) {
          const badge = over(fill, surface);
          const ratio = contrast(over(text, badge), badge);
          if (ratio < MIN_TEXT_CONTRAST) {
            failures.push(
              `${mode} ${tone} on a ${row} row: ${ratio.toFixed(2)}`
            );
          }
        }
      }
      expect(failures).toEqual([]);
    }
  );
});

describe("neutral Badge text on table rows", () => {
  it("resolves the neutral tint for both modes from the sources", () => {
    // Guards the parser: secondary must paint a real fill in each mode.
    expect(neutralTint("light")).toBe(6);
    expect(neutralTint("dark")).toBe(10);
    for (const mode of MODES) {
      expect(neutralPaint(neutralClasses("secondary"), mode).fill?.alpha).toBe(
        neutralTint(mode) / 100
      );
    }
  });

  it.each(MODES)(
    "keeps secondary, outline and ghost text at 4.5:1 on every row in %s",
    (mode) => {
      const failures: string[] = [];
      for (const variant of NEUTRALS) {
        const { fill, text } = neutralPaint(neutralClasses(variant), mode);
        for (const [row, surface] of Object.entries(rowSurfaces(mode))) {
          const badge = fill ? over(fill, surface) : surface;
          const ratio = contrast(over(text, badge), badge);
          if (ratio < MIN_TEXT_CONTRAST) {
            failures.push(
              `${mode} ${variant} on a ${row} row: ${ratio.toFixed(2)}`
            );
          }
        }
      }
      expect(failures).toEqual([]);
    }
  );

  /**
   * The quiet text is the point of these variants: a neutral label beside
   * body text should not read at foreground strength. Above 12:1 it does.
   */
  it.each(MODES)(
    "keeps secondary, outline and ghost text quieter than body text in %s",
    (mode) => {
      const loud: string[] = [];
      for (const variant of NEUTRALS) {
        const { fill, text } = neutralPaint(neutralClasses(variant), mode);
        const page = over(
          { alpha: 1, color: tokens[mode].background },
          "white"
        );
        const badge = fill ? over(fill, page) : page;
        const ratio = contrast(over(text, badge), badge);
        if (ratio > 12) {
          loud.push(`${mode} ${variant}: ${ratio.toFixed(2)}`);
        }
      }
      expect(loud).toEqual([]);
    }
  );
});

const SOLID_RE = /(\w+):\s*\{\s*\[SOLID\]:\s*"([^"]*)",/g;

/** Every solid tone's class string, keyed by tone, as `badge.tsx` ships it. */
function solidClasses(): Record<string, string> {
  const block = BADGE_SOURCE.match(STATUS_COLORS_RE)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(block.matchAll(SOLID_RE), ([, tone, solid]) => [tone, solid])
  );
}

/** The page, a card and a popover: the opaque surfaces a Badge sits on. */
function surfaces(mode: Mode, set: TokenSet = tokens): Record<string, string> {
  return Object.fromEntries(
    (["background", "card", "popover"] as const).map((name) => [
      name,
      over({ alpha: 1, color: set[mode][name] }, "white"),
    ])
  );
}

describe("solid status Badge text", () => {
  it("reads every solid tone from the sources", () => {
    expect(Object.keys(solidClasses()).sort()).toEqual([...TONES].sort());
  });

  it.each(MODES)("keeps every solid tone at 4.5:1 in %s", (mode) => {
    // A solid fill is opaque, so the surface under it does not matter.
    const classes = solidClasses();
    const failures: string[] = [];
    for (const tone of TONES) {
      const { fill, text } = softPaint(classes[tone], mode);
      const badge = over(fill, "white");
      const ratio = contrast(over(text, badge), badge);
      if (ratio < MIN_TEXT_CONTRAST) {
        failures.push(`${mode} solid ${tone}: ${ratio.toFixed(2)}`);
      }
    }
    expect(failures).toEqual([]);
  });
});

describe("Badge text on cards and popovers", () => {
  it.each(MODES)(
    "keeps soft and neutral text at 4.5:1 on the page, a card and a popover in %s",
    (mode) => {
      const soft = softClasses();
      const failures: string[] = [];
      for (const [name, surface] of Object.entries(surfaces(mode))) {
        for (const tone of TONES) {
          const { fill, text } = softPaint(soft[tone], mode);
          const badge = over(fill, surface);
          const ratio = contrast(over(text, badge), badge);
          if (ratio < MIN_TEXT_CONTRAST) {
            failures.push(`${mode} ${tone} on ${name}: ${ratio.toFixed(2)}`);
          }
        }
        for (const variant of NEUTRALS) {
          const { fill, text } = neutralPaint(neutralClasses(variant), mode);
          const badge = fill ? over(fill, surface) : surface;
          const ratio = contrast(over(text, badge), badge);
          if (ratio < MIN_TEXT_CONTRAST) {
            failures.push(`${mode} ${variant} on ${name}: ${ratio.toFixed(2)}`);
          }
        }
      }
      expect(failures).toEqual([]);
    }
  );
});

describe("Badge text on every registry theme", () => {
  it("reads the registry themes", () => {
    // Guards the loop: an empty directory would pass every check below.
    expect(REGISTRY_THEMES.map(([name]) => name)).toEqual(
      expect.arrayContaining([
        "gray",
        "mauve",
        "mist",
        "neutral",
        "olive",
        "slate",
        "stone",
        "taupe",
        "zinc",
      ])
    );
  });

  it.each(REGISTRY_THEMES)(
    "keeps soft and neutral text at 4.5:1 on every row and surface in %s",
    (_name, set) => {
      const soft = softClasses();
      const failures: string[] = [];
      for (const mode of MODES) {
        const places = { ...rowSurfaces(mode, set), ...surfaces(mode, set) };
        for (const [place, surface] of Object.entries(places)) {
          for (const tone of TONES) {
            const { fill, text } = softPaint(soft[tone], mode);
            const badge = over(fill, surface);
            const ratio = contrast(over(text, badge), badge);
            if (ratio < MIN_TEXT_CONTRAST) {
              failures.push(`${mode} ${tone} on ${place}: ${ratio.toFixed(3)}`);
            }
          }
          for (const variant of NEUTRALS) {
            const { fill, text } = neutralPaint(
              neutralClasses(variant),
              mode,
              set
            );
            const badge = fill ? over(fill, surface) : surface;
            const ratio = contrast(over(text, badge), badge);
            if (ratio < MIN_TEXT_CONTRAST) {
              failures.push(
                `${mode} ${variant} on ${place}: ${ratio.toFixed(3)}`
              );
            }
          }
        }
      }
      expect(failures).toEqual([]);
    }
  );
});
