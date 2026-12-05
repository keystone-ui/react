/**
 * Demos never size anything in `vh`. A demo is registry-installable source,
 * so a consumer copies it as is, and on a phone `vh` is the height with the
 * URL bar hidden: a `max-h-[50vh]` scroll area runs under the bar. `dvh`
 * tracks the bar and `svh` stays clear of it. The library source has the same
 * rule in `packages/ui/src/touch-press.test.ts`.
 *
 * Block demos are scanned too, and so are the pages the registry installs
 * with them (`registry/default/blocks/<name>/page.tsx`, written by hand, so
 * `sync:blocks` never rewrites them from a demo).
 *
 * A block also never fixes a height in `svh`. A fixed height is an app shell
 * pinned to the screen (chat-01's, settings-02's), and `svh` is the screen
 * with the browser's toolbars showing: once they hide, a strip of page shows
 * under the shell and its prompt sits above the real bottom. `h-dvh` follows
 * the toolbars, and the keyboard where the page sets
 * `interactive-widget=resizes-content`. A page that scrolls keeps
 * `min-h-svh`, which never makes it taller than the screen.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const DEMOS = join(import.meta.dirname, "..", "demos");
const ROOT = join(import.meta.dirname, "..", "..", "..");
const REGISTRY_BLOCKS = join(ROOT, "registry", "default", "blocks");
const BLOCKS = /^blocks\//;
const SOURCE_FILE = /\.tsx?$/;
/** `100vh`, `h-screen` and friends; `dvh`, `svh` and `lvh` are fine. */
const VIEWPORT_HEIGHT =
  /(?<![\w.])\d+(?:\.\d+)?vh\b|\b(?:min-|max-)?h-screen\b/;
/** A fixed height in `svh`; `min-h-svh` and `max-h-svh` are fine. */
const FIXED_SVH = /(?<![\w-])h-(?:svh\b|\[[^\]\s]*svh\b)/;
const DVH_HEIGHT = /\bh-dvh\b/;

/** The blocks whose installed page pins an app shell to the screen. */
const PINNED_SHELLS = ["agent-01", "chat-01", "leads-01", "settings-02"];

function demoFiles(): string[] {
  return readdirSync(DEMOS, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && SOURCE_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

function registryPages(): string[] {
  return readdirSync(REGISTRY_BLOCKS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(REGISTRY_BLOCKS, entry.name, "page.tsx"))
    .filter((file) => {
      try {
        readFileSync(file);
        return true;
      } catch {
        return false;
      }
    });
}

function offendersOf(files: string[], pattern: RegExp): string[] {
  return files.flatMap((file) =>
    readFileSync(file, "utf-8")
      .split("\n")
      .flatMap((line, i) =>
        pattern.test(line) ? [`${relative(ROOT, file)}:${i + 1}`] : []
      )
  );
}

describe("demos size heights to the visible viewport", () => {
  const demos = demoFiles();
  const blockFiles = [
    ...demos.filter((file) => BLOCKS.test(relative(DEMOS, file))),
    ...registryPages(),
  ];

  it("the patterns catch what they claim to", () => {
    expect(VIEWPORT_HEIGHT.test("max-h-[60vh]")).toBe(true);
    expect(VIEWPORT_HEIGHT.test("min-h-screen")).toBe(true);
    expect(VIEWPORT_HEIGHT.test("max-h-[60dvh]")).toBe(false);
    expect(VIEWPORT_HEIGHT.test("h-[100svh]")).toBe(false);

    expect(FIXED_SVH.test('"h-svh"')).toBe(true);
    expect(FIXED_SVH.test('"flex h-svh flex-col"')).toBe(true);
    expect(FIXED_SVH.test('"h-[calc(100svh-4rem)]"')).toBe(true);
    expect(FIXED_SVH.test('"min-h-svh"')).toBe(false);
    expect(FIXED_SVH.test('"max-h-svh"')).toBe(false);
    expect(FIXED_SVH.test('"h-dvh"')).toBe(false);
  });

  it("scans a meaningful number of demos, blocks and installed pages", () => {
    expect(demos.length).toBeGreaterThan(300);
    expect(blockFiles.length).toBeGreaterThan(150);
    expect(registryPages().length).toBeGreaterThan(15);
  });

  it("finds no vh or h-screen", () => {
    expect(
      offendersOf([...demos, ...registryPages()], VIEWPORT_HEIGHT)
    ).toEqual([]);
  });

  it("pins no block's fixed height to svh", () => {
    expect(offendersOf(blockFiles, FIXED_SVH)).toEqual([]);
  });

  it("fills the screen with dvh on every pinned app shell's page", () => {
    const missing = PINNED_SHELLS.flatMap((name) =>
      [
        join(REGISTRY_BLOCKS, name, "page.tsx"),
        join(DEMOS, "blocks", name, "index.tsx"),
      ].filter((file) => !DVH_HEIGHT.test(readFileSync(file, "utf-8")))
    ).map((file) => relative(ROOT, file));
    expect(missing).toEqual([]);
  });
});
