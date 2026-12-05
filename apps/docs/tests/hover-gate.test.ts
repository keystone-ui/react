/**
 * `base.css` replaces Tailwind's `hover:` with a variant gated on a mouse or
 * trackpad, so a tap on a phone never leaves a control in its hover state.
 *
 * The gate is `(hover: hover) and (pointer: fine)`. `(hover: hover)` alone let
 * hover stick on Android phones that report a hover-capable primary input
 * with a coarse pointer. The query is wrapped in a second pair of
 * parentheses because Tailwind derives `not-hover:` by prefixing `not`, and
 * `not (a) and (b)` parses as `not all`: the rule would match nothing.
 *
 * This compiles the variant as an app would and reads the media queries
 * Tailwind emits.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";

const BASE_CSS = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "packages",
  "ui",
  "src",
  "base.css"
);
const HOVER_VARIANT = /@custom-variant hover \{[\s\S]*?\n\}/;
const GATE = "((hover: hover) and (pointer: fine))";

async function build(candidates: string[]): Promise<string> {
  const variant = readFileSync(BASE_CSS, "utf-8").match(HOVER_VARIANT)?.[0];
  expect(variant, "base.css defines `@custom-variant hover`").toBeTruthy();
  const compiler = await compile(
    `@theme { --color-accent: red; }\n${variant}\n@tailwind utilities;`,
    { loadStylesheet: async () => ({ base: "", content: "", path: "" }) }
  );
  return compiler.build(candidates);
}

const OPEN_BRACE = /\{/g;
const CLOSE_BRACE = /\}/g;

/** The media query a rule sits in, or null when it sits in none. */
function mediaOf(css: string, selector: string): string | null {
  const before = css.slice(0, css.indexOf(selector));
  const open = before.lastIndexOf("@media ");
  if (open === -1) {
    return null;
  }
  const between = before.slice(open);
  // Still inside the block when more braces opened than closed since it.
  const depth =
    (between.match(OPEN_BRACE)?.length ?? 0) -
    (between.match(CLOSE_BRACE)?.length ?? 0);
  return depth > 0
    ? between.slice("@media ".length, between.indexOf("{")).trim()
    : null;
}

describe("hover gate", () => {
  it("puts hover: under a mouse or trackpad only", async () => {
    const css = await build(["hover:bg-accent"]);
    expect(mediaOf(css, ".hover\\:bg-accent:hover")).toBe(GATE);
  });

  it("gates group-hover: the same way", async () => {
    const css = await build(["group-hover:opacity-100"]);
    expect(mediaOf(css, ".group-hover\\:opacity-100")).toBe(GATE);
  });

  it("keeps not-hover: a valid query that matches touch screens", async () => {
    const css = await build(["not-hover:opacity-50"]);
    // Unparenthesised, this would be `not (hover: hover) and (pointer:
    // fine)`, which is `not all`.
    expect(css).toContain(`@media not ${GATE}`);
  });
});
