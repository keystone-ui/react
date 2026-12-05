"use client";

import { useEffect } from "react";

import { type FontId, THEME_STYLE_ID } from "../constants";
import { previewThemeCss, previewThemeVars } from "../utils/preview-theme";
import { type ThemeState, themeSettingsOf } from "./use-theme-state";

/**
 * Fonts the site already serves under the family name the preview asks for:
 * next/font in app/layout.tsx registers Geist as `Geist`. Google's stylesheet
 * would add a second `Geist` face over it, and when that file arrived, a
 * second or more after load, every Geist glyph on the page switched to it:
 * the builder's own controls grew 2px wider under the reader's pointer. The
 * preview reads the site's face instead, which is the same font.
 */
const SERVED_BY_SITE: ReadonlySet<FontId> = new Set(["geist"]);

/**
 * Inject a <link> for a Google Font if not already present.
 */
function injectFontLink(variable: string, url: string) {
  const id = `font-link-${variable}`;
  if (document.getElementById(id)) {
    return;
  }
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = url;
  document.head.appendChild(link);
}

/**
 * Syncs the current theme‑builder state to a scoped <style> element
 * so the preview container picks up the overridden CSS custom properties.
 * The tokens are the exported CSS's own (see `previewThemeVars`); a font the
 * site doesn't already serve loads from Google Fonts, which registers each
 * family under the name `--font-sans` and `--font-heading` give.
 */
export function useCssSync(state: ThemeState) {
  const { base, primaryL, primaryC, primaryH, radius, font, heading, density } =
    state;

  useEffect(() => {
    const settings = themeSettingsOf({
      base,
      density,
      font,
      heading,
      primaryC,
      primaryH,
      primaryL,
      radius,
    });

    for (const config of previewThemeVars(settings).fonts) {
      if (!SERVED_BY_SITE.has(config.id)) {
        injectFontLink(config.variable, config.cdnUrl);
      }
    }

    let styleEl = document.getElementById(
      THEME_STYLE_ID
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = THEME_STYLE_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = previewThemeCss(settings);

    return () => {
      document.getElementById(THEME_STYLE_ID)?.remove();
    };
  }, [base, primaryL, primaryC, primaryH, radius, font, heading, density]);
}
