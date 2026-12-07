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
 *
 * The site's own pages and components time their transitions from the same
 * tokens. A bare `transition-colors` ran on Tailwind's 150ms and its default
 * curve, beside Fumadocs surfaces and library parts that ease 125ms on
 * `--ease-ks-out`. That half reads the source line by line, like the blocks'
 * guard (`block-motion.test.ts`).
 */

import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";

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

const DOCS_ROOT = join(import.meta.dirname, "..");
/** The site's own source: its routes, components and helpers. */
const SITE_SOURCE = ["app", "components", "lib", "mdx-components.tsx"];
const SOURCE_FILE = /\.tsx?$/;
const TEST_FILE = /\.test\.tsx?$/;
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*|\{\/\*)/;
/** A transition utility that animates something (the blocks' pattern). */
const TRANSITION = /(?<![\w-])transition(?:-(?!none\b)[^\s"'`]+)?(?=[\s"'`])/;
const TOKEN_DURATION = /duration-\(--duration-[a-z]+[,)]/;
const TOKEN_EASE = /ease-\(--ease-[a-z-]+[,)]/;
const LITERAL_DURATION = /\bduration-(?:\d+|\[\d+(?:\.\d+)?m?s\])(?![\w-])/;

function siteFiles(): string[] {
  return SITE_SOURCE.flatMap((entry) => {
    const path = join(DOCS_ROOT, entry);
    if (SOURCE_FILE.test(entry)) {
      return [path];
    }
    return readdirSync(path, { recursive: true, withFileTypes: true })
      .filter(
        (file) =>
          file.isFile() &&
          SOURCE_FILE.test(file.name) &&
          !TEST_FILE.test(file.name)
      )
      .map((file) => join(file.parentPath, file.name));
  });
}

/** Each source line that is code, not a comment, with its place. */
function siteLines(file: string) {
  const path = relative(DOCS_ROOT, file);
  return readFileSync(file, "utf-8")
    .split("\n")
    .map((text, index) => ({ at: `${path}:${index + 1}`, text }))
    .filter(({ text }) => !COMMENT_LINE.test(text));
}

describe("docs site transitions", () => {
  const files = siteFiles();
  const lines = files.flatMap(siteLines);

  it("scans the site's pages and components", () => {
    expect(files.length).toBeGreaterThan(50);
    const scanned = new Set(files.map((file) => relative(DOCS_ROOT, file)));
    expect(scanned).toContain("app/(home)/page.tsx");
    expect(scanned).toContain("components/docs-sidebar.tsx");
  });

  it("the patterns catch what they claim to", () => {
    expect(TRANSITION.test('"transition-colors hover:bg-accent"')).toBe(true);
    expect(TRANSITION.test('"transition-[border-color,scale] x"')).toBe(true);
    expect(TRANSITION.test('"x transition-transform"')).toBe(true);
    expect(TRANSITION.test('"hover:transition-none"')).toBe(false);
    expect(TRANSITION.test('const LIST = "transition-none";')).toBe(false);
    expect(TRANSITION.test("next-themes turns transitions off")).toBe(false);
    expect(TOKEN_DURATION.test("duration-(--duration-fast)")).toBe(true);
    expect(TOKEN_DURATION.test("duration-(--duration-fast,125ms)")).toBe(true);
    expect(TOKEN_EASE.test("ease-(--ease-ks-out)")).toBe(true);
    expect(TOKEN_EASE.test("ease-out")).toBe(false);
    expect(LITERAL_DURATION.test("duration-200")).toBe(true);
    expect(LITERAL_DURATION.test("duration-[160ms]")).toBe(true);
  });

  it("times every transition from a duration and an easing token", () => {
    const offenders = lines
      .filter(
        ({ text }) =>
          TRANSITION.test(text) &&
          !(TOKEN_DURATION.test(text) && TOKEN_EASE.test(text))
      )
      .map(({ at, text }) => `${at} ${text.trim()}`);
    expect(offenders).toEqual([]);
  });

  it("never hard-codes a duration", () => {
    const offenders = lines
      .filter(({ text }) => LITERAL_DURATION.test(text))
      .map(({ at, text }) => `${at} ${text.trim()}`);
    expect(offenders).toEqual([]);
  });
});
