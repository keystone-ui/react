"use client";

import { useEffect } from "react";

import { THEME_COLOR } from "@/lib/theme-color";

/*
 * The root layout's `viewport.themeColor` picks the browser chrome's color by
 * `prefers-color-scheme`, but this site switches theme with a class: a reader
 * who chose dark on a phone set to light gets a dark page under a white
 * status bar. This adds one theme-color tag without a `media` query that
 * follows the class, and keeps it ahead of the others: the browser uses the
 * first tag whose media matches, so it wins. The two tags Next renders stay
 * as they are for a browser without JavaScript.
 *
 * React finds the <meta> tags it renders in the DOM by name and `content`.
 * Rewrite the content of one of Next's tags and React no longer finds it,
 * and adds a copy. Give this tag the same content as one of Next's and
 * React can take it for its own, then move or remove it. So this tag spells
 * its colors in uppercase, which React's exact comparison never matches.
 *
 * The inline script runs while the HTML parses, after next-themes' own
 * script has set the class, so the first paint is right on a phone that
 * takes seconds to hydrate. The observer then follows every switch (the
 * theme toggle, the `d` hotkey, a system change in "system" mode) and puts
 * the tag back in front whenever <head> changes.
 */

const LIGHT = THEME_COLOR.light.toUpperCase();
const DARK = THEME_COLOR.dark.toUpperCase();

function syncThemeColor(light: string, dark: string) {
  const color = document.documentElement.classList.contains("dark")
    ? dark
    : light;
  let meta = document.head.querySelector("meta[data-theme-color-sync]");
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("data-theme-color-sync", "");
  }
  if (meta.getAttribute("content") !== color) {
    meta.setAttribute("content", color);
  }
  const first = document.head.querySelector('meta[name="theme-color"]');
  if (first !== meta) {
    if (first) {
      first.before(meta);
    } else {
      document.head.append(meta);
    }
  }
}

const SCRIPT = `(${syncThemeColor.toString()})(${JSON.stringify(
  LIGHT
)},${JSON.stringify(DARK)})`;

export function ThemeColorSync() {
  useEffect(() => {
    const sync = () => syncThemeColor(LIGHT, DARK);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributeFilter: ["class"] });
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, []);

  return (
    // biome-ignore lint/security/noDangerouslySetInnerHtml: built from a local function and two hex constants, no user input
    <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
  );
}
