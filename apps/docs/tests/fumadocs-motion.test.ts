/**
 * The docs chrome is Fumadocs, and Fumadocs times its overlays, drawer,
 * popover, collapsible and navigation menu with its own `--animate-fd-*`
 * theme tokens: built-in `ease`, 100 to 300ms, the same both ways.
 * app/global.css points every token a docs surface reaches at Keystone's
 * motion tokens, so the site moves like the library it documents, and
 * keeps the search dialog (a Cmd+K surface) still.
 *
 * An override only works while Fumadocs still declares the token and the
 * keyframes it names. An upgrade that renames either would silently bring
 * the old timing back, so this reads the installed stylesheet.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const FUMADOCS_BASE = join(
  dirname(require.resolve("fumadocs-ui/package.json")),
  "css",
  "lib",
  "base.css"
);
const GLOBAL_CSS = join(import.meta.dirname, "..", "app", "global.css");

const TOKEN = /--animate-fd-([\w-]+):\s*([^;]+);/g;
const KEYFRAMES = /@keyframes\s+(fd-[\w-]+)/g;
const DURATION =
  /^(?:var\(--duration-(?:fast|base|slow|drawer)\)|calc\(var\(--duration-(?:fast|base|slow|drawer)\) \* [\d./ ]+\))$/;
const EASING = /^var\(--ease-(?:ks-out|ks-in-out|drawer)\)$/;
// `fd-fade-in calc(var(--duration-fast) * 0.8) var(--ease-ks-out)`
const SHORTHAND = /^(fd-[\w-]+)\s+(.+)\s+(var\([^)]+\))$/;
const WHITESPACE = /\s+/g;
// `sidebar-in` → `sidebar`
const PHASE = /-(?:in|out)$/;

/** Every Fumadocs token behind a surface the docs site renders. */
const REACHED = [
  // Search overlay, phone drawer backdrop, sidebar scroll thumb.
  "fade-in",
  "fade-out",
  // Search dialog panel.
  "dialog-in",
  "dialog-out",
  // Phone sidebar drawer.
  "sidebar-in",
  "sidebar-out",
  // Phone drawer tab switcher.
  "popover-in",
  "popover-out",
  // Table of contents below `xl`.
  "collapsible-down",
  "collapsible-up",
  // Home header menu on a phone.
  "nav-menu-in",
  "nav-menu-out",
];

/**
 * Under reduced motion the surfaces the library fades (overlays, drawers,
 * popups) fade in place; the search panel stays still and the table of
 * contents stays instant, like the library's Collapsible.
 */
const REDUCED = [
  "fade-in",
  "fade-out",
  "sidebar-in",
  "sidebar-out",
  "popover-in",
  "popover-out",
  "nav-menu-in",
  "nav-menu-out",
];
const FADE_IN = "fd-fade-in var(--duration-fade) var(--ease-ks-out)";
const FADE_OUT =
  "fd-fade-out calc(var(--duration-fade) * 0.8) var(--ease-ks-out)";

/** The `{ … }` body after the first `header` in `css`. */
function block(css: string, header: string): string {
  const start = css.indexOf(header);
  if (start === -1) {
    return "";
  }
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") {
      depth++;
    } else if (css[i] === "}") {
      depth--;
      if (depth === 0) {
        return css.slice(open + 1, i);
      }
    }
  }
  return "";
}

const tokens = (css: string) =>
  new Map(
    [...css.matchAll(TOKEN)].map((m) => [
      m[1],
      m[2].replace(WHITESPACE, " ").trim(),
    ])
  );

const fumadocs = readFileSync(FUMADOCS_BASE, "utf-8");
const declared = new Set([...fumadocs.matchAll(TOKEN)].map((m) => m[1]));
const keyframes = new Set([...fumadocs.matchAll(KEYFRAMES)].map((m) => m[1]));
const globalCss = readFileSync(GLOBAL_CSS, "utf-8");
const reducedBlock = block(
  globalCss,
  "@media (prefers-reduced-motion: reduce)"
);
const overrides = tokens(globalCss.replace(reducedBlock, ""));
const reduced = tokens(reducedBlock);

describe("Fumadocs motion tokens", () => {
  it("reads Fumadocs' tokens and keyframes", () => {
    expect(declared.size).toBeGreaterThan(10);
    expect(keyframes.has("fd-sidebar-in")).toBe(true);
  });

  it("overrides every token a docs surface reaches", () => {
    expect([...overrides.keys()].sort()).toEqual([...REACHED].sort());
  });

  it("overrides only tokens Fumadocs still declares", () => {
    const stale = [...overrides.keys()].filter((name) => !declared.has(name));
    expect(stale).toEqual([]);
  });

  it("keeps the search dialog panel still", () => {
    expect(overrides.get("dialog-in")).toBe("none");
    expect(overrides.get("dialog-out")).toBe("none");
  });

  it("times every other token with Keystone's duration and easing tokens", () => {
    const offenders: string[] = [];
    for (const [name, value] of overrides) {
      if (value === "none") {
        continue;
      }
      const match = value.match(SHORTHAND);
      const ok =
        match !== null &&
        match[1] === `fd-${name}` &&
        keyframes.has(match[1]) &&
        DURATION.test(match[2]) &&
        EASING.test(match[3]);
      if (!ok) {
        offenders.push(`--animate-fd-${name}: ${value}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("fades the overlays, drawer and popups in place under reduced motion", () => {
    expect([...reduced.keys()].sort()).toEqual([...REDUCED].sort());
    for (const [name, value] of reduced) {
      expect(value, name).toBe(name.endsWith("-out") ? FADE_OUT : FADE_IN);
    }
  });

  // base.css plays every animation at 0.01ms, from an unlayered rule;
  // `revert-layer` hands each faded surface its utility's duration back.
  it("lets the faded surfaces keep their duration under reduced motion", () => {
    const families = new Set(REDUCED.map((name) => name.replace(PHASE, "")));
    for (const family of families) {
      expect(reducedBlock).toContain(`[class*="animate-fd-${family}-"]`);
    }
    expect(reducedBlock).toContain("animation-duration: revert-layer;");
  });
});
