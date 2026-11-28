/**
 * Every docs page must be reachable through one of the search dialog's
 * filters (lib/search-tag.ts), except Landing pages, which only route
 * readers elsewhere and show when no filter is set.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import type { ContentType } from "../lib/content-types";
import { docsUrlFromFile } from "../lib/known-paths";
import { SEARCH_FILTERS, searchTag } from "../lib/search-tag";

const CONTENT = resolve(import.meta.dirname, "../content/docs");
const FILTER_VALUES = new Set<string>(SEARCH_FILTERS.map((f) => f.value));
const CONTENT_TYPE = /^contentType:\s*(.+)$/m;

const pages = readdirSync(CONTENT, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".mdx"))
  .flatMap((file) => {
    const url = docsUrlFromFile(file);
    if (!url) {
      return [];
    }
    const source = readFileSync(join(CONTENT, file), "utf8");
    const contentType = source.match(CONTENT_TYPE)?.[1]?.trim() as
      | ContentType
      | undefined;
    return [{ file: relative(CONTENT, join(CONTENT, file)), url, contentType }];
  });

describe("search filters", () => {
  it("cover every page except landing pages", () => {
    const unreachable = pages
      .filter((page) => page.contentType !== "Landing")
      .filter((page) => {
        const slugs = page.url.split("/").filter(Boolean).slice(1);
        return !FILTER_VALUES.has(searchTag(slugs, page.contentType));
      })
      .map((page) => `${page.file} (${page.contentType ?? "no contentType"})`);
    expect(unreachable).toEqual([]);
  });

  it("offer each tag once", () => {
    expect(FILTER_VALUES.size).toBe(SEARCH_FILTERS.length);
  });
});
