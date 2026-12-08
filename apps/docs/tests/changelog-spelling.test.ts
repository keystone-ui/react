/**
 * The changelogs are public prose too, but `lint-docs-prose.mjs` reads only
 * `content/docs`. A changeset's summary becomes the docs `/changelog` entry
 * and a line in each package's CHANGELOG.md, so one written with "colour"
 * puts British spelling on the site at the next release. This holds the
 * changelogs, and the changesets they are made from, to the lint's
 * American-spelling list. Code (fenced or inline) is skipped.
 *
 * `.changeset/pre/` is left out: it archives changesets that already shipped,
 * and nothing builds a page from it.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { US_SPELLING } from "../../../scripts/lint-docs-prose.mjs";

const ROOT = join(import.meta.dirname, "../../..");
const BRITISH_RE = new RegExp(
  `\\b(?:${[...US_SPELLING.keys()].join("|")})\\b`,
  "gi"
);
const FENCE_RE = /^\s*(?:```|~~~)/;
const INLINE_CODE_RE = /`[^`]*`/g;

function mdFiles(dir: string, ext: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(ext) && name !== "README.md")
    .map((name) => join(dir, name));
}

/** `file:line: word → american` for each British spelling outside code. */
function britishSpellings(file: string): string[] {
  const found: string[] = [];
  let inFence = false;
  for (const [index, line] of readFileSync(file, "utf8")
    .split("\n")
    .entries()) {
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }
    for (const match of line.replace(INLINE_CODE_RE, "").matchAll(BRITISH_RE)) {
      const word = match[0];
      found.push(
        `${relative(ROOT, file)}:${index + 1}: ${word} → ${US_SPELLING.get(word.toLowerCase())}`
      );
    }
  }
  return found;
}

const SOURCES = {
  "the docs changelog": mdFiles(
    join(ROOT, "apps/docs/content/changelog"),
    ".mdx"
  ),
  "the package changelogs": [
    join(ROOT, "packages/ui/CHANGELOG.md"),
    join(ROOT, "packages/keystoneui-mcp/CHANGELOG.md"),
  ],
  "pending changesets": mdFiles(join(ROOT, ".changeset"), ".md"),
  "block and registry notes": mdFiles(join(ROOT, ".changelog"), ".md"),
};

describe("changelog spelling", () => {
  for (const [name, files] of Object.entries(SOURCES)) {
    it(`${name} use American spelling`, () => {
      expect(files.flatMap(britishSpellings)).toEqual([]);
    });
  }

  it("catches a British spelling outside code and skips code", () => {
    expect("a colour token".match(BRITISH_RE)).toEqual(["colour"]);
    expect(
      "a `colour` prop".replace(INLINE_CODE_RE, "").match(BRITISH_RE)
    ).toBe(null);
  });
});
