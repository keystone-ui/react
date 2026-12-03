import { Trace } from "@keystoneui/react/trace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import TraceDefault from "../../docs/demos/trace/default";
import TraceDrawer from "../../docs/demos/trace/drawer";
import TraceNested from "../../docs/demos/trace/nested";
import TraceToolCall from "../../docs/demos/trace/tool-call";

const meta = {
  title: "Components/Trace",
  component: Trace,
  parameters: {
    docs: {
      description: {
        component: `
The steps an agent takes while it works: tool calls, searches, file edits,
subagents and sources. Each row is a \`TraceLine\`; wrap it in a link, a
\`TraceCollapsibleTrigger\` or a Modal, Drawer or Popover trigger to make it
do something.

\`\`\`tsx
import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";

<Trace>
  <TraceLine status="running">
    <TraceIcon><LoaderCircle className="animate-spin" /></TraceIcon>
    <TraceTitle>Running pnpm build</TraceTitle>
  </TraceLine>
</Trace>
\`\`\`
`,
      },
    },
  },
} satisfies Meta<typeof Trace>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The custom browser commands registered in vitest.config.ts. */
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
  pointerMoveOffscreen: () => Promise<void>;
}

/** Vitest's browser commands; absent when Storybook itself runs the play. */
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

/** A role query option, kept out of story-name scans. */
const named = (accessibleName: string | RegExp) => ({ name: accessibleName });

const lines = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-slot="trace-line"]'));

type RealUser = typeof import("vitest/browser").userEvent;

/** Vitest's real (Playwright) input, for real `:hover`; absent in Storybook. */
const realUser = () =>
  (globalThis as { __realUserEvent?: RealUser }).__realUserEvent;

/** The computed colour of a Tailwind text utility, read from a probe. */
const colorOf = (utility: string) => {
  const probe = document.createElement("span");
  probe.className = utility;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
};

const lineIn = (row: HTMLElement) =>
  row.querySelector('[data-slot="trace-line"]') as HTMLElement;

const titleOf = (line: HTMLElement) =>
  line.querySelector('[data-slot="trace-title"]') as HTMLElement;

const triggerNamed = (root: HTMLElement, name: RegExp) =>
  within(root).getByRole("button", { name });

/**
 * Steps of an agent run: done, failed, running and not started. The status
 * lands on `data-status` (none for done), every icon slot is hidden from
 * assistive tech, and only the running title shimmers. Under reduced motion
 * the shimmer is frozen.
 */
export const Default: Story = {
  render: () => <TraceDefault />,
  play: async ({ canvasElement }) => {
    const [done, failed, running, pending] = lines(canvasElement);

    await expect(done).not.toHaveAttribute("data-status");
    await expect(failed).toHaveAttribute("data-status", "error");
    await expect(running).toHaveAttribute("data-status", "running");
    await expect(pending).toHaveAttribute("data-status", "pending");

    const icons = Array.from(
      canvasElement.querySelectorAll('[data-slot="trace-icon"]')
    );
    await expect(icons).toHaveLength(4);
    await expect(icons.map((icon) => icon.getAttribute("aria-hidden"))).toEqual(
      ["true", "true", "true", "true"]
    );

    // A failed line paints in the destructive colour, a done line does not.
    await expect(getComputedStyle(failed).color).not.toBe(
      getComputedStyle(done).color
    );

    const animation = (line: HTMLElement) => getComputedStyle(titleOf(line));
    await expect(animation(running).animationName).toBe("ks-shimmer-sweep");
    await expect(
      [done, failed, pending].map((line) => animation(line).animationName)
    ).toEqual(["none", "none", "none"]);
    const runningSeconds = Number.parseFloat(
      animation(running).animationDuration
    );
    await expect(runningSeconds).toBeGreaterThan(0.5);

    const commands = realCommands();
    if (!commands) {
      return;
    }
    await commands.emulateReducedMotion(true);
    try {
      await expect(
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ).toBe(true);
      // The duration tokens drop to 0.01ms, so the sweep is frozen.
      await expect(
        Number.parseFloat(animation(running).animationDuration)
      ).toBeLessThan(0.01);
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
};

/**
 * A tool call that expands to its output in a CodeBlock. The trigger is a
 * real button: Enter and Space toggle it, and `aria-expanded` follows.
 */
export const ToolCall: Story = {
  render: () => <TraceToolCall />,
  play: async ({ canvasElement }) => {
    const ran = triggerNamed(canvasElement, /^Ran pnpm --version/);
    const failed = triggerNamed(canvasElement, /^Failed to run pnpm install/);

    await expect(ran).toHaveAttribute("aria-expanded", "true");
    await expect(failed).toHaveAttribute("aria-expanded", "false");
    await expect(failed).toHaveAttribute(
      "data-slot",
      "trace-collapsible-trigger"
    );

    const panelOf = (trigger: HTMLElement) =>
      trigger
        .closest('[data-slot="trace-collapsible"]')
        ?.querySelector(
          '[data-slot="trace-collapsible-content"]'
        ) as HTMLElement;

    // Closed panels stay mounted but hidden.
    await expect(panelOf(failed)).not.toBeVisible();

    failed.focus();
    await userEvent.keyboard("{Enter}");
    await expect(failed).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => expect(panelOf(failed)).toBeVisible());
    await expect(
      within(panelOf(failed)).getByText(/ERR_PNPM_OUTDATED_LOCKFILE/)
    ).toBeVisible();

    await userEvent.keyboard(" ");
    await expect(failed).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(panelOf(failed)).not.toBeVisible());

    // The failed row's trigger, and so its chevron, paints destructive.
    await expect(getComputedStyle(failed).color).not.toBe(
      getComputedStyle(ran).color
    );

    const user = realUser();
    if (!user) {
      return;
    }
    // Hover lifts a done row to the foreground; a failed row stays
    // destructive.
    const foreground = colorOf("text-foreground");
    const destructive = colorOf("text-destructive");
    // The real mouse stays where the last story left it, which can be over
    // this row; park it outside the viewport before checking the rest state.
    await realCommands()?.pointerMoveOffscreen();
    await waitFor(() =>
      expect(getComputedStyle(lineIn(ran)).color).not.toBe(foreground)
    );
    await user.hover(ran);
    await waitFor(() =>
      expect(getComputedStyle(lineIn(ran)).color).toBe(foreground)
    );
    await user.hover(failed);
    await waitFor(() =>
      expect(getComputedStyle(lineIn(ran)).color).not.toBe(foreground)
    );
    await expect(getComputedStyle(lineIn(failed)).color).toBe(destructive);
    await expect(getComputedStyle(failed).color).toBe(destructive);
  },
};

/**
 * A subagent row that expands into its own Trace, and a sources row whose
 * detail is a Trace of links. Closing the outer row keeps the inner row's
 * open state, because the detail stays mounted.
 */
export const Nested: Story = {
  render: () => <TraceNested />,
  play: async ({ canvasElement }) => {
    const outer = triggerNamed(canvasElement, /^Explored the CI failure/);
    const inner = triggerNamed(canvasElement, /^Ran git diff/);

    await expect(outer).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(inner);
    await expect(inner).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(outer);
    await expect(outer).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(outer);
    await expect(outer).toHaveAttribute("aria-expanded", "true");
    await expect(inner).toHaveAttribute("aria-expanded", "true");

    const sources = triggerNamed(canvasElement, /^Used 2 sources/);
    await userEvent.click(sources);
    const links = within(canvasElement).getAllByRole("link");
    await expect(links).toHaveLength(2);
    const [first, second] = links;
    await expect(first).toHaveAttribute("target", "_blank");
    await expect(first).toHaveAccessibleName(/\(opens in a new tab\)$/);
    await expect(second).toHaveAttribute("target", "_blank");
    await expect(second).toHaveAccessibleName(/\(opens in a new tab\)$/);

    const user = realUser();
    if (!user) {
      return;
    }
    // A link wrapping a line is a row: hover lifts its line to the foreground.
    const foreground = colorOf("text-foreground");
    await realCommands()?.pointerMoveOffscreen();
    await waitFor(() =>
      expect(getComputedStyle(lineIn(first)).color).not.toBe(foreground)
    );
    await user.hover(first);
    await waitFor(() =>
      expect(getComputedStyle(lineIn(first)).color).toBe(foreground)
    );
  },
};

/** A row that opens a Drawer. The Drawer owns Escape and focus return. */
export const Drawer: Story = {
  render: () => <TraceDrawer />,
  play: async ({ canvasElement }) => {
    const row = triggerNamed(canvasElement, /^Edited package\.json/);
    await expect(row.closest('[data-slot="trace"]')).not.toBeNull();

    await userEvent.click(row);
    const body = within(document.body);
    const dialog = await body.findByRole("dialog");
    await expect(
      within(dialog).getByRole("heading", named("Edited package.json"))
    ).toBeVisible();

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(body.queryByRole("dialog")).not.toBeInTheDocument()
    );
    await waitFor(() => expect(row).toHaveFocus());
  },
};
