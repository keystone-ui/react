/**
 * Theme codes from the keystone theme builder:
 *
 *   k1_<base>_<L>_<C>_<H>_<radius>_<font>
 *   k2_<base>_<L>_<C>_<H>_<radius>_<font>_<heading>_<density>
 *
 * k2 adds a heading font and a density; the builder emits it only when one
 * of them is not the default. The docs site owns the codec and serves each
 * code as a shadcn `registry:theme` item at /r/theme/<code>.json; this side
 * only checks the shape and builds the commands, so the CLI never drifts
 * from the site's theme data.
 */

import { shellWord } from "./render.js";

/** Two whole shapes, so a k1 never carries k2 fields and a k2 never lacks them. */
const K1_CODE_RE =
  /^k1_([a-z]+)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_([a-z]+)_([a-z-]+)$/;
const K2_CODE_RE =
  /^k2_([a-z]+)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_([a-z]+)_([a-z-]+)_([a-z-]+)_([a-z]+)$/;

export type ThemePart = "density" | "font" | "theme";
const THEME_PARTS: readonly ThemePart[] = ["theme", "font", "density"];

export interface ThemeCodeFields {
  base: string;
  /** `default` for a k1 code. */
  density: string;
  font: string;
  /** The body font for a k1 code. */
  heading: string;
  primary: string;
  radius: string;
}

interface RawFields {
  base: string;
  density: string;
  font: string;
  heading: string;
  primaryC: string;
  primaryH: string;
  primaryL: string;
  radius: string;
}

function matchThemeCode(code: string): RawFields | null {
  const k1 = K1_CODE_RE.exec(code);
  if (k1) {
    const [, base, primaryL, primaryC, primaryH, radius, font] = k1;
    return {
      base,
      density: "default",
      font,
      heading: font,
      primaryC,
      primaryH,
      primaryL,
      radius,
    };
  }
  const k2 = K2_CODE_RE.exec(code);
  if (k2) {
    const [
      ,
      base,
      primaryL,
      primaryC,
      primaryH,
      radius,
      font,
      heading,
      density,
    ] = k2;
    return {
      base,
      density,
      font,
      heading,
      primaryC,
      primaryH,
      primaryL,
      radius,
    };
  }
  return null;
}

export function parseThemeCode(code: string): ThemeCodeFields | null {
  const fields = matchThemeCode(code);
  if (!fields) {
    return null;
  }
  const { base, density, font, heading, radius } = fields;
  const { primaryL: l, primaryC: c, primaryH: h } = fields;
  return {
    base,
    density,
    font,
    heading,
    primary: `oklch(${l} ${c} ${h})`,
    radius,
  };
}

/** The theme item's URL, joined as it always was. */
export function themeInstallUrl(
  code: string,
  siteUrl: string,
  only: ThemePart[] = []
): string {
  const query = only.length > 0 ? `?only=${only.join(",")}` : "";
  return `${siteUrl}/r/theme/${code}.json${query}`;
}

/** The install command, with the complete URL as one shell word. */
export function themeInstallCommand(
  code: string,
  siteUrl: string,
  only: ThemePart[] = []
): string {
  return `npx shadcn@latest add ${shellWord(themeInstallUrl(code, siteUrl, only))}`;
}

/**
 * Re-open the theme in the builder, whose URL state uses these keys. Like
 * the builder's own URL, a k2 link adds `heading` only when it differs from
 * the body font (no key means "same as body") and `density` only when it is
 * not the default, so a k1 link carries exactly the keys it always did.
 */
export function themeBuilderUrl(code: string, siteUrl: string): string | null {
  const fields = matchThemeCode(code);
  if (!fields) {
    return null;
  }
  const { base, primaryL, primaryC, primaryH, radius, font } = fields;
  const params = new URLSearchParams({
    base,
    primaryL,
    primaryC,
    primaryH,
    radius,
    font,
  });
  if (fields.heading !== font) {
    params.set("heading", fields.heading);
  }
  if (fields.density !== "default") {
    params.set("density", fields.density);
  }
  return `${siteUrl}/theme-builder?${params}`;
}

export function parseThemeParts(value: string | undefined): ThemePart[] {
  if (!value) {
    return [];
  }
  return value
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is ThemePart =>
      (THEME_PARTS as readonly string[]).includes(part)
    );
}
