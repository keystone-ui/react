/**
 * The prerendered /changelog page. Every release has a "Patch changes"
 * section, and the MDX compiler gives each heading an id from its text, so
 * before the page prefixed them with the release's id the same id appeared
 * up to 25 times and a copied anchor link opened the newest release's
 * section instead of the one it was copied from.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const PAGE = join(import.meta.dirname, "../.next/server/app/changelog.html");
const ID_RE = /\sid="([^"]+)"/g;
const RELEASE_ID_RE = /^v\d/;

describe("/changelog", () => {
  const html = readFileSync(PAGE, "utf8");
  const ids = [...html.matchAll(ID_RE)].map((match) => match[1]);

  it("gives every element a unique id", () => {
    const seen = new Set<string>();
    const repeated = ids.filter((id) => seen.size === seen.add(id).size);
    expect([...new Set(repeated)]).toEqual([]);
  });

  it("prefixes a release's section ids with the release", () => {
    expect(ids).toContain("v1.0.0-beta.31-patch-changes");
    expect(ids.filter((id) => id === "patch-changes")).toEqual([]);
    expect(ids.some((id) => RELEASE_ID_RE.test(id))).toBe(true);
  });
});
