/**
 * chain-of-thought-01 lists the pages a research step found. Those URLs come
 * from what the agent found, so a result links its page only when the URL is
 * http or https. React 19 rewrites only `javascript:` URLs; a `data:` URL
 * would render as a working link, which is why this counts every anchor and
 * checks every href rather than looking for one bad value.
 */

import { Globe } from "lucide-react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChainOfThought } from "@/demos/blocks/chain-of-thought-01";

const ANCHOR = /<a\b[^>]*>/g;
const ANY_HREF = /\shref="([^"]*)"/g;

describe("chain-of-thought-01 with untrusted URLs", () => {
  // `running` opens the summary and `defaultOpen` the step, so the links
  // render on the server.
  const html = renderToString(
    createElement(ChainOfThought, {
      running: true,
      steps: [
        {
          defaultOpen: true,
          icon: Globe,
          id: "search",
          result: {
            type: "links",
            links: [
              { href: "https://docs.example.com/page", title: "Web page" },
              { href: "data:text/html,x", title: "Injected page" },
              { href: "javascript:alert(1)", title: "Script link" },
              { href: "not a url", title: "Unparseable" },
            ],
          },
          status: "done",
          title: "Searched the web",
        },
      ],
    })
  );

  it("links only the https result", () => {
    expect([...html.matchAll(ANCHOR)]).toHaveLength(1);
    const hrefs = [...html.matchAll(ANY_HREF)].map((match) => match[1]);
    expect(hrefs).toEqual(["https://docs.example.com/page"]);
  });

  it("still shows every result's title", () => {
    for (const title of [
      "Web page",
      "Injected page",
      "Script link",
      "Unparseable",
    ]) {
      expect(html).toContain(title);
    }
  });

  it("says only the linked result opens in a new tab", () => {
    expect(html.split("(opens in a new tab)")).toHaveLength(2);
  });
});
