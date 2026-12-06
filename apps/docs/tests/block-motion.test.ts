/**
 * How a block moves, read from its source: the block-side twin of
 * `packages/ui/src/motion-props.test.ts`. Blocks hand-write motion the
 * library's tests never see, and a consumer installs it as it is.
 *
 * - A CSS transition times itself from the motion tokens, duration and
 *   curve both, so it changes with the scale. A bare `transition-colors` ran on
 *   Tailwind's 150ms and its weak default curve.
 * - Motion run from script reads the same tokens. Its fallback, for a copy
 *   installed without `base.css`, is the token's own value; a stale 150ms or
 *   200ms drifted from the 125ms and 180ms every CSS transition beside it
 *   runs. The stylesheet's reduced-motion rule cannot reach it, so the file
 *   that runs it checks the preference itself.
 * - Recharts cannot read CSS, so the chart entrance carries the token values
 *   itself: `--duration-slow` and the `--ease-ks-out` curve.
 * - dnd-kit's own `transition` is an inline style, out of reach of the
 *   tokens and of the reduced-motion rule; a sortable row moves on a class
 *   instead, as Keystone's SortableList does.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { useMountOnlyAnimation as adminAnimation } from "@/demos/blocks/admin-01/use-reduced-motion";
import { useMountOnlyAnimation as dashboardAnimation } from "@/demos/blocks/dashboard-01/use-reduced-motion";

import { declarations, ruleBodies } from "./css-tokens";

const BLOCKS = join(import.meta.dirname, "..", "demos", "blocks");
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
const SOURCE_FILE = /\.tsx?$/;

/** A transition utility that animates something. */
const TRANSITION = /(?<![\w-])transition(?:-(?!none\b)[^\s"'`]+)?(?=[\s"'`])/;
const TOKEN_DURATION = /duration-\(--duration-[a-z]+[,)]/;
const TOKEN_EASE = /ease-\(--ease-[a-z-]+[,)]/;
const LITERAL_DURATION = /\bduration-(?:\d+|\[\d+(?:\.\d+)?m?s\])(?![\w-])/;
/** `toMs(tokens.getPropertyValue("--duration-fast"), 125)` */
const TOKEN_FALLBACK =
  /getPropertyValue\(\s*"--(duration-[a-z]+)"\s*\),\s*(\d+(?:\.\d+)?)\s*\)/g;
/** `tokens.getPropertyValue("--ease-ks-out").trim() || "cubic-bezier(…)"` */
const EASE_FALLBACK =
  /getPropertyValue\(\s*"--(ease-[a-z-]+)"\s*\)\.trim\(\)\s*\|\|\s*"([^"]+)"/g;
/** dnd-kit's inline transition, taken from `useSortable`. */
const SORTABLE_TRANSITION =
  /const \{[^}]*\btransition\b[^}]*\}\s*=\s*useSortable/;
/** A Web Animations call: `element.animate(keyframes, options)`. */
const SCRIPT_ANIMATION = /\.animate\(/;
/** The preference read directly, or through Keystone's hook. */
const REDUCE_CHECK = /\(prefers-reduced-motion: reduce\)|\buseReducedMotion\(/;
const SPACES = /\s+/g;

function sourceFiles(): string[] {
  return readdirSync(BLOCKS, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && SOURCE_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Each source line that is code, not a comment, with its place. */
function codeLines(file: string) {
  const path = relative(BLOCKS, file);
  return readFileSync(file, "utf-8")
    .split("\n")
    .map((text, index) => ({ at: `${path}:${index + 1}`, text }))
    .filter(({ text }) => {
      const trimmed = text.trim();
      return !(
        trimmed.startsWith("//") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("/*") ||
        trimmed.startsWith("{/*")
      );
    });
}

/** The motion tokens base.css declares in its top-level `@theme`. */
function motionTokens(): Record<string, string> {
  const css = readFileSync(BASE_CSS, "utf-8");
  return Object.assign({}, ...ruleBodies(css, "@theme").map(declarations));
}

function toMs(value: string): number {
  const number = Number.parseFloat(value);
  return value.trim().endsWith("ms") ? number : number * 1000;
}

const sameCurve = (a: string, b: string) =>
  a.replace(SPACES, "") === b.replace(SPACES, "");

describe("block motion", () => {
  const files = sourceFiles();
  const lines = files.flatMap(codeLines);
  const tokens = motionTokens();

  it("scans the blocks and finds the tokens", () => {
    expect(files.length).toBeGreaterThan(100);
    expect(tokens["duration-fast"]).toBeDefined();
    expect(tokens["duration-base"]).toBeDefined();
    expect(tokens["duration-slow"]).toBeDefined();
    expect(tokens["ease-ks-out"]).toBeDefined();
  });

  it("the patterns catch what they claim to", () => {
    expect(TRANSITION.test('"transition-colors"')).toBe(true);
    expect(TRANSITION.test('"transition-[color,opacity] x"')).toBe(true);
    expect(TRANSITION.test('"transition x"')).toBe(true);
    expect(TRANSITION.test('"data-[a=b]:transition-none"')).toBe(false);
    expect(TRANSITION.test("transition: null,")).toBe(false);
    expect(TOKEN_DURATION.test("duration-(--duration-base,180ms)")).toBe(true);
    expect(TOKEN_EASE.test("ease-(--ease-ks-out)")).toBe(true);
    expect(LITERAL_DURATION.test("duration-200")).toBe(true);
    expect(LITERAL_DURATION.test("duration-[160ms]")).toBe(true);
    expect(
      LITERAL_DURATION.test("duration-[calc(var(--duration-base)*2/3)]")
    ).toBe(false);
  });

  it("times every CSS transition from the motion tokens", () => {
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

  it("falls back to the tokens' own values in motion run from script", () => {
    const found: string[] = [];
    const offenders: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf-8");
      const path = relative(BLOCKS, file);
      for (const [, token, fallback] of source.matchAll(TOKEN_FALLBACK)) {
        found.push(path);
        if (Number(fallback) !== toMs(tokens[token])) {
          offenders.push(`${path} --${token} falls back to ${fallback}ms`);
        }
      }
      for (const [, token, fallback] of source.matchAll(EASE_FALLBACK)) {
        found.push(path);
        if (!sameCurve(fallback, tokens[token])) {
          offenders.push(`${path} --${token} falls back to ${fallback}`);
        }
      }
    }
    expect(found.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it("moves sortable rows on a class, never dnd-kit's inline transition", () => {
    const offenders = files
      .filter((file) => SORTABLE_TRANSITION.test(readFileSync(file, "utf-8")))
      .map((file) => relative(BLOCKS, file));
    expect(offenders).toEqual([]);
  });

  it("checks reduced motion itself wherever script runs the motion", () => {
    const animated = files.filter((file) =>
      SCRIPT_ANIMATION.test(readFileSync(file, "utf-8"))
    );
    const offenders = animated
      .filter((file) => !REDUCE_CHECK.test(readFileSync(file, "utf-8")))
      .map((file) => relative(BLOCKS, file));
    expect(animated.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it.each([
    ["dashboard-01", dashboardAnimation],
    ["admin-01", adminAnimation],
  ])(
    "%s's chart entrance runs on --duration-slow and --ease-ks-out",
    (_, hook) => {
      let props: ReturnType<typeof hook> | undefined;
      const Probe = () => {
        props = hook(false);
        return null;
      };
      renderToStaticMarkup(createElement(Probe));
      expect(props?.isAnimationActive).toBe(true);
      expect(props?.animationDuration).toBe(toMs(tokens["duration-slow"]));
      expect(
        sameCurve(String(props?.animationEasing), tokens["ease-ks-out"])
      ).toBe(true);
    }
  );

  it("draws the chart still under reduced motion", () => {
    let props: ReturnType<typeof dashboardAnimation> | undefined;
    const Probe = () => {
      props = dashboardAnimation(true);
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    expect(props?.isAnimationActive).toBe(false);
  });
});
