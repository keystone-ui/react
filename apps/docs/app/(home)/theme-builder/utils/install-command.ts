import {
  codeInstallsFonts,
  REGISTRY_ORIGIN,
  themeFontItemUrls,
} from "./font-items";
import { encodeThemeCode, type ThemeSettings } from "./theme-code";

const ADD = "npx shadcn@latest add";

/**
 * The command that installs a theme and its fonts.
 *
 * A k2 code's item depends on its font items, so its URL is the whole
 * command. A k1 code's item is frozen with the family stack in `:root`, which
 * would override the variable a font item sets, so the command takes only
 * the k1 item's colours and radius (`?only=theme`) and adds the font items
 * beside it. The URL is quoted for the shell's sake.
 */
export function themeInstallCommand(settings: ThemeSettings): string {
  const code = encodeThemeCode(settings);
  const url = `${REGISTRY_ORIGIN}/r/theme/${code}.json`;
  if (codeInstallsFonts(code)) {
    return `${ADD} ${url}`;
  }
  return [ADD, `"${url}?only=theme"`, ...themeFontItemUrls(settings)].join(" ");
}

/** The font items alone, for a setup that pastes the theme's CSS. */
export function fontInstallCommand(settings: ThemeSettings): string {
  return [ADD, ...themeFontItemUrls(settings)].join(" ");
}
