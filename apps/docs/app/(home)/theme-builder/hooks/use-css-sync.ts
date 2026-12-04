"use client";

import { useEffect } from "react";

import { THEME_STYLE_ID } from "../constants";
import { previewThemeCss, previewThemeVars } from "../utils/preview-theme";
import { type ThemeState, themeSettingsOf } from "./use-theme-state";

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
 * The tokens are the exported CSS's own (see `previewThemeVars`); the fonts
 * load from Google Fonts, which registers each family under the name
 * `--font-sans` and `--font-heading` give.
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
      injectFontLink(config.variable, config.cdnUrl);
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
