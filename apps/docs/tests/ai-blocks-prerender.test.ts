/**
 * The AI blocks prerender their finished state: the docs page and a server
 * render show the run as it ends, and only Replay plays it. A block that
 * prerendered its first step instead grew on load, and under reduced motion
 * swapped to the final state after hydration, so the page jumped either way.
 * Replay sits above the turn, so the run growing below never moves it.
 *
 * On the server Shiki has not loaded, so `useHighlightedCode` returns the
 * plain lines, and for terminal output those still carry their ANSI escape
 * codes. terminal-01 strips them from the plain lines; without that, the
 * prerendered page shows `[32m✓[39m` until the highlighter loads.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ChainOfThought01 from "@/demos/blocks/chain-of-thought-01";
import Plan01 from "@/demos/blocks/plan-01";
import Queue01 from "@/demos/blocks/queue-01";
import Reasoning01 from "@/demos/blocks/reasoning-01";
import StackTrace01 from "@/demos/blocks/stack-trace-01";
import Subagent01 from "@/demos/blocks/subagent-01";
import Task01 from "@/demos/blocks/task-01";
import Terminal01 from "@/demos/blocks/terminal-01";
import TestResults01 from "@/demos/blocks/test-results-01";
import Tool01 from "@/demos/blocks/tool-01";

/** An escape code, or its printable tail if the ESC itself was dropped. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: ESC starts every ANSI sequence
const ESCAPE_CODE = /\u001b|\[\d+(;\d+)*m/;
/** Deny before Approve: the primary action is last. */
const FOOTER_ORDER = />Deny<.*>Approve</s;
/** The Replay button's opening tag, through to its label. */
const REPLAY_BUTTON = /<button[^>]*>(?:(?!<\/button>).)*Replay/s;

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

  /** Each thinking and planning block, with its status once the run ends. */
  const PLANNING_BLOCKS = [
    ["reasoning-01", Reasoning01, "Thought for 12 seconds"],
    ["chain-of-thought-01", ChainOfThought01, "Researched in 4 steps"],
    ["plan-01", Plan01, "Plan done, 5 of 5 steps"],
    ["task-01", Task01, "Finished 2 tasks"],
    ["queue-01", Queue01, "All 5 todos completed"],
    [
      "subagent-01",
      Subagent01,
      "Done: ran the research agent and edited 1 file",
    ],
  ] as const;

  it.each(PLANNING_BLOCKS)(
    "renders %s finished, with Replay hidden by CSS under reduced motion",
    (_name, block, status) => {
      const html = render(block);
      expect(html).toContain(`role="status">${status}</p>`);
      expect(html).not.toContain('data-status="running"');
      // Under reduced motion the run shows finished at once, so Replay has
      // nothing to play. CSS hides it before the first paint; leaving it out
      // of the client render instead removed it after hydration and pulled
      // the turn up.
      expect(html.match(REPLAY_BUTTON)?.[0]).toContain("motion-reduce:hidden");
    }
  );

  const REPLAY_BLOCKS: [string, () => React.ReactNode][] = [
    ...PLANNING_BLOCKS.map(([name, block]): [string, () => React.ReactNode] => [
      name,
      block,
    ]),
    ["terminal-01", Terminal01],
    ["stack-trace-01", StackTrace01],
    ["tool-01", Tool01],
    ["test-results-01", TestResults01],
  ];

  it.each(REPLAY_BLOCKS)(
    "puts %s's Replay above the turn it plays",
    (_name, block) => {
      const html = render(block);
      const replay = html.indexOf("Replay</button>");
      expect(replay).toBeGreaterThan(-1);
      expect(replay).toBeLessThan(html.indexOf('data-slot="message"'));
    }
  );
});
