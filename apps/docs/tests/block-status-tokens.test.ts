/**
 * Status colour in the blocks comes from tokens, never from Tailwind's
 * palette: the block-side twin of `packages/ui/src/status-tokens.test.ts`,
 * which reads only the component source.
 *
 * A consumer installs a block as it is, so a palette class there ignores
 * their theme just as it would in a component. tickets-01's status and
 * health, the betting panels' risk levels and profile-dropdown-01's verified
 * badge each picked their own greens and ambers with `dark:` overrides; a
 * white label on an amber-500 fill measured under 3:1. They now use the
 * status tones and the text tokens.
 *
 * Neutrals (`zinc`, `white`, `black` …) are not status colour and stay
 * allowed. So is a brand's own colour, listed below with its reason.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const BLOCKS = join(import.meta.dirname, "..", "demos", "blocks");
const SOURCE_FILE = /\.tsx?$/;

const CHROMATIC =
  "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const RAW_PALETTE = new RegExp(
  `\\b(?:bg|text|border|ring|fill|stroke|outline|from|to|via|shadow|decoration|accent|caret|divide)-(?:${CHROMATIC})-\\d{2,3}\\b`,
  "g"
);
/**
 * `text-success` / `text-warning` (and `fill-`), with or without an opacity,
 * but not `-foreground` or `-text`: the fills read under 4.5:1 as text.
 */
const FILL_AS_TEXT = /\b(?:text|fill)-(?:success|warning)(?![-\w])/;
const COMMENT_LINE = /^\s*(?:\/\/|\*|\/\*|\{\/\*)/;

/** Palette classes a block may use, by file, each with its reason. */
const ALLOWED: Record<string, { classes: string[]; reason: string }> = {
  "settings-02/billing-page.tsx": {
    classes: ["bg-sky-600", "bg-orange-600", "bg-blue-700"],
    reason:
      "the card brand tiles (Amex, Mastercard, Visa) are each brand's own colour, not status",
  },
};

function sourceFiles(): string[] {
  return readdirSync(BLOCKS, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && SOURCE_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Each code line of every block source file, with its place. */
function codeLines() {
  return sourceFiles().flatMap((file) => {
    const path = relative(BLOCKS, file);
    return readFileSync(file, "utf-8")
      .split("\n")
      .map((text, index) => ({ at: `${path}:${index + 1}`, path, text }))
      .filter(({ text }) => !COMMENT_LINE.test(text));
  });
}

describe("block status colour", () => {
  const lines = codeLines();

  it("scans the blocks", () => {
    expect(lines.length).toBeGreaterThan(10_000);
  });

  it("the pattern catches what it claims to", () => {
    expect("text-emerald-600".match(RAW_PALETTE)).toEqual(["text-emerald-600"]);
    expect("aria-pressed:bg-amber-500".match(RAW_PALETTE)).toEqual([
      "bg-amber-500",
    ]);
    expect("bg-zinc-500/10".match(RAW_PALETTE)).toBeNull();
    expect(FILL_AS_TEXT.test("text-warning/80")).toBe(true);
    expect(FILL_AS_TEXT.test("text-warning-foreground")).toBe(false);
    expect(FILL_AS_TEXT.test("text-(--warning-text,var(--warning))")).toBe(
      false
    );
  });

  it("never uses a raw chromatic palette class", () => {
    const offenders = lines.flatMap(({ at, path, text }) =>
      (text.match(RAW_PALETTE) ?? [])
        .filter((name) => !ALLOWED[path]?.classes.includes(name))
        .map((name) => `${at} ${name}`)
    );
    expect(offenders).toEqual([]);
  });

  it("allows only palette classes that are still there", () => {
    for (const [path, { classes }] of Object.entries(ALLOWED)) {
      const source = readFileSync(join(BLOCKS, path), "utf-8");
      for (const name of classes) {
        expect(source, `${path} no longer uses ${name}`).toContain(name);
      }
    }
  });

  it("never paints the success or warning fill as text", () => {
    const offenders = lines
      .filter(({ text }) => FILL_AS_TEXT.test(text))
      .map(({ at, text }) => `${at} ${text.trim()}`);
    expect(offenders).toEqual([]);
  });
});
