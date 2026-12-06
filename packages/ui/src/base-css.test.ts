// @vitest-environment node

/**
 * Structural assertions on `base.css`, which no component test can see:
 * this project runs jsdom with no CSS, so the cascade decisions below are
 * checked against the source text instead.
 *
 * Three things are pinned here, each the result of a bug:
 *
 *  - Motion tokens are namespaced `--ease-ks-*`. A `--ease-out` entry in
 *    `@theme` makes Tailwind emit an `ease-out` utility, which replaces the
 *    framework's own `ease-out` for *every consumer app*, not just this
 *    library. Components reach the custom curve via `ease-(--ease-ks-out)`
 *    so the bare utilities mean what Tailwind says they mean.
 *
 *  - The reduced-motion rule is unlayered and `!important`-free. Unlayered
 *    author styles beat every cascade layer, so a zero-specificity rule still
 *    overrides `duration-*` / `animate-*` utilities (in `@layer utilities`)
 *    while any consumer selector can override it back. Inside `@layer base`
 *    the rule would lose to every utility and silently do nothing. Spinners,
 *    indeterminate progress and the typing dots are exempt -- a stopped
 *    activity indicator reads as a hung UI -- and the view-transition
 *    pseudo-elements are zeroed by name, because `*` never matches a
 *    pseudo-element. Transitions get `0s`, never a tiny duration: with
 *    0.01ms every element transitioned every change (`transition-property`
 *    defaults to `all`). The enter/exit surfaces keep an opacity fade over
 *    `--duration-fade`, and their movement from-values only apply without a
 *    reduced-motion preference.
 *
 *  - The scrollbar skin is opt-in. A bare `*` selector restyled the page
 *    scrollbar of every app that imported the file.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const SRC_DIR = import.meta.dirname;
const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;
/** The stylesheet with comments blanked out -- comments quote literal times. */
const css = readFileSync(join(SRC_DIR, "base.css"), "utf-8").replace(
  CSS_COMMENT,
  (comment) => " ".repeat(comment.length)
);

const THEME_OPEN = /@theme\s*\{/g;
const REDUCED_MOTION_OPEN =
  /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{/;
const LAYER_BASE_OPEN = /@layer\s+base\s*\{/g;
const IMPORTANT = /!important/;
const LEGACY_EASE_TOKEN = /--ease-(?:in-)?out\s*:/;
const NAMESPACED_EASE_OUT = /--ease-ks-out\s*:/;
const NAMESPACED_EASE_IN_OUT = /--ease-ks-in-out\s*:/;
const LEGACY_EASE_REFERENCE = /var\(--ease-(?:in-)?out\)/;
const TIME_LITERAL = /\b\d+(?:\.\d+)?m?s\b/g;
const ZEROED_TIME = /^0\.01ms$/;
const DURATION_TOKENS = [
  "--duration-fast",
  "--duration-base",
  "--duration-slow",
  "--duration-drawer",
];
const VIEW_TRANSITION_PSEUDOS = [
  "::view-transition-group(*)",
  "::view-transition-old(*)",
  "::view-transition-new(*)",
];
const REDUCED_MOTION_EXEMPTIONS = [
  ".animate-spin",
  "[data-indeterminate]",
  '[data-slot="message-typing-dot"]',
];
const TRANSITION_DURATION_ZERO = /transition-duration:\s*0s;/;
const TRANSITION_DELAY_ZERO = /transition-delay:\s*0s;/;
const ANIMATION_DURATION_TINY = /animation-duration:\s*0\.01ms;/;
const ANIMATION_ONCE = /animation-iteration-count:\s*1;/;
const FADE_TOKEN_DECLARED = /--duration-fade:\s*\d+ms;/;
const FADE_TOKEN_SET = /--duration-fade\s*:/;
const NO_PREFERENCE = "(prefers-reduced-motion: no-preference)";
const REDUCE = "(prefers-reduced-motion: reduce)";
const FROM_VALUE_STATE = /\[data-(?:starting|ending)-style\]/;
/** A from-value that moves: anything but the identity scale, translate or transform. */
const MOVEMENT_DECLARATION =
  /(?:^|;)\s*(?:scale:(?!\s*1\s*;)[^;]+|translate:(?!\s*0(?:px)?\s+0(?:px)?\s*;)[^;]+|transform:(?!\s*none\s*;)[^;]+);/;
const FADE_TRANSITION = /transition:\s*opacity\s+var\(--duration-fade\)/;
const FADE_EXIT =
  /transition-duration:\s*calc\(var\(--duration-fade\)\s*\*\s*0\.8\)/;
/** Every surface that appears and leaves keeps a fade under reduced motion. */
const FADE_SLOTS = [
  "popover-content",
  "hover-card-content",
  "dropdown-menu-content",
  "dropdown-menu-sub-content",
  "select-content",
  "combobox-content",
  "tooltip-content",
  "modal-overlay",
  "modal-content",
  "alert-dialog-overlay",
  "alert-dialog-content",
  "drawer-overlay",
  "drawer-content",
  "toast",
  "selection-bar-toolbar",
  "message-scroller-button",
  "field-error",
];

interface CssRule {
  /** The at-rule preludes around the rule, outermost first. */
  at: string[];
  body: string;
  selectors: string[];
}

/** A selector list split on its top-level commas, whitespace collapsed. */
function selectorList(prelude: string): string[] {
  const selectors: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < prelude.length; i++) {
    const ch = prelude[i];
    if (ch === "(" || ch === "[") {
      depth++;
    } else if (ch === ")" || ch === "]") {
      depth--;
    } else if (ch === "," && depth === 0) {
      selectors.push(prelude.slice(start, i));
      start = i + 1;
    }
  }
  selectors.push(prelude.slice(start));
  return selectors.map((s) => s.replaceAll(/\s+/g, " ").trim());
}

/** Style rules with the at-rules around them. Nested `&` rules are flattened. */
function cssRules(text: string = css, at: string[] = []): CssRule[] {
  const rules: CssRule[] = [];
  let preludeStart = 0;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "{") {
      const prelude = text.slice(preludeStart, i).trim();
      let depth = 0;
      let end = i;
      for (; end < text.length; end++) {
        if (text[end] === "{") {
          depth++;
        } else if (text[end] === "}") {
          depth--;
          if (depth === 0) {
            break;
          }
        }
      }
      const body = text.slice(i + 1, end);
      if (prelude.startsWith("@")) {
        rules.push(...cssRules(body, [...at, prelude.replaceAll(/\s+/g, " ")]));
      } else {
        rules.push({ selectors: selectorList(prelude), body, at });
      }
      i = end + 1;
      preludeStart = i;
    } else {
      if (ch === ";" || ch === "}") {
        preludeStart = i + 1;
      }
      i++;
    }
  }
  return rules;
}

function inMedia(rule: CssRule, query: string): boolean {
  return rule.at.some((prelude) => prelude.includes(query));
}
const BARE_STAR_SCROLLBAR = /^\s*\*\s*\{[^}]*scrollbar-width/m;
const BARE_STAR_WEBKIT_SCROLLBAR = /^\s*\*::-webkit-scrollbar/m;
const SCROLLBAR_OPT_IN = /\.ks-scrollbar/;
const TEST_FILE = /\.test\.tsx?$/;
const COMPONENT_FILE = /\.tsx$/;
/**
 * A bare `ease-out` / `ease-in-out` utility: the token at a class-list
 * boundary (start, whitespace, quote, or a variant's `:`). Matches
 * `duration-200 ease-out` and `md:ease-in-out`; does not match
 * `ease-(--ease-ks-out)`, whose var contains neither token.
 */
const BARE_EASE_UTILITY = /(?:^|[\s"'`:])ease-(?:in-)?out(?=[\s"'`]|$)/m;

/** The text between the brace opened at `openIndex` and its match. */
function blockAfter(openIndex: number): string {
  let depth = 0;
  for (let i = openIndex; i < css.length; i++) {
    const ch = css[i];
    if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return css.slice(openIndex + 1, i);
      }
    }
  }
  throw new Error(`unbalanced braces after index ${openIndex}`);
}

/** Every top-level `@theme { ... }` body, concatenated. */
function themeBlocks(): string {
  const bodies: string[] = [];
  for (const m of css.matchAll(THEME_OPEN)) {
    bodies.push(blockAfter(m.index + m[0].length - 1));
  }
  return bodies.join("\n");
}

function reducedMotionBlock(): { start: number; body: string } {
  const m = css.match(REDUCED_MOTION_OPEN);
  if (m?.index === undefined) {
    throw new Error("base.css has no prefers-reduced-motion block");
  }
  const openIndex = m.index + m[0].length - 1;
  return { start: m.index, body: blockAfter(openIndex) };
}

/** Brace depth at `index`, counting from the top of the file. */
function depthAt(index: number): number {
  let depth = 0;
  for (let i = 0; i < index; i++) {
    if (css[i] === "{") {
      depth++;
    } else if (css[i] === "}") {
      depth--;
    }
  }
  return depth;
}

function componentSources(): Array<{ file: string; source: string }> {
  return readdirSync(SRC_DIR)
    .filter((f) => COMPONENT_FILE.test(f) && !TEST_FILE.test(f))
    .map((file) => ({
      file,
      source: readFileSync(join(SRC_DIR, file), "utf-8"),
    }));
}

/**
 * Demos and stories are published surfaces too -- demos ship through the
 * registry, so a bare `ease-out` there lands in a consumer's codebase with a
 * curve the library's own components do not use.
 */
const SURFACE_DIRS = [
  join(SRC_DIR, "../../../apps/docs/demos"),
  join(SRC_DIR, "../../../apps/storybook/stories"),
];

function surfaceSources(): Array<{ file: string; source: string }> {
  return SURFACE_DIRS.flatMap((dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && COMPONENT_FILE.test(entry.name))
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return { file, source: readFileSync(file, "utf-8") };
      })
  );
}

describe("motion tokens", () => {
  it("namespaces the easing tokens so Tailwind's ease-out and ease-in-out survive", () => {
    const theme = themeBlocks();
    expect(theme).not.toMatch(LEGACY_EASE_TOKEN);
    expect(theme).toMatch(NAMESPACED_EASE_OUT);
    expect(theme).toMatch(NAMESPACED_EASE_IN_OUT);
  });

  it("references only the namespaced tokens", () => {
    expect(css).not.toMatch(LEGACY_EASE_REFERENCE);
  });

  it("derives every transition time from a duration token", () => {
    // Strip the token definitions (where literal times belong) and the
    // reduced-motion block (which zeroes them). Nothing left may carry a
    // literal time, or zeroing the tokens would leave that transition
    // running for reduced-motion users.
    let rest = css;
    for (const m of [...css.matchAll(THEME_OPEN)].reverse()) {
      const body = blockAfter(m.index + m[0].length - 1);
      rest =
        rest.slice(0, m.index) +
        rest.slice(m.index + m[0].length + body.length + 1);
    }
    const reduced = rest.match(REDUCED_MOTION_OPEN);
    if (reduced?.index !== undefined) {
      const body = reducedMotionBlock().body;
      rest =
        rest.slice(0, reduced.index) +
        rest.slice(reduced.index + reduced[0].length + body.length + 1);
    }
    const literals = [...rest.matchAll(TIME_LITERAL)].map((m) => m[0]);
    expect(literals).toEqual([]);
  });

  it("no component uses the bare ease-out or ease-in-out utility", () => {
    const offenders = componentSources()
      .filter(({ source }) => BARE_EASE_UTILITY.test(source))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });

  it("no docs demo or story uses the bare ease-out or ease-in-out utility", () => {
    const offenders = surfaceSources()
      .filter(({ source }) => BARE_EASE_UTILITY.test(source))
      .map(({ file }) => file.split("/apps/")[1]);
    expect(offenders).toEqual([]);
  });
});

/**
 * Keyboard surfaces open and close without motion. The popup and modal rules
 * are unlayered, so a component's `transition-none` class cannot reach them;
 * the override has to live here, after the `[data-ending-style]` duration
 * rules it shares a specificity with, or source order hands those the win.
 */
const TRANSITION_NONE = /transition:\s*none/;
const OPACITY_ONE = /opacity:\s*1;/;
const SCALE_ONE = /scale:\s*1;/;
const OVERLAY_MARKED = /\[data-slot="modal-overlay"\]\[data-command\]/;
const INSTANT_SLOTS = [
  "dropdown-menu-content",
  "dropdown-menu-sub-content",
  "hover-card-content",
  "popover-content",
  "select-content",
  "combobox-content",
  "tooltip-content",
];

/** Index and body of the first rule whose selector list contains `selector`. */
function ruleWith(selector: string): { index: number; body: string } {
  const at = css.indexOf(selector);
  if (at === -1) {
    throw new Error(`base.css has no rule for ${selector}`);
  }
  const open = css.indexOf("{", at);
  return { index: at, body: blockAfter(open) };
}

describe("keyboard surfaces", () => {
  it.each(INSTANT_SLOTS)(
    "%s drops its transition while Base UI marks it data-instant",
    (slot) => {
      const rule = ruleWith(`[data-slot="${slot}"][data-instant]`);
      expect(rule.body).toMatch(TRANSITION_NONE);
      expect(depthAt(rule.index)).toBe(0);
      const endingDuration = css.lastIndexOf(
        `[data-slot="${slot}"][data-ending-style]`
      );
      expect(endingDuration).toBeGreaterThan(-1);
      expect(rule.index).toBeGreaterThan(endingDuration);
    }
  );

  it.each(["accordion-panel", "collapsible-content"])(
    "%s drops its height transition when toggled from the keyboard",
    (slot) => {
      // Unlayered, so it beats the panel's transition utility.
      const rule = ruleWith(`[data-slot="${slot}"][data-instant]`);
      expect(rule.body).toMatch(TRANSITION_NONE);
      expect(depthAt(rule.index)).toBe(0);
    }
  );

  it("shows the command palette's content at once, with no from-values", () => {
    const content = ruleWith('[data-slot="modal-content"][data-command]');
    expect(content.body).toMatch(TRANSITION_NONE);
    expect(depthAt(content.index)).toBe(0);
    expect(content.index).toBeGreaterThan(
      css.lastIndexOf('[data-slot="modal-content"][data-ending-style]')
    );

    for (const state of ["data-starting-style", "data-ending-style"]) {
      const from = ruleWith(
        `[data-slot="modal-content"][data-command][${state}]`
      );
      expect(from.body, state).toMatch(OPACITY_ONE);
      expect(from.body, state).toMatch(SCALE_ONE);
    }
  });

  it("leaves the overlay's fade alone", () => {
    expect(css).not.toMatch(OVERLAY_MARKED);
  });
});

describe("reduced motion", () => {
  it("is unlayered, so it still beats Tailwind's utilities without !important", () => {
    const { start, body } = reducedMotionBlock();
    expect(depthAt(start)).toBe(0);
    expect(body).not.toMatch(IMPORTANT);
  });

  it("is not wrapped in @layer base", () => {
    const { start } = reducedMotionBlock();
    for (const m of css.matchAll(LAYER_BASE_OPEN)) {
      const openIndex = m.index + m[0].length - 1;
      const end = openIndex + blockAfter(openIndex).length + 1;
      expect(start >= m.index && start <= end).toBe(false);
    }
  });

  it("zeroes the duration tokens so the library's own [data-slot] transitions stop too", () => {
    const { body } = reducedMotionBlock();
    for (const token of DURATION_TOKENS) {
      const declaration = body.match(new RegExp(`${token}\\s*:\\s*([^;]+);`));
      expect(declaration?.[1].trim(), token).toMatch(ZEROED_TIME);
    }
  });

  it("zeroes the view-transition pseudo-elements by name", () => {
    const { body } = reducedMotionBlock();
    for (const pseudo of VIEW_TRANSITION_PSEUDOS) {
      expect(body).toContain(pseudo);
    }
  });

  it("exempts spinners, indeterminate progress and the typing dots", () => {
    const { body } = reducedMotionBlock();
    for (const selector of REDUCED_MOTION_EXEMPTIONS) {
      expect(body).toContain(selector);
    }
  });

  it("stops transitions with 0s, not a tiny duration, so undeclared properties never transition", () => {
    const universal = cssRules().filter(
      (rule) =>
        inMedia(rule, REDUCE) &&
        rule.selectors.some((selector) => selector.startsWith(":where("))
    );
    expect(universal).toHaveLength(1);
    const { body } = universal[0];
    expect(body).toMatch(TRANSITION_DURATION_ZERO);
    // A zero duration with a delay still runs a transition.
    expect(body).toMatch(TRANSITION_DELAY_ZERO);
    // Animations keep a near-zero duration, so animationend still fires.
    expect(body).toMatch(ANIMATION_DURATION_TINY);
    expect(body).toMatch(ANIMATION_ONCE);
  });

  it("leaves --duration-fade alone, so enter/exit surfaces keep their fade", () => {
    expect(themeBlocks()).toMatch(FADE_TOKEN_DECLARED);
    expect(reducedMotionBlock().body).not.toMatch(FADE_TOKEN_SET);
  });

  it.each(FADE_SLOTS)("%s fades in place over --duration-fade", (slot) => {
    const reduced = cssRules().filter((rule) => inMedia(rule, REDUCE));
    const fade = reduced.find((rule) =>
      rule.selectors.includes(`[data-slot="${slot}"]`)
    );
    expect(fade?.body).toMatch(FADE_TRANSITION);
  });

  it("fades the surfaces out at four fifths of the fade", () => {
    const exits = cssRules().filter(
      (rule) => inMedia(rule, REDUCE) && FADE_EXIT.test(rule.body)
    );
    const selectors = exits.flatMap((rule) => rule.selectors).join("\n");
    for (const slot of FADE_SLOTS.filter((s) => s !== "field-error")) {
      expect(selectors, slot).toContain(`[data-slot="${slot}"]`);
    }
  });

  it("moves a surface from its from-values only without a reduced-motion preference", () => {
    const moving = cssRules().filter(
      (rule) =>
        rule.selectors.some((selector) => FROM_VALUE_STATE.test(selector)) &&
        MOVEMENT_DECLARATION.test(`;${rule.body}`)
    );
    expect(moving.length).toBeGreaterThan(0);
    const unguarded = moving
      .filter((rule) => !inMedia(rule, NO_PREFERENCE))
      .map((rule) => rule.selectors[0]);
    expect(unguarded).toEqual([]);
  });
});

describe("scrollbar skin", () => {
  it("is opt-in via .ks-scrollbar rather than a bare * selector", () => {
    expect(css).toMatch(SCROLLBAR_OPT_IN);
    expect(css).not.toMatch(BARE_STAR_SCROLLBAR);
    expect(css).not.toMatch(BARE_STAR_WEBKIT_SCROLLBAR);
  });
});

const TYPESET_BLOCK = /@utility ks-typeset\s*\{([\s\S]*?)\n\}/;
const NESTED_SELECTOR = /^\s*&\s+([^{]+)\{/gm;
const ORDER_DEPENDENT = /:last-child|:last-of-type|:only-child|~|:has\(/;
const RAW_COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)\(/i;

describe("ks-typeset", () => {
  const block = TYPESET_BLOCK.exec(css)?.[1] ?? "";
  const selectors = [...block.matchAll(NESTED_SELECTOR)].map((m) =>
    m[1].trim()
  );

  it("is an @utility with nested element rules", () => {
    expect(block).not.toBe("");
    expect(selectors.length).toBeGreaterThan(15);
  });

  it("wraps every element selector in :where() so element classes win", () => {
    expect(selectors.filter((s) => !s.startsWith(":where("))).toEqual([]);
  });

  it("never depends on what comes after an element, so streaming is stable", () => {
    expect(selectors.filter((s) => ORDER_DEPENDENT.test(s))).toEqual([]);
  });

  it("reads its knobs with fallbacks and colours only from tokens", () => {
    for (const knob of [
      "--ks-typeset-size",
      "--ks-typeset-leading",
      "--ks-typeset-flow",
    ]) {
      expect(block).toMatch(new RegExp(`var\\(${knob},`));
    }
    expect(block).not.toMatch(RAW_COLOR);
  });
});

const SHIMMER_BLOCK = /@utility ks-shimmer\s*\{([\s\S]*?)\n\}/;
const SHIMMER_FROM_TOKEN =
  /animation:\s*ks-shimmer-sweep\s+calc\(var\(--duration-/;
const SKELETON_SHIMMER =
  /--animate-skeleton-shimmer:\s*skeleton-shimmer\s+\S+\s+([\w-]+)/;

describe("ks-scroll-fade and ks-shimmer", () => {
  it("guard ks-scroll-fade behind scroll-driven animation support", () => {
    for (const name of ["ks-scroll-fade", "ks-scroll-fade-x"]) {
      const block = new RegExp(
        `@utility ${name}\\s*\\{\\s*@supports \\(animation-timeline: scroll\\(\\)\\)`
      );
      expect(css, name).toMatch(block);
    }
  });

  it("time ks-shimmer from a duration token, so reduced motion freezes it", () => {
    const shimmer = css.match(SHIMMER_BLOCK)?.[1] ?? "";
    expect(shimmer).toMatch(SHIMMER_FROM_TOKEN);
  });

  it("sweeps the skeleton shimmer at a constant speed, like ks-shimmer", () => {
    expect(css.match(SKELETON_SHIMMER)?.[1]).toBe("linear");
  });
});

/**
 * Every shadcn project imports `shadcn/tailwind.css`, and a keystone app
 * built with the shadcn CLI usually has both stylesheets. Tailwind merges two
 * `@utility` blocks of the same name, so a shared name applies both rules to
 * one element: shadcn's MessageScroller depends on its own `scroll-fade`,
 * which keystone briefly defined too. Keystone's names carry `ks-` instead.
 */
const SHADCN_CSS = join(
  SRC_DIR,
  "..",
  "..",
  "..",
  "node_modules",
  "shadcn",
  "dist",
  "tailwind.css"
);
const DEFINITIONS =
  /@(utility|keyframes|property|custom-variant)\s+([\w-]+(?:-\*)?)/g;

function definedNames(source: string): Set<string> {
  return new Set(
    [...source.matchAll(DEFINITIONS)].map((m) => `@${m[1]} ${m[2]}`)
  );
}

describe("coexisting with shadcn/tailwind.css", () => {
  const shadcn = definedNames(readFileSync(SHADCN_CSS, "utf-8"));
  const keystone = definedNames(css);

  it("reads definitions from both stylesheets", () => {
    expect(shadcn.has("@utility scroll-fade")).toBe(true);
    expect(keystone.has("@utility ks-scroll-fade")).toBe(true);
  });

  it("defines no utility, keyframes, property or variant shadcn also defines", () => {
    expect([...keystone].filter((name) => shadcn.has(name))).toEqual([]);
  });
});

/**
 * A component installed from the registry can be newer than the base.css a
 * project has, and Open in v0 loads no base.css at all. Every base.css token
 * a component reads therefore carries its default inline, so a missing
 * token degrades to today's value instead of `z-index: auto` (a modal under
 * the page) or no transition at all. The status text tokens
 * (`--success-text`, `--warning-text`) fall back to their fill, so an older
 * theme paints what it painted before instead of losing the colour.
 */
const TOKEN_READ =
  /(?:\(|var\()--((?:z|duration|ease|ks-control)-[a-z-]+|(?:success|warning)-text)(,)?/g;

describe("component token fallbacks", () => {
  it("gives every base.css token a component reads an inline default", () => {
    const missing: string[] = [];
    for (const file of readdirSync(SRC_DIR)) {
      if (!file.endsWith(".tsx") || file.includes(".test.")) {
        continue;
      }
      const source = readFileSync(join(SRC_DIR, file), "utf-8");
      for (const match of source.matchAll(TOKEN_READ)) {
        if (!match[2]) {
          missing.push(`${file}: --${match[1]}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("registers the status text utilities with the fill as fallback", () => {
    // A theme installed before the text tokens declares only the fill, so
    // `text-success-text` has to resolve to it in both modes. A literal
    // fallback would be one mode's colour in the other.
    expect(css).toContain(
      "--color-success-text: var(--success-text, var(--success));"
    );
    expect(css).toContain(
      "--color-warning-text: var(--warning-text, var(--warning));"
    );
  });
});

/**
 * Reel's plain arrows hide the row under a visible chevron with a rule of
 * their own, so the shared utility is untouched: a direct user of
 * `ks-scroll-fade-x` computes exactly the mask it always did. The plain rule
 * multiplies its two strips with a copy of the utility's gradient, which must
 * not drift from it. The strips' lengths are Reel's private business.
 */
const RAW_CSS = readFileSync(join(SRC_DIR, "base.css"), "utf-8");

/** The text of the block that opens at `start`, braces balanced. */
function blockAt(source: string, start: number): string {
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") {
      depth++;
    } else if (source[i] === "}") {
      depth--;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }
  throw new Error("unbalanced block");
}

/** Every `linear-gradient(…)` call in `source`, parens balanced, in order. */
function gradientsIn(source: string): string[] {
  const found: string[] = [];
  let at = source.indexOf("linear-gradient(");
  while (at !== -1) {
    let depth = 0;
    let end = at;
    for (let i = source.indexOf("(", at); i < source.length; i++) {
      if (source[i] === "(") {
        depth++;
      } else if (source[i] === ")") {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end === at) {
      throw new Error("unbalanced linear-gradient");
    }
    found.push(source.slice(at, end));
    at = source.indexOf("linear-gradient(", end);
  }
  return found;
}

/** Comments out, whitespace collapsed: the gradient as the browser reads it. */
const normalise = (text: string) =>
  text.replace(CSS_COMMENT, "").replace(/\s+/g, "").trim();

/**
 * The ks-scroll-fade-x utility exactly as Reel shipped it (681a513f), plus
 * the animation range that lets a right-to-left row's end fade reach 0.
 */
const SCROLL_FADE_X_AT_REEL = `@utility ks-scroll-fade-x {
  @supports (animation-timeline: scroll()) {
    mask-image: linear-gradient(
      /* biome-ignore lint/correctness/noInvalidDirectionInLinearGradient: the direction is a custom property, substituted before the gradient is parsed */
      to var(--ks-scroll-fade-x-to, right),
      transparent,
      black
        calc(var(--ks-scroll-fade-start) * var(--ks-scroll-fade-size, 1.5rem)),
      black
        calc(
          100% -
          var(--ks-scroll-fade-end) *
          var(--ks-scroll-fade-size, 1.5rem)
        ),
      transparent
    );
    animation: ks-scroll-fade-edges linear both;
    animation-timeline: scroll(self inline);
    animation-range-end: calc(100% - 1px);
  }
}`;

/** A ramp's growth with its side's scroll progress, in a normalised gradient. */
const PROGRESS_TERM =
  /max\((min\(.*?\)),var\(--ks-scroll-fade-size,1\.5rem\)\*var\(--_ks-reel-progress-(?:left|right),0\)\)/;
const PRIVATE_NAMES = /_ks-reel-(?:inset|progress)/;

const PLAIN_RULE =
  /\[data-slot="reel"\]\[data-arrow-variant="plain"\]\s*>\s*\[data-slot="reel-viewport"\]\s*\{/g;

describe("Reel's plain arrows and the ks-scroll-fade-x utility", () => {
  const utilityStart = RAW_CSS.indexOf("@utility ks-scroll-fade-x {");
  const utility = blockAt(RAW_CSS, utilityStart);

  it("leaves the utility byte-for-byte as Reel shipped it (T-UTILITY-UNCHANGED)", () => {
    expect(utility).toBe(SCROLL_FADE_X_AT_REEL);
  });

  it("copies the utility's gradient verbatim into the plain rule's scroll-timeline branch (T-COPY)", () => {
    const rules = [...css.matchAll(PLAIN_RULE)].map((m) =>
      blockAt(css, m.index)
    );
    // One rule outside @supports (the strips alone), one inside it.
    expect(rules).toHaveLength(2);
    const supports = css.lastIndexOf(
      "@supports (animation-timeline: scroll())",
      [...css.matchAll(PLAIN_RULE)][1].index
    );
    expect(supports).toBeGreaterThan(utilityStart);
    const withTimeline = gradientsIn(rules[1]);
    expect(withTimeline).toHaveLength(3);
    const [utilityGradient] = gradientsIn(utility);
    expect(normalise(withTimeline[2])).toBe(normalise(utilityGradient));
    // The strips are the same in both branches, except that where
    // scroll-driven animations run each ramp also grows with its side's
    // progress: max(minimum ramp, fade depth × progress).
    const withoutProgress = (gradient: string) =>
      normalise(gradient).replace(PROGRESS_TERM, "$1");
    const supported = withTimeline.slice(0, 2);
    expect(supported.map(normalise)).not.toEqual(
      supported.map(withoutProgress)
    );
    expect(gradientsIn(rules[0]).map(normalise)).toEqual(
      supported.map(withoutProgress)
    );
  });

  it("registers the strip lengths privately and keeps them out of the docs (T-PRIVATE)", () => {
    for (const side of ["left", "right"]) {
      const at = css.indexOf(`@property --_ks-reel-inset-${side} {`);
      expect(at, side).toBeGreaterThan(-1);
      const body = normalise(blockAt(css, at));
      expect(body).toContain('syntax:"<length>";');
      expect(body).toContain("inherits:false;");
      expect(body).toContain("initial-value:0px;");
    }
    // The progress lengths are set only beside a strip and never registered.
    for (const side of ["left", "right"]) {
      expect(css).not.toContain(`@property --_ks-reel-progress-${side}`);
    }
    const docs = join(SRC_DIR, "../../../apps/docs/content");
    const mentions = (
      readdirSync(docs, { recursive: true, encoding: "utf-8" }) as string[]
    )
      .filter((file) => file.endsWith(".mdx"))
      .filter((file) =>
        PRIVATE_NAMES.test(readFileSync(join(docs, file), "utf-8"))
      );
    expect(mentions).toEqual([]);
  });
});
