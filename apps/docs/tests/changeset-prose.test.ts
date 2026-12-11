/**
 * Pending changesets and block notes hold to the docs prose rules before
 * they ship. Each one becomes an entry on the docs `/changelog` page and a
 * line in a package's CHANGELOG.md, and `lint-docs-prose.mjs` reads only
 * `content/docs`, so this is where an em dash or a `600ms` is caught.
 *
 * Its first line becomes the entry's heading, so it must be a short title
 * with a blank line after it. A first line that runs on into the body made
 * headings of up to 1,114 characters before this check.
 *
 * Only what is still queued is read: `.changeset/pre/` and
 * `.changelog/released/` have shipped. American spelling has its own test,
 * `changelog-spelling.test.ts`.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { lintProse } from "../../../scripts/lint-docs-prose.mjs";

const ROOT = join(import.meta.dirname, "../../..");
const CHANGELOG = join(ROOT, "apps/docs/content/changelog");

/** The longest first line, the entry's heading on the changelog page. */
export const MAX_TITLE_LENGTH = 100;

/** Lint rules that apply to changelog prose. */
const RULES = new Set([
  "em-dash",
  "ellipsis",
  "banned-word",
  "the-user",
  "rhetorical-question",
  "unit-spacing",
  "code-fence-lang",
  "horizontal-rule",
  "anchor-text",
]);

const FRONTMATTER_RE = /^---\n[\s\S]*?\n---\n/;
const RUN_ON_RE = /^6: leave a blank line/;
const TOO_LONG_RE = /keep it under 100 characters/;
const ENTRY_HEADING_RE = /^#### (.*)$/;

interface Finding {
  line: number;
  message: string;
  rule: string;
}

/** The problems in one changeset or note, `[]` when it is ready to ship. */
export function changesetProblems(source: string): string[] {
  const body = source.replace(FRONTMATTER_RE, "");
  const offset = source.length - body.length;
  const lineOffset = source.slice(0, offset).split("\n").length - 1;
  const lines = body.split("\n");
  const first = lines.findIndex((line) => line.trim() !== "");
  const problems: string[] = [];

  if (first !== -1) {
    const title = lines[first].trim().replace(/^\*\*|\*\*$/g, "");
    if (title.length > MAX_TITLE_LENGTH) {
      problems.push(
        `${lineOffset + first + 1}: the first line is the entry's heading; keep it under ${MAX_TITLE_LENGTH} characters (it is ${title.length}) and put the rest in the body`
      );
    }
    const next = lines[first + 1];
    if (next !== undefined && next.trim() !== "") {
      problems.push(
        `${lineOffset + first + 2}: leave a blank line after the first line, or it runs on into the heading`
      );
    }
  }

  for (const finding of lintProse(body) as Finding[]) {
    if (RULES.has(finding.rule)) {
      problems.push(
        `${lineOffset + finding.line}: ${finding.rule}: ${finding.message}`
      );
    }
  }
  return problems;
}

function queued(dir: string): string[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .map((name) => join(dir, name));
}

describe("changesetProblems", () => {
  it("passes a short title, a blank line and a clean body", () => {
    expect(
      changesetProblems(`---
"@keystoneui/react": patch
---

\`Toggle\` presses to the same scale as \`Button\`

The press now scales to 0.98 over 150 ms.
`)
    ).toEqual([]);
  });

  it("flags a first line that runs on into the body", () => {
    const problems = changesetProblems(`---
"@keystoneui/react": minor
---

Toggle: an \`indicator\` prop
for a row of toggles.
`);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(RUN_ON_RE);
  });

  it("flags a first line too long for a heading", () => {
    const problems = changesetProblems(
      `**${"SelectionBar is now a toolbar ".repeat(5)}**\n\nBody.\n`
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(TOO_LONG_RE);
  });

  it("flags the prose rules, with the line in the file", () => {
    const problems = changesetProblems(`---
"@keystoneui/react": patch
---

Faster fades

The fade runs 600ms — just like the drawer.

---

The user sees it at once.
`);
    expect(
      problems.map((p) => p.split(":").slice(0, 2).join(":")).sort()
    ).toEqual([
      "11: the-user",
      "7: banned-word",
      "7: em-dash",
      "7: unit-spacing",
      "9: horizontal-rule",
    ]);
  });
});

describe("queued changesets and block notes", () => {
  const files = [
    ...queued(join(ROOT, ".changeset")),
    ...queued(join(ROOT, ".changelog")),
  ];

  if (files.length === 0) {
    it.skip("nothing is queued", () => undefined);
  } else {
    it.each(files.map((file) => [relative(ROOT, file), file]))(
      "%s follows the changelog prose rules",
      (_name, file) => {
        expect(changesetProblems(readFileSync(file, "utf8"))).toEqual([]);
      }
    );
  }
});

/** The problems on one published release page, `[]` when it is clean. */
export function releasePageProblems(source: string): string[] {
  const body = source.replace(FRONTMATTER_RE, "");
  const lineOffset =
    source.slice(0, source.length - body.length).split("\n").length - 1;
  const problems: string[] = [];
  body.split("\n").forEach((line, index) => {
    const heading = line.match(ENTRY_HEADING_RE)?.[1];
    if (heading !== undefined && heading.length > MAX_TITLE_LENGTH) {
      problems.push(
        `${lineOffset + index + 1}: entry heading is ${heading.length} characters; keep it under ${MAX_TITLE_LENGTH}`
      );
    }
  });
  for (const finding of lintProse(body) as Finding[]) {
    if (RULES.has(finding.rule)) {
      problems.push(
        `${lineOffset + finding.line}: ${finding.rule}: ${finding.message}`
      );
    }
  }
  return problems;
}

// Rotation copies queued changesets onto the release pages, so the check
// above keeps new pages clean. This one keeps a hand edit to a published
// page, or a rotation that skipped the check, from bringing the old
// problems back.
describe("published release pages", () => {
  it("flags a long entry heading and the prose rules", () => {
    expect(
      releasePageProblems(
        `---\nversion: "1.0.0"\n---\n\n### Patch changes\n\n#### ${"x".repeat(101)}\n\nIt runs 600ms.\n`
      ).map((p) => p.split(":")[0])
    ).toEqual(["7", "9"]);
  });

  const pages = readdirSync(CHANGELOG).filter(
    (name) => name.endsWith(".mdx") && name !== "unreleased.mdx"
  );
  it.each(pages)("%s follows the changelog prose rules", (name) => {
    expect(
      releasePageProblems(readFileSync(join(CHANGELOG, name), "utf8"))
    ).toEqual([]);
  });
});
