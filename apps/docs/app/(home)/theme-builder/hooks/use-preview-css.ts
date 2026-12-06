"use client";

import { useEffect, useState } from "react";

import { type FontConfig, type FontId, fontMap } from "../constants";
import { previewThemeCss } from "../utils/preview-theme";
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
 * How long a picked font may keep the preview on the face it has. Past it
 * the preview switches anyway and the font swaps in when it arrives.
 */
const FONT_WAIT_MS = 3000;

const fontLoads = new Map<FontId, Promise<void>>();

/**
 * Loads a font from Google Fonts, which registers the family under the name
 * `--font-sans` and `--font-heading` give: its stylesheet first, then the
 * face itself. Settles either way; a font that fails to load is shown in
 * its fallback rather than never.
 */
function loadFont(config: FontConfig): Promise<void> {
  if (SERVED_BY_SITE.has(config.id)) {
    return Promise.resolve();
  }
  let load = fontLoads.get(config.id);
  if (!load) {
    load = new Promise<void>((resolve) => {
      const link = document.createElement("link");
      link.id = `font-link-${config.variable}`;
      link.rel = "stylesheet";
      link.href = config.cdnUrl;
      link.addEventListener("load", () => resolve(), { once: true });
      link.addEventListener("error", () => resolve(), { once: true });
      document.head.appendChild(link);
    })
      .then(() => document.fonts.load(`1em "${config.label}"`))
      .then(
        () => undefined,
        () => undefined
      );
    fontLoads.set(config.id, load);
  }
  return load;
}

/**
 * The fonts the preview shows. A pick switched `--font-sans` at once, so the
 * preview reflowed into the fallback face and again when the web font
 * arrived. The preview keeps the fonts it has until the picked ones have
 * loaded (or `FONT_WAIT_MS` has passed) and switches once. A pick replaced
 * before its font arrives is dropped.
 */
function useShownFonts(font: FontId, heading: FontId | null) {
  const [shown, setShown] = useState({ font, heading });

  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const picked = heading ? [font, heading] : [font];
    Promise.race([
      Promise.all(picked.map((id) => loadFont(fontMap[id]))),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, FONT_WAIT_MS);
      }),
    ]).then(() => {
      clearTimeout(timer);
      if (current) {
        setShown((prev) =>
          prev.font === font && prev.heading === heading
            ? prev
            : { font, heading }
        );
      }
    });
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [font, heading]);

  return shown;
}

/**
 * The scoped CSS the preview container reads, for the current theme-builder
 * state. Rendered with the preview, so the server HTML carries the default
 * theme and the first paint is already the builder's. The tokens are the
 * exported CSS's own (see `previewThemeVars`). Colors, radius and density
 * apply at once; fonts follow `useShownFonts`.
 */
export function usePreviewCss(state: ThemeState): string {
  const shown = useShownFonts(state.font, state.heading);
  return previewThemeCss(
    themeSettingsOf({ ...state, font: shown.font, heading: shown.heading })
  );
}
