/**
 * Theme codes from the keystone theme builder:
 *
 *   k1_<base>_<L>_<C>_<H>_<radius>_<font>
 *   k2_<base>_<L>_<C>_<H>_<radius>_<font>_<heading>_<density>
 *   k3_<base>_<L>_<C>_<H>_<radius>_<font>_<heading>_<density>_<style>_<chart>
 *
 * k2 adds a heading font and density. k3 adds style and chart colours.
 * k4 uses the k3 fields for Compact themes with 32px small controls.
 * The docs site owns the codec and serves each
 * code as a shadcn `registry:theme` item at /r/theme/<code>.json; this side
 * only checks the shape and builds the commands, so the CLI never drifts
 * from the site's theme data.
 */

import { shellWord } from "./render.js";

/** Whole shapes, so a k1 never carries k2 fields and a k2 never lacks them. */
const K1_CODE_RE =
  /^k1_([a-z]+)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_([a-z]+)_([a-z-]+)$/;
// A k2 density is only ever default or compact; cozy came with k3.
const K2_CODE_RE =
  /^k2_([a-z]+)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_([a-z]+)_([a-z-]+)_([a-z-]+)_(default|compact)$/;

const STYLED_CODE_RE =
  /^k[34]_([a-z]+)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_(\d+(?:\.\d+)?)_([a-z]+)_([a-z-]+)_([a-z-]+)_([a-z]+)_([a-z]+)_([a-z]+)$/;

export type ThemePart = "density" | "font" | "theme";
const THEME_PARTS: readonly ThemePart[] = ["theme", "font", "density"];

export interface ThemeCodeFields {
  base: string;
  /** `default` for k1 and k2 codes. */
  chart: string;
  /** `default` for a k1 code: the control ladder `?only=density` installs. */
  density: string;
  font: string;
  /** The body font for a k1 code. */
  heading: string;
  primary: string;
  radius: string;
  /** `default` for k1 and k2 codes. */
  style: string;
}

interface RawFields {
  base: string;
  chart: string;
  density: string;
  font: string;
  heading: string;
  primaryC: string;
  primaryH: string;
  primaryL: string;
  radius: string;
  style: string;
}

function matchThemeCode(code: string): RawFields | null {
  const k1 = K1_CODE_RE.exec(code);
  if (k1) {
    const [, base, primaryL, primaryC, primaryH, radius, font] = k1;
    return {
      base,
      chart: "default",
      density: "default",
      font,
      heading: font,
      primaryC,
      primaryH,
      primaryL,
      radius,
      style: "default",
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
      chart: "default",
      density,
      font,
      heading,
      primaryC,
      primaryH,
      primaryL,
      radius,
      style: "default",
    };
  }
  const styled = STYLED_CODE_RE.exec(code);
  if (styled) {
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
      style,
      chart,
    ] = styled;
    if (code.startsWith("k4_") && density !== "compact") {
      return null;
    }
    return {
      base,
      chart,
      density,
      font,
      heading,
      primaryC,
      primaryH,
      primaryL,
      radius,
      style,
    };
  }
  return null;
}

export function parseThemeCode(code: string): ThemeCodeFields | null {
  const fields = matchThemeCode(code);
  if (!fields) {
    return null;
  }
  const { base, chart, density, font, heading, radius, style } = fields;
  const { primaryL: l, primaryC: c, primaryH: h } = fields;
  return {
    base,
    chart,
    density,
    font,
    heading,
    primary: `oklch(${l} ${c} ${h})`,
    radius,
    style,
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
 * Re-open the theme in the builder, whose URL state uses these keys. A k1
 * link carries the original keys, k2 adds heading and density, and k3
 * and k4 include style and chart. Editing an older Compact theme upgrades
 * the newly generated code while its original install URL stays unchanged.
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
  if (K2_CODE_RE.test(code)) {
    params.set("heading", fields.heading);
    params.set("density", fields.density);
  }
  if (STYLED_CODE_RE.test(code)) {
    params.set("heading", fields.heading);
    params.set("density", fields.density);
    params.set("style", fields.style);
    params.set("chart", fields.chart);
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
