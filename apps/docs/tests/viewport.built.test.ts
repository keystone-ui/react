/**
 * The page-level settings a phone reads before any script runs, straight
 * off the prerendered HTML:
 *
 * - `viewport-fit=cover`, without which every `env(safe-area-inset-*)` is 0
 *   and nothing can keep clear of the notch or the home indicator.
 * - `interactive-widget=resizes-content`, so on Android the software
 *   keyboard shrinks the layout viewport and a `dvh` dialog stays above it.
 * - No `maximum-scale` or `user-scalable`: readers can always pinch-zoom.
 * - A theme-color per scheme, and the inline script that makes it follow
 *   the class the site switches theme with.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { THEME_COLOR } from "@/lib/theme-color";

const APP_DIR = join(import.meta.dirname, "../.next/server/app");

const VIEWPORT = /<meta name="viewport" content="([^"]+)"\/?>/g;
const THEME_COLOR_TAG = /<meta name="theme-color"[^>]*>/g;
const SETTING_SEPARATOR = /,\s*/;
const ZOOM_LOCK = /maximum-scale|user-scalable/;

const themeColorTag = (color: string, scheme: "light" | "dark") =>
  `<meta name="theme-color" content="${color}" media="(prefers-color-scheme: ${scheme})"/>`;

const PAGES = [
  "docs.html",
  "docs/components/button.html",
  "theme-builder.html",
];

function html(file: string): string {
  return readFileSync(join(APP_DIR, file), "utf8");
}

describe("viewport and theme-color", () => {
  for (const file of PAGES) {
    describe(file, () => {
      const page = html(file);

      it("has one viewport tag that covers the screen and resizes for the keyboard", () => {
        const tags = [...page.matchAll(VIEWPORT)].map((match) => match[1]);
        expect(tags).toHaveLength(1);
        const settings = tags[0].split(SETTING_SEPARATOR);
        expect(settings).toEqual(
          expect.arrayContaining([
            "width=device-width",
            "initial-scale=1",
            "viewport-fit=cover",
            "interactive-widget=resizes-content",
          ])
        );
        expect(tags[0]).not.toMatch(ZOOM_LOCK);
      });

      it("gives each color scheme its background as theme-color", () => {
        const tags = page.match(THEME_COLOR_TAG) ?? [];
        expect(tags.sort()).toEqual(
          [
            themeColorTag(THEME_COLOR.dark, "dark"),
            themeColorTag(THEME_COLOR.light, "light"),
          ].sort()
        );
      });

      it("ships the script that points theme-color at the class", () => {
        expect(page).toContain("data-theme-color-sync");
      });
    });
  }
});
