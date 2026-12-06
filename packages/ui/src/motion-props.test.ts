// @vitest-environment node

/**
 * Transitions name the properties Tailwind v4 actually emits, and time
 * themselves from the motion tokens.
 *
 * In Tailwind v4 `scale-*`, `translate-*` and `rotate-*` set the standalone
 * `scale` / `translate` / `rotate` properties, not `transform`. A
 * `transition-[transform,…]` list therefore never animates them: Button's
 * press, the Checkbox/Radio indicators, the Slider thumb and SelectionBar's
 * rise all snapped while the code read as animated. `transition-transform`
 * is fine — v4 expands it to all four properties.
 *
 * Literal durations (`duration-150`, `duration-[160ms]`) drift from the
 * `--duration-*` scale; use `duration-(--duration-fast)` and friends.
 *
 * A transition utility with no duration at all is the same drift by another
 * route: Tailwind times it at 150ms on its default curve, while every hover
 * in the library eases 125ms on `--ease-ks-out`. So every transition utility
 * reads a duration token, in its own class string or in the `cn()` call it
 * is part of. Demos and stories are held to the same rule because demos are
 * installable source.
 *
 * A token's inline fallback (`var(--duration-base,180ms)`) is what a
 * component runs with an older or missing base.css, so it has to be the
 * token's own value.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const SRC_DIR = import.meta.dirname;
const REPO_ROOT = join(SRC_DIR, "../../..");
const SOURCE_FILE = /\.tsx?$/;

const TRANSFORM_IN_LIST = /transition-\[[^\]]*\btransform\b[^\]]*\]/;
const LITERAL_DURATION = /\bduration-(?:\d+|\[\d+(?:\.\d+)?m?s\])(?![\w-])/;

/** A string or template literal (template literals may hold `${}`). */
const STRING_LITERAL =
  /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g;
/**
 * A transition utility, with or without variants: `transition`,
 * `transition-colors`, `transition-[opacity,scale]`, `hover:transition-…`.
 * `transition-none` and the behaviour utilities transition nothing.
 */
const TRANSITION_UTILITY =
  /(?:^|[\s"'`])(?:[^\s"'`]*:)?transition(?:-(?!(?:none|discrete|normal|property)(?=[\s"'`]|$))[^\s"'`]+)?(?=[\s"'`]|$)/;
const TOKEN_DURATION =
  /duration-(?:\(--duration-[a-z]+|\[calc\(var\(--duration-[a-z]+)/;
/** Sentence punctuation: the literal is prose (a story description), not classes. */
const PROSE = /[A-Za-z]{2}[.,;?](?:\s|$)|…|```/;
const TOP_LEVEL_CONST = /^const\s+([A-Za-z_$][\w$]*)\s*=\s*([\s\S]*?);\s*$/gm;
const IDENTIFIER = /[A-Za-z_$][\w$]*/g;
const OPENERS = "([{";
const CLOSERS = ")]}";
const THEME_TOKEN = /^\s*--((?:duration|ease)-[a-z-]+):\s*([^;]+);/gm;
const TOKEN_FALLBACK =
  /--((?:duration|ease)-[a-z-]+),\s*(cubic-bezier\([^)]*\)|\d[\d.]*m?s)/g;
const WHITESPACE = /\s+/g;

/** Directories of published surfaces: non-block demos and component stories. */
const DEMO_DIR = join(REPO_ROOT, "apps/docs/demos");
const STORY_DIR = join(REPO_ROOT, "apps/storybook/stories");
/** Block demos and block stories are not covered yet. */
const BLOCK_SURFACE = /\/demos\/blocks\/|\/worst-case\/(?:block-|ai-blocks)/;

function componentFiles(): string[] {
  return readdirSync(SRC_DIR)
    .filter(
      (file) =>
        SOURCE_FILE.test(file) &&
        !file.includes(".test.") &&
        !file.includes(".stories.")
    )
    .map((file) => join(SRC_DIR, file));
}

function surfaceFiles(): string[] {
  return [DEMO_DIR, STORY_DIR].flatMap((dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && SOURCE_FILE.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name))
      .filter((file) => !BLOCK_SURFACE.test(file))
  );
}

/** The source with every literal's contents blanked, so brackets in class strings don't count. */
function blankLiterals(source: string): string {
  return source.replace(STRING_LITERAL, (literal) =>
    literal.length > 2
      ? `${literal[0]}${" ".repeat(literal.length - 2)}${literal.at(-1)}`
      : literal
  );
}

/** The innermost bracket pair around `index`, as [open, close], in blanked source. */
function enclosingBrackets(
  blanked: string,
  index: number
): [number, number] | null {
  let depth = 0;
  let open = -1;
  for (let i = index - 1; i >= 0; i--) {
    const ch = blanked[i];
    if (CLOSERS.includes(ch)) {
      depth++;
    } else if (OPENERS.includes(ch)) {
      if (depth === 0) {
        open = i;
        break;
      }
      depth--;
    }
  }
  if (open === -1) {
    return null;
  }
  depth = 0;
  for (let i = open + 1; i < blanked.length; i++) {
    const ch = blanked[i];
    if (OPENERS.includes(ch)) {
      depth++;
    } else if (CLOSERS.includes(ch)) {
      if (depth === 0) {
        return [open, i];
      }
      depth--;
    }
  }
  return null;
}

/** Top-level constants whose value reads a duration token, directly or through another. */
function timedConstants(source: string): Set<string> {
  const values = new Map<string, string>();
  for (const match of source.matchAll(TOP_LEVEL_CONST)) {
    values.set(match[1], match[2]);
  }
  const timed = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const [name, value] of values) {
      if (timed.has(name)) {
        continue;
      }
      const viaConstant = (value.match(IDENTIFIER) ?? []).some((id) =>
        timed.has(id)
      );
      if (TOKEN_DURATION.test(value) || viaConstant) {
        timed.add(name);
        grew = true;
      }
    }
  }
  return timed;
}

/**
 * Class strings with a transition utility and no duration token, neither in
 * the string nor in the call or array around it (directly or through a
 * constant named there).
 */
function untimedTransitions(file: string, source: string): string[] {
  const blanked = blankLiterals(source);
  const timed = timedConstants(source);
  const offenders: string[] = [];
  for (const match of source.matchAll(STRING_LITERAL)) {
    const literal = match[0];
    if (
      !TRANSITION_UTILITY.test(literal) ||
      PROSE.test(literal) ||
      TOKEN_DURATION.test(literal)
    ) {
      continue;
    }
    const around = enclosingBrackets(blanked, match.index);
    if (around) {
      const region = source.slice(around[0], around[1] + 1);
      const viaConstant = (
        blanked.slice(around[0], around[1] + 1).match(IDENTIFIER) ?? []
      ).some((id) => timed.has(id));
      if (TOKEN_DURATION.test(region) || viaConstant) {
        continue;
      }
    }
    const line = source.slice(0, match.index).split("\n").length;
    offenders.push(
      `${relative(REPO_ROOT, file)}:${line} ${literal.slice(0, 80)}`
    );
  }
  return offenders;
}

/** The duration and easing tokens base.css declares, by name. */
function themeTokens(): Map<string, string> {
  const css = readFileSync(join(SRC_DIR, "base.css"), "utf-8");
  const tokens = new Map<string, string>();
  for (const match of css.matchAll(THEME_TOKEN)) {
    if (!tokens.has(match[1])) {
      tokens.set(match[1], match[2].replaceAll(WHITESPACE, ""));
    }
  }
  return tokens;
}

/** Inline fallbacks that disagree with the token they stand in for. */
function wrongFallbacks(file: string, source: string): string[] {
  const tokens = themeTokens();
  const offenders: string[] = [];
  for (const match of source.matchAll(TOKEN_FALLBACK)) {
    const expected = tokens.get(match[1]);
    const actual = match[2].replaceAll(WHITESPACE, "");
    if (expected !== undefined && actual !== expected) {
      const line = source.slice(0, match.index).split("\n").length;
      offenders.push(
        `${relative(REPO_ROOT, file)}:${line} --${match[1]} falls back to ${actual}, the token is ${expected}`
      );
    }
  }
  return offenders;
}

function offendersOf(pattern: RegExp): string[] {
  const offenders: string[] = [];
  for (const file of readdirSync(SRC_DIR)) {
    if (
      !SOURCE_FILE.test(file) ||
      file.includes(".test.") ||
      file.includes(".stories.")
    ) {
      continue;
    }
    const lines = readFileSync(join(SRC_DIR, file), "utf-8").split("\n");
    lines.forEach((line, i) => {
      const match = pattern.exec(line);
      if (match) {
        offenders.push(`${file}:${i + 1} ${match[0]}`);
      }
    });
  }
  return offenders;
}

describe("motion properties", () => {
  it("the patterns catch what they claim to", () => {
    expect(TRANSFORM_IN_LIST.test("transition-[transform,opacity]")).toBe(true);
    expect(TRANSFORM_IN_LIST.test("transition-[opacity,transform]")).toBe(true);
    expect(TRANSFORM_IN_LIST.test("transition-[scale,opacity]")).toBe(false);
    expect(TRANSFORM_IN_LIST.test("transition-transform")).toBe(false);

    expect(LITERAL_DURATION.test("duration-150")).toBe(true);
    expect(LITERAL_DURATION.test("duration-[160ms]")).toBe(true);
    expect(LITERAL_DURATION.test("duration-(--duration-fast,125ms)")).toBe(
      false
    );
  });

  it("never lists `transform` in a transition-[…] property list", () => {
    expect(offendersOf(TRANSFORM_IN_LIST)).toEqual([]);
  });

  it("never hard-codes a transition duration", () => {
    expect(offendersOf(LITERAL_DURATION)).toEqual([]);
  });

  it("never hard-codes a transition duration in a demo or story", () => {
    const offenders = surfaceFiles().flatMap((file) =>
      readFileSync(file, "utf-8")
        .split("\n")
        .flatMap((line, i) => {
          const match = LITERAL_DURATION.exec(line);
          return match
            ? [`${relative(REPO_ROOT, file)}:${i + 1} ${match[0]}`]
            : [];
        })
    );
    expect(offenders).toEqual([]);
  });
});

describe("transition timing", () => {
  it("the scan catches what it claims to", () => {
    const fixture = [
      'const TIMING = "duration-(--duration-base,180ms)";',
      'const MOTION = cn("ease-(--ease-ks-out)", TIMING);',
      'const a = cn("transition-colors hover:bg-accent", className);',
      'const b = cn("transition-[opacity]", MOTION);',
      'const c = "transition-colors duration-(--duration-fast,125ms)";',
      'const d = "transition-none";',
      'const e = "A CSS transition on width. It eases.";',
      'const f = cn("transition-opacity", "duration-[calc(var(--duration-base,180ms)*2/3)]");',
    ].join("\n");
    const offenders = untimedTransitions(join(SRC_DIR, "fixture.tsx"), fixture);
    expect(offenders).toHaveLength(1);
    expect(offenders[0]).toContain(":3 ");
  });

  it("times every component transition from a duration token", () => {
    const offenders = componentFiles().flatMap((file) =>
      untimedTransitions(file, readFileSync(file, "utf-8"))
    );
    expect(offenders).toEqual([]);
  });

  it("times every demo and story transition from a duration token", () => {
    const offenders = surfaceFiles().flatMap((file) =>
      untimedTransitions(file, readFileSync(file, "utf-8"))
    );
    expect(offenders).toEqual([]);
  });

  it("falls back to each token's own value", () => {
    const offenders = [...componentFiles(), ...surfaceFiles()].flatMap((file) =>
      wrongFallbacks(file, readFileSync(file, "utf-8"))
    );
    expect(offenders).toEqual([]);
  });
});
