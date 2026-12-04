import type { FontConfig, FontId } from "../constants";
import type { ThemeSettings } from "./theme-code";

/**
 * The shadcn `registry:font` items that install the builder's fonts, one per
 * font and role: `font-<id>` sets the body font (`--font-sans`) and
 * `font-heading-<id>` the heading font (`--font-heading`). The items live in
 * packages/ui/registry/fonts/ and are built to /r/<name>.json;
 * registry-fonts.test.ts pins each one to the FontConfig it installs.
 *
 * shadcn applies a font item by framework. In a Next.js app it adds the
 * next/font/google import to the root layout, puts the font's variable class
 * on <html> and points the `@theme inline` variable at it. Anywhere else it
 * installs the Fontsource package, imports it in the CSS and sets the
 * `@theme inline` variable to the family Fontsource registers.
 */

/** Keystone items reference each other by absolute URL on this origin. */
export const REGISTRY_ORIGIN = "https://keystoneui.io";

export type FontRole = "body" | "heading";

/** The CSS variable each role's item sets. */
export const FONT_ROLE_VARIABLE = {
  body: "--font-sans",
  heading: "--font-heading",
} as const satisfies Record<FontRole, string>;

export function fontItemName(id: FontId, role: FontRole): string {
  return role === "body" ? `font-${id}` : `font-heading-${id}`;
}

export function fontItemUrl(id: FontId, role: FontRole): string {
  return `${REGISTRY_ORIGIN}/r/${fontItemName(id, role)}.json`;
}

/** The family stack a font item sets outside Next.js, Fontsource's name first. */
export function fontsourceFamily(font: FontConfig): string {
  return `'${font.label} Variable', ${font.generic}`;
}

/** The font items a theme needs: its body font, and its heading font when that differs. */
export function themeFontItemUrls(
  settings: Pick<ThemeSettings, "font" | "heading">
): string[] {
  const urls = [fontItemUrl(settings.font, "body")];
  if (settings.heading !== settings.font) {
    urls.push(fontItemUrl(settings.heading, "heading"));
  }
  return urls;
}
