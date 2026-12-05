/**
 * The color a browser may paint its own chrome around the page with, such
 * as Chrome's toolbar on Android. It matches the top of the page, which is
 * `--background` in both modes (the headers are translucent over it), as
 * the browser paints the token in sRGB:
 *
 * - light: `oklch(1 0 0)` is `#ffffff`
 * - dark: `oklch(0.141 0.005 285.823)` is `#09090b`
 *
 * tests/theme-color.test.ts converts the tokens in app/global.css and fails
 * when either moves without this file.
 */
export const THEME_COLOR = {
  light: "#ffffff",
  dark: "#09090b",
} as const;
