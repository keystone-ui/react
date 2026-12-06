import { Trace } from "@keystoneui/react/trace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import StackTrace01 from "../../docs/demos/blocks/stack-trace-01";
import Terminal01, { CommandRow } from "../../docs/demos/blocks/terminal-01";
import TestResults01 from "../../docs/demos/blocks/test-results-01";
import Tool01 from "../../docs/demos/blocks/tool-01";
import { outsideVitest } from "./real-browser";

/**
 * The AI blocks (tool-01, terminal-01, test-results-01, stack-trace-01) are
 * docs blocks, not keystone components. These stories host the browser
 * checks for what they do on their own: answering an approval by pointer and
 * by keyboard, where focus lands and what is announced, reduced motion, and
 * the rows that start open or closed.
 */
const meta = {
  title: "Blocks/AIBlocks",
  // Axe fails these stories on any violation, not only reports it.
  parameters: { a11y: { test: "error" }, layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type RealUser = typeof import("vitest/browser").userEvent;
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
}

/** Vitest's real (Playwright) input; absent when Storybook runs the play. */
const realUser = () =>
  (globalThis as { __realUserEvent?: RealUser }).__realUserEvent;
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

const frame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0))
  );

/** A role query option, kept out of story-name scans. */
const named = (accessibleName: string | RegExp) => ({ name: accessibleName });

/** Longer than the run's steps (900 ms each), shorter than the test timeout. */
const RUN_TIMEOUT = { timeout: 5000 };

/** The focused element, read without touching the DOM. */
const focused = () => document.activeElement as HTMLElement | null;

// ---------------------------------------------------------------------------
// tool-01: approval
// ---------------------------------------------------------------------------

export const ToolApproveWithPointer: Story = {
  render: () => <Tool01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const question = canvas.getByRole("group", named("Run rm -rf .next?"));
    await expect(question).toHaveAccessibleDescription(
      "Deletes the build cache in this project. The next build creates it again."
    );

    // Deny comes first and Approve, the primary action, last.
    const buttons = within(question).getAllByRole("button");
    await expect(buttons.map((button) => button.textContent)).toEqual([
      "Deny",
      "Approve",
    ]);

    const status = canvas.getByRole("status");
    await expect(status.textContent).toBe("");

    await userEvent.click(
      within(question).getByRole("button", named("Approve"))
    );

    // The question is gone, the decision is announced, and focus is on the
    // call's line instead of the document body.
    await expect(canvas.queryByRole("group", named(/rm -rf/))).toBeNull();
    await expect(status).toHaveTextContent("Approved. Running rm -rf .next.");
    await waitFor(() => expect(focused()?.dataset.slot).toBe("trace-line"));
    await expect(focused()).toHaveTextContent("Running rm -rf .next");
    await expect(focused()?.dataset.status).toBe("running");

    // The command runs, then the rebuild, then the agent replies. The line
    // keeps focus from running to done.
    await canvas.findByText(
      "Cleared the cache and rebuilt. The build passes now.",
      undefined,
      RUN_TIMEOUT
    );
    await expect(focused()).toHaveTextContent("Ran rm -rf .next");
    await expect(focused()?.dataset.status).toBeUndefined();
  },
};

export const ToolDenyWithKeyboard: Story = {
  render: () => <Tool01 />,
  play: async ({ canvasElement }) => {
    if (outsideVitest()) {
      return;
    }
    const user = realUser();
    if (!user) {
      throw new Error("Vitest's real user event is missing");
    }
    const canvas = within(canvasElement);
    const question = canvas.getByRole("group", named("Run rm -rf .next?"));

    // From the command it asks about, Tab reaches Deny first.
    const command = question.querySelector<HTMLElement>(
      "[data-slot='code-block-content']"
    );
    command?.focus();
    await user.keyboard("{Tab}");
    await expect(focused()).toHaveAccessibleName("Deny");
    await user.keyboard("{Enter}");

    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Denied. rm -rf .next did not run."
    );
    await waitFor(() => expect(focused()?.dataset.slot).toBe("trace-line"));
    await expect(focused()).toHaveTextContent("Denied rm -rf .next");
    await expect(
      canvas.getByText(
        "Okay, I left .next in place. The build keeps failing until that cache is cleared."
      )
    ).toBeVisible();
    // Nothing ran.
    await expect(canvas.queryByText(/Running rm -rf/)).toBeNull();
  },
};

export const ToolApproveWithSpace: Story = {
  render: () => <Tool01 />,
  play: async ({ canvasElement }) => {
    if (outsideVitest()) {
      return;
    }
    const user = realUser();
    if (!user) {
      throw new Error("Vitest's real user event is missing");
    }
    const canvas = within(canvasElement);
    const deny = canvas.getByRole("button", named("Deny"));
    deny.focus();
    await user.keyboard("{Tab}");
    await expect(focused()).toHaveAccessibleName("Approve");
    await user.keyboard(" ");

    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Approved. Running rm -rf .next."
    );
    // Check the slot first: the body holds the same text, so the text alone
    // would pass with focus dropped on the body.
    await waitFor(() => expect(focused()?.dataset.slot).toBe("trace-line"));
    await expect(focused()).toHaveTextContent("Running rm -rf .next");
  },
};

export const ToolReducedMotion: Story = {
  render: () => <Tool01 />,
  play: async ({ canvasElement }) => {
    if (outsideVitest()) {
      return;
    }
    const commands = realCommands();
    if (!commands) {
      throw new Error("Vitest's browser commands are missing");
    }
    const canvas = within(canvasElement);

    await commands.emulateReducedMotion(true);
    try {
      await expect(
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ).toBe(true);

      // Approving finishes the run at once: no 900 ms steps.
      await userEvent.click(canvas.getByRole("button", named("Approve")));
      await waitFor(
        () =>
          expect(
            canvas.getByText(
              "Cleared the cache and rebuilt. The build passes now."
            )
          ).toBeVisible(),
        { timeout: 400 }
      );

      // Replay shows the question at once instead of playing the calls.
      await userEvent.click(canvas.getByRole("button", named("Replay")));
      await frame();
      await frame();
      await expect(canvas.getByText("Ran git status --short")).toBeVisible();
      await expect(canvas.queryByText(/^Running /)).toBeNull();
      await expect(
        canvas.getByRole("button", named("Approve"))
      ).toBeInTheDocument();
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
};

export const ToolReplay: Story = {
  render: () => <Tool01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", named("Replay")));

    // The run plays from the first call: running, then done, then the
    // failed build, then the question.
    await expect(
      await canvas.findByText("Running git status --short")
    ).toBeVisible();
    await expect(canvas.queryByRole("button", named("Approve"))).toBeNull();
    await canvas.findByText("Failed to run pnpm build", undefined, RUN_TIMEOUT);
    await canvas.findByRole("button", named("Approve"), RUN_TIMEOUT);
  },
};

// ---------------------------------------------------------------------------
// terminal-01
// ---------------------------------------------------------------------------

/** An escape code, or its printable tail if the ESC itself was dropped. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: ESC starts every ANSI sequence
const ESCAPE_CODE = /\u001b|\[\d+(;\d+)*m/;

export const TerminalOutput: Story = {
  render: () => <Terminal01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const passed = canvas.getByRole("button", named("Ran pnpm test"));
    const failed = canvas.getByRole(
      "button",
      named("pnpm lint exited with code 1")
    );

    // A command that exited with 0 is closed; the one that failed is open.
    await expect(passed).toHaveAttribute("aria-expanded", "false");
    await expect(failed).toHaveAttribute("aria-expanded", "true");

    // The output never shows its escape codes, before or after Shiki loads,
    // and the colors arrive as the theme's ANSI slots.
    const output = failed
      .closest("[data-slot='trace-collapsible']")
      ?.querySelector<HTMLElement>("[data-slot='code-block-content']");
    await expect(output?.textContent).toContain("✖ 2 problems");
    await expect(output?.textContent).not.toMatch(ESCAPE_CODE);
    await waitFor(() =>
      expect(
        output?.querySelector("span[style*='--ks-code-ansi-red']")
      ).not.toBeNull()
    );
    await expect(output?.textContent).not.toMatch(ESCAPE_CODE);

    // The row closes and opens from the keyboard.
    failed.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(failed).toHaveAttribute("aria-expanded", "false")
    );
    await userEvent.keyboard(" ");
    await waitFor(() =>
      expect(failed).toHaveAttribute("aria-expanded", "true")
    );
  },
};

export const TerminalStreaming: Story = {
  render: () => <Terminal01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", named("Replay")));

    // While it runs, the row opens on the first line of output.
    const running = await canvas.findByRole(
      "button",
      named("Running pnpm test")
    );
    await waitFor(() =>
      expect(running).toHaveAttribute("aria-expanded", "true")
    );
    // Once it exits with 0, it closes again.
    const passed = await canvas.findByRole(
      "button",
      named("Ran pnpm test"),
      RUN_TIMEOUT
    );
    await expect(passed).toHaveAttribute("aria-expanded", "false");
    const failed = await canvas.findByRole(
      "button",
      named("pnpm lint exited with code 1"),
      RUN_TIMEOUT
    );
    await expect(failed).toHaveAttribute("aria-expanded", "true");
  },
};

const STREAMED: ComponentProps<typeof CommandRow>["command"] = {
  command: "pnpm test",
  exitCode: 0,
  id: "streamed",
  output: ["RUN  v3.2.4", "✓ src/cart.test.ts (8 tests) 12ms"],
};

/** One running command whose lines arrive when "Next line" is pressed. */
function StreamedRow() {
  const [revealed, setRevealed] = useState(0);
  return (
    <div className="flex max-w-lg flex-col gap-4 p-6">
      <button
        className="self-start"
        onClick={() => setRevealed(revealed + 1)}
        type="button"
      >
        Next line
      </button>
      <Trace>
        <CommandRow command={STREAMED} revealed={revealed} running />
      </Trace>
    </div>
  );
}

/**
 * A running command is a collapsible row before its first line arrives, so
 * the line only opens the panel below it: the row and its title stay put.
 * It used to be a plain line that turned into a row with a chevron.
 */
export const TerminalRowBeforeOutput: Story = {
  render: () => <StreamedRow />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole("button", named("Running pnpm test"));
    await expect(row).toHaveAttribute("aria-expanded", "false");
    const title = row.querySelector<HTMLElement>('[data-slot="trace-title"]');
    const before = title?.getBoundingClientRect();

    await userEvent.click(canvas.getByRole("button", named("Next line")));
    await waitFor(() => expect(row).toHaveAttribute("aria-expanded", "true"));
    // The same row, not a new one, with its title where it was.
    await expect(canvas.getByRole("button", named("Running pnpm test"))).toBe(
      row
    );
    const after = title?.getBoundingClientRect();
    await expect(after?.left).toBe(before?.left);
    await expect(after?.top).toBe(before?.top);
    await expect(after?.width).toBe(before?.width);
  },
};

// ---------------------------------------------------------------------------
// test-results-01
// ---------------------------------------------------------------------------

export const TestResultsFailures: Story = {
  render: () => <TestResults01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summary = canvas.getByRole(
      "button",
      named(/Ran 8 tests, 6 passed, 1 failed, 1 skipped/)
    );
    await expect(summary).toHaveAttribute("aria-expanded", "true");

    // Only the suite with a failure starts open.
    await expect(
      canvas.getByRole("button", named(/src\/payment\.test\.ts/))
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      canvas.getByRole("button", named(/src\/cart\.test\.ts/))
    ).toHaveAttribute("aria-expanded", "false");

    // The failure opens on the assertion and the failing line, numbered
    // from the file and highlighted.
    await expect(
      canvas.getByRole("button", named("Failed retries a declined card"))
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      canvas.getByText(
        "AssertionError: expected 1 to be 2 // Object.is equality"
      )
    ).toBeVisible();
    const failing = canvasElement.querySelector<HTMLElement>(
      "[data-slot='code-block-line'][data-line='58']"
    );
    await expect(failing).toHaveAttribute("data-highlighted", "true");
    await expect(failing).toHaveTextContent(
      "expect(gateway.attempts).toBe(2);"
    );

    // A test's result is in its name, not only its icon.
    await expect(
      canvas.getByText("Skipped refunds a partial payment")
    ).toBeInTheDocument();
  },
};

// ---------------------------------------------------------------------------
// stack-trace-01
// ---------------------------------------------------------------------------

export const StackTraceFrames: Story = {
  render: () => <StackTrace01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", named(/Failed to run pnpm prisma db seed/))
    ).toHaveAttribute("aria-expanded", "true");

    // The frame that threw is open, marked in its title, and highlights its
    // line; the caller is closed.
    const threw = canvas.getByRole("button", named(/Threw in seedUsers/));
    await expect(threw).toHaveAttribute("aria-expanded", "true");
    await expect(threw).toHaveTextContent("prisma/seed.ts:27:31");
    await expect(
      threw.querySelector("[data-slot='trace-line']")
    ).toHaveAttribute("data-status", "error");
    const line = canvasElement.querySelector<HTMLElement>(
      "[data-slot='code-block-line'][data-line='27']"
    );
    await expect(line).toHaveAttribute("data-highlighted", "true");
    await expect(line).toHaveTextContent("email: fixture.profile.email,");
    const caller = canvas.getByRole("button", named(/Called from main/));
    await expect(caller).toHaveAttribute("aria-expanded", "false");

    // The framework frames fold into one row, opened from the keyboard.
    const framework = canvas.getByRole("button", named("4 framework frames"));
    await expect(framework).toHaveAttribute("aria-expanded", "false");
    framework.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(framework).toHaveAttribute("aria-expanded", "true")
    );
    await waitFor(() =>
      expect(
        canvas.getByText(/node_modules\/tsx\/dist\/register\.cjs/)
      ).toBeVisible()
    );
  },
};
