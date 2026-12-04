import { type FontConfig, THEME_PREVIEW_ID } from "../constants";
import { resolveThemeVars } from "./generate-css-output";
import type { ThemeSettings } from "./theme-code";

/**
 * The preview's tokens, from the same `resolveThemeVars` the exported CSS and
 * /r/theme use, so the preview shows exactly the theme a user installs.
 *
 * The export declares every variable in `:root` and overrides the colours in
 * `.dark`, so a dark page still reads the `:root` radius, fonts and density.
 * The preview scopes each mode to its own selector on one element, and only
 * one of them matches, so the dark block carries the light block's variables
 * beneath its own.
 */
export function previewThemeVars(settings: ThemeSettings) {
  const { darkVars, fontConfig, headingConfig, lightVars } =
    resolveThemeVars(settings);
  const fonts: FontConfig[] = headingConfig
    ? [fontConfig, headingConfig]
    : [fontConfig];
  return { dark: { ...lightVars, ...darkVars }, fonts, light: lightVars };
}

function block(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n");
}

/** The scoped CSS the preview container reads, one block per mode. */
export function previewThemeCss(settings: ThemeSettings): string {
  const { dark, light } = previewThemeVars(settings);
  return `
#${THEME_PREVIEW_ID}[data-mode="light"] {
${block(light)}
}
#${THEME_PREVIEW_ID}[data-mode="dark"] {
${block(dark)}
}`;
}
