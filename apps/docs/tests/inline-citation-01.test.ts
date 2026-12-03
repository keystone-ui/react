/**
 * inline-citation-01 puts its chips inside the reply's paragraphs, so the
 * chip and everything it renders on the server must be phrasing content. A
 * block element inside a `<p>` makes the HTML parser close the paragraph
 * early, and the hydrating client then finds a different tree from the one
 * it rendered (AGENTS.md, "Phrasing roots for inline values").
 *
 * Citation URLs come from model output, so a chip links its source only
 * when the URL is http or https. React 19 rewrites only `javascript:` URLs;
 * a `data:` URL would render as a working link, which is why the second
 * suite checks every href rather than looking for one bad value.
 */

import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import InlineCitation01 from "@/demos/blocks/inline-citation-01";

const PARAGRAPH = /<p\b[^>]*>([\s\S]*?)<\/p>/g;
const TRIGGER = 'data-slot="hover-card-trigger"';
const ANCHOR = /<a\b[^>]*>/g;
const HTTPS_HREF = /href="https:\/\/[^"]+"/;
const ANY_HREF = /\shref="([^"]*)"/g;
const BUTTON_TRIGGER = /<button\b[^>]*data-slot="hover-card-trigger"[^>]*>/g;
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

describe("inline-citation-01 with untrusted URLs", () => {
  const html = renderToString(
    createElement(InlineCitation01, {
      citations: [
        {
          snippet: "A page served from a data URL.",
          title: "Injected page",
          url: "data:text/html,x",
        },
        {
          snippet: "A script URL.",
          title: "Script link",
          url: "javascript:alert(1)",
        },
        {
          snippet: "A web page.",
          title: "Web page",
          url: "https://docs.example.com/page",
        },
      ],
    })
  );
  const paragraphs = [...html.matchAll(PARAGRAPH)].map((match) => match[1]);

  it("links only the https source", () => {
    expect([...html.matchAll(ANCHOR)]).toHaveLength(1);
    expect([...html.matchAll(ANY_HREF)].map((match) => match[1])).toEqual([
      "https://docs.example.com/page",
    ]);
  });

  it("renders the other chips as buttons, still inside the paragraphs", () => {
    expect([...html.matchAll(BUTTON_TRIGGER)]).toHaveLength(2);
    const chips = paragraphs
      .map((inner) => inner.split(TRIGGER).length - 1)
      .reduce((sum, count) => sum + count, 0);
    expect(chips).toBe(3);
    expect(paragraphs.filter((inner) => NOT_PHRASING.test(inner))).toEqual([]);
  });

  it("does not promise a new tab for a chip that is not a link", () => {
    expect(html.split("(opens in a new tab)")).toHaveLength(2);
  });
});
