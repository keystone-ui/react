/**
 * The AI blocks prerender their finished state: the docs page and a server
 * render show the run as it ends, and only Replay plays it. On the server
 * Shiki has not loaded, so `useHighlightedCode` returns the plain lines, and
 * for terminal output those still carry their ANSI escape codes. terminal-01
 * strips them from the plain lines; without that, the prerendered page shows
 * `[32m✓[39m` until the highlighter loads.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import StackTrace01 from "@/demos/blocks/stack-trace-01";
import Terminal01 from "@/demos/blocks/terminal-01";
import TestResults01 from "@/demos/blocks/test-results-01";
import Tool01 from "@/demos/blocks/tool-01";

/** An escape code, or its printable tail if the ESC itself was dropped. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: ESC starts every ANSI sequence
const ESCAPE_CODE = /\u001b|\[\d+(;\d+)*m/;
/** Deny before Approve: the primary action is last. */
const FOOTER_ORDER = />Deny<.*>Approve</s;

const render = (block: () => React.ReactNode) =>
  renderToStaticMarkup(createElement(block));

describe("AI blocks prerender", () => {
  it("renders terminal output without its escape codes", () => {
    const html = render(Terminal01);
    expect(html).toContain("✖ 2 problems (1 error, 1 warning)");
    expect(html).toContain("pnpm lint exited with code 1");
    expect(html).not.toMatch(ESCAPE_CODE);
  });

  it("renders tool-01 at the question, with nothing running", () => {
    const html = render(Tool01);
    expect(html).toContain("Failed to run pnpm build");
    expect(html).toContain('role="group"');
    expect(html).toMatch(FOOTER_ORDER);
    expect(html).not.toContain('data-status="running"');
  });

  it("renders the finished test run and stack trace", () => {
    const results = render(TestResults01);
    expect(results).toContain("Ran 8 tests, 6 passed, 1 failed, 1 skipped");
    expect(results).not.toContain('data-status="running"');

    const trace = render(StackTrace01);
    expect(trace).toContain("Threw in seedUsers");
    expect(trace).toContain("4 framework frames");
    expect(trace).not.toContain('data-status="running"');
  });
});
