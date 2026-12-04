import { REGISTRY_ORIGIN, themeFontItemUrls } from "./font-items";
import { encodeThemeCode, type ThemeSettings } from "./theme-code";

const ADD = "npx shadcn@latest add";

/**
 * The command that installs a theme and its fonts. Every code's item depends
 * on its font items, so the URL is the whole command.
 */
export function themeInstallCommand(settings: ThemeSettings): string {
  return `${ADD} ${REGISTRY_ORIGIN}/r/theme/${encodeThemeCode(settings)}.json`;
}

/** The font items alone, for a setup that pastes the theme's CSS. */
export function fontInstallCommand(settings: ThemeSettings): string {
  return [ADD, ...themeFontItemUrls(settings)].join(" ");
}
