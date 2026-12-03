/**
 * inline-citation-01 puts its chips inside the reply's paragraphs, so the
 * chip and everything it renders on the server must be phrasing content. A
 * block element inside a `<p>` makes the HTML parser close the paragraph
 * early, and the hydrating client then finds a different tree from the one
 * it rendered (AGENTS.md, "Phrasing roots for inline values").
 */

import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import InlineCitation01 from "@/demos/blocks/inline-citation-01";

const PARAGRAPH = /<p\b[^>]*>([\s\S]*?)<\/p>/g;
const TRIGGER = 'data-slot="hover-card-trigger"';
const ANCHOR = /<a\b[^>]*>/g;
const HTTPS_HREF = /href="https:\/\/[^"]+"/;
/** Elements that are not phrasing content, so they may not sit in a `<p>`. */
const NOT_PHRASING =
  /<(?:address|article|aside|blockquote|details|dialog|div|dl|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|menu|nav|ol|p|pre|section|table|ul)\b/;

describe("inline-citation-01", () => {
  const html = renderToString(createElement(InlineCitation01));
  const paragraphs = [...html.matchAll(PARAGRAPH)].map((match) => match[1]);

  it("renders all three chips inside the reply's paragraphs", () => {
    const chips = paragraphs
      .map((inner) => inner.split(TRIGGER).length - 1)
      .reduce((sum, count) => sum + count, 0);
    expect(chips).toBe(3);
  });

  it("renders each chip as a link to its source", () => {
    const anchors = [...html.matchAll(ANCHOR)]
      .map((match) => match[0])
      .filter((tag) => tag.includes(TRIGGER));
    expect(anchors).toHaveLength(3);
    for (const tag of anchors) {
      expect(tag).toMatch(HTTPS_HREF);
      expect(tag).toContain('target="_blank"');
    }
  });

  it("puts only phrasing content inside a paragraph", () => {
    const offenders = paragraphs.filter((inner) => NOT_PHRASING.test(inner));
    expect(offenders).toEqual([]);
  });
});
