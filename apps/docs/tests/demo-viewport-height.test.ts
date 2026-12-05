/**
 * Component demos never size anything in `vh`. A demo is registry-installable
 * source, so a consumer copies it as is, and on a phone `vh` is the height
 * with the URL bar hidden: a `max-h-[50vh]` scroll area runs under the bar.
 * `dvh` tracks the bar and `svh` stays clear of it. The library source has
 * the same rule in `packages/ui/src/touch-press.test.ts`.
 *
 * Block demos are whole pages with their own layout checks and are not
 * scanned here.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const DEMOS = join(import.meta.dirname, "..", "demos");
const BLOCKS = /^blocks\//;
const SOURCE_FILE = /\.tsx?$/;
/** `100vh`, `h-screen` and friends; `dvh`, `svh` and `lvh` are fine. */
const VIEWPORT_HEIGHT =
  /(?<![\w.])\d+(?:\.\d+)?vh\b|\b(?:min-|max-)?h-screen\b/;

function demoFiles(): string[] {
  return readdirSync(DEMOS, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && SOURCE_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !BLOCKS.test(relative(DEMOS, file)));
}

describe("component demos size heights to the visible viewport", () => {
  const files = demoFiles();

  it("the pattern catches what it claims to", () => {
    expect(VIEWPORT_HEIGHT.test("max-h-[60vh]")).toBe(true);
    expect(VIEWPORT_HEIGHT.test("min-h-screen")).toBe(true);
    expect(VIEWPORT_HEIGHT.test("max-h-[60dvh]")).toBe(false);
    expect(VIEWPORT_HEIGHT.test("h-[100svh]")).toBe(false);
  });

  it("scans a meaningful number of demos", () => {
    expect(files.length).toBeGreaterThan(300);
  });

  it("finds no vh or h-screen", () => {
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf-8")
        .split("\n")
        .flatMap((line, i) =>
          VIEWPORT_HEIGHT.test(line)
            ? [`${relative(DEMOS, file)}:${i + 1}`]
            : []
        )
    );
    expect(offenders).toEqual([]);
  });
});
