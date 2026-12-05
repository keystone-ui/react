/**
 * The docs app follows the library's styling rules (AGENTS.md): status
 * tones come from semantic tokens, never from the raw Tailwind palette and
 * never with a `dark:` override, and every `sticky` is paired with
 * `print:static` so a printed page does not pin a sidebar over the content.
 *
 * Heights are never `100vh` (`h-screen`, `min-h-screen`, or a `vh` value).
 * On a phone `vh` is the viewport with the URL bar hidden, so a full-height
 * page scrolls by the height of the bar. A document or a centered page uses
 * `svh`; an app shell pinned to the screen uses `dvh`.
 *
 * Scope: app routes and shared components. `components/ui/` is vendored
 * shadcn source kept close to upstream, so it is exempt. The e2e fixture
 * pages under `app/e2e/` are exempt from the height rule: no reader opens
 * them on a phone.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const DOCS_ROOT = join(import.meta.dirname, "..");
const SCAN_DIRS = ["app", "components"];
const VENDORED = /(^|\/)components\/ui\//;
const SOURCE_FILE = /\.tsx?$/;

const HUES =
  "emerald|green|amber|red|yellow|blue|gray|zinc|slate|neutral|stone|orange|lime|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose";
const RAW_PALETTE = new RegExp(
  `(?:^|[\\s"'\`])(?:[\\w-]+:)*(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|shadow)-(?:${HUES})-\\d{2,3}(?:/\\d+)?(?=$|[\\s"'\`])`,
  "g"
);
const STICKY = /\bsticky\b/;
const PRINT_STATIC = /\bprint:static\b/;
const VH_HEIGHT = /\b(?:min-|max-)?h-screen\b|\d(?:\.\d+)?vh\b/;
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*|\{\/\*)/;
const E2E_FIXTURE = /^app\/e2e\//;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && SOURCE_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !VENDORED.test(relative(DOCS_ROOT, file)));
}

const files = SCAN_DIRS.flatMap((dir) => sourceFiles(join(DOCS_ROOT, dir)));

describe("docs app styling conventions", () => {
  it("scans the app and shared components", () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it("uses semantic tokens, not raw palette colours", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, "utf-8").split("\n");
      lines.forEach((line, index) => {
        const matches = line.match(RAW_PALETTE);
        if (matches) {
          offenders.push(
            `${relative(DOCS_ROOT, file)}:${index + 1} ${matches.map((m) => m.trim()).join(" ")}`
          );
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("pairs every sticky element with print:static", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, "utf-8").split("\n");
      lines.forEach((line, index) => {
        if (STICKY.test(line) && !PRINT_STATIC.test(line)) {
          offenders.push(`${relative(DOCS_ROOT, file)}:${index + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("sizes full-height pages with svh or dvh, never vh", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const path = relative(DOCS_ROOT, file);
      if (E2E_FIXTURE.test(path)) {
        continue;
      }
      const lines = readFileSync(file, "utf-8").split("\n");
      lines.forEach((line, index) => {
        if (!COMMENT_LINE.test(line) && VH_HEIGHT.test(line)) {
          offenders.push(`${path}:${index + 1} ${line.trim()}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });
});
