import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import ChainOfThought01 from "../../docs/demos/blocks/chain-of-thought-01";
import Plan01 from "../../docs/demos/blocks/plan-01";
import Queue01 from "../../docs/demos/blocks/queue-01";
import Reasoning01 from "../../docs/demos/blocks/reasoning-01";
import Subagent01 from "../../docs/demos/blocks/subagent-01";
import Task01 from "../../docs/demos/blocks/task-01";

/**
 * The thinking and planning AI blocks (reasoning-01, chain-of-thought-01,
 * plan-01, task-01, queue-01, subagent-01) are not keystone components: they
 * live with the docs as blocks, built on Trace. Each loads finished, so its
 * first paint matches the server's, and Replay plays a fixed run on a local
 * timer. These stories host the browser checks the docs cannot: the running
 * state and its one polite status, expand and collapse by keyboard, and the
 * final state at once under reduced motion.
 */
const meta = {
  title: "Blocks/AgentPlanning",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The custom browser commands registered in vitest.config.ts. */
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
}

/** Vitest's browser commands; absent when Storybook itself runs the play. */
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

/** A role query option, kept out of story-name scans. */
const named = (accessibleName: string | RegExp) => ({ name: accessibleName });

const lineIn = (trigger: HTMLElement) =>
  trigger.querySelector('[data-slot="trace-line"]') as HTMLElement;

const panelOf = (trigger: HTMLElement) =>
  trigger
    .closest('[data-slot="trace-collapsible"]')
    ?.querySelector('[data-slot="trace-collapsible-content"]') as HTMLElement;

const running = (root: HTMLElement) =>
  root.querySelectorAll('[data-slot="trace-line"][data-status="running"]');

/** Enter opens a closed row and Space closes it again, by keyboard only. */
async function toggleByKeyboard(
  trigger: HTMLElement,
  inside: RegExp,
  whileOpen?: (panel: HTMLElement) => Promise<void>
) {
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const panel = panelOf(trigger);
  await waitFor(() => expect(panel).toBeVisible());
  await expect(within(panel).getByText(inside)).toBeVisible();
  await whileOpen?.(panel);
  trigger.focus();
  await userEvent.keyboard(" ");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await waitFor(() => expect(panel).not.toBeVisible());
}

/**
 * Runs `check` with the reader's reduced-motion preference on, and turns it
 * off again whatever happens. Resolves false outside Vitest, where there is
 * no way to set the preference.
 */
async function withReducedMotion(check: () => Promise<void>) {
  const commands = realCommands();
  if (!commands) {
    return false;
  }
  await commands.emulateReducedMotion(true);
  try {
    await expect(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ).toBe(true);
    await check();
  } finally {
    await commands.emulateReducedMotion(false);
  }
  return true;
}

/** What each block's status says once its run is over. */
const FINAL_STATUS = {
  reasoning: "Thought for 12 seconds",
  chainOfThought: "Researched in 4 steps",
  plan: "Plan done, 5 of 5 steps",
  task: "Finished 2 tasks",
  queue: "All 5 todos completed",
  subagent: "Done: ran the research agent and edited 1 file",
};

/**
 * The final state under reduced motion: no running row, the done status, and
 * nothing to replay, because CSS hides Replay.
 */
async function expectFinal(root: HTMLElement, status: string) {
  const canvas = within(root);
  await waitFor(() =>
    expect(canvas.getByRole("status")).toHaveTextContent(status)
  );
  await expect(running(root)).toHaveLength(0);
  await expect(
    canvas.queryByRole("button", named("Replay"))
  ).not.toBeInTheDocument();
}

/**
 * Mounted with motion allowed, the block shows its finished run at once, the
 * same as the server rendered it, with Replay above it.
 */
async function expectLoadedFinished(root: HTMLElement, status: string) {
  const canvas = within(root);
  await expect(canvas.getByRole("status")).toHaveTextContent(status);
  await expect(running(root)).toHaveLength(0);
  await expect(canvas.getByRole("button", named("Replay"))).toBeVisible();
}

/**
 * Presses Replay, which remounts the turn playing from its first step, and
 * returns the new turn's status. Replay itself stays put above the turn.
 */
async function replay(root: HTMLElement) {
  const canvas = within(root);
  const button = await canvas.findByRole("button", named("Replay"));
  const top = button.getBoundingClientRect().top;
  await userEvent.click(button);
  await expect(button.getBoundingClientRect().top).toBe(top);
  return canvas.getByRole("status");
}

/**
 * The block loads finished; Replay plays the run. While the model thinks, the
 * row reads "Thinking", shimmers and is open, and the status says "Thinking"
 * once. Closing it while it runs keeps it closed: the reader's choice wins
 * over the running state. Under reduced motion the block jumps to the final
 * state: "Thought for 12 seconds", closed, the answer shown and nothing left
 * to replay.
 */
export const Reasoning: Story = {
  render: () => <Reasoning01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectLoadedFinished(canvasElement, FINAL_STATUS.reasoning);
    const status = await replay(canvasElement);
    await expect(status).toHaveTextContent(/^Thinking$/);

    const thinking = await canvas.findByRole("button", named(/^Thinking$/));
    await expect(lineIn(thinking)).toHaveAttribute("data-status", "running");
    await expect(thinking).toHaveAttribute("aria-expanded", "true");

    thinking.focus();
    await userEvent.keyboard("{Enter}");
    await expect(thinking).toHaveAttribute("aria-expanded", "false");
    // More words arrive, and the row stays closed.
    const words = panelOf(thinking).textContent?.length ?? 0;
    await waitFor(() =>
      expect(panelOf(thinking).textContent?.length ?? 0).toBeGreaterThan(words)
    );
    await expect(thinking).toHaveAttribute("aria-expanded", "false");
    // The status did not follow the words.
    await expect(status).toHaveTextContent(/^Thinking$/);

    const ran = await withReducedMotion(async () => {
      await expectFinal(canvasElement, FINAL_STATUS.reasoning);
      const thought = canvas.getByRole(
        "button",
        named("Thought for 12 seconds")
      );
      await expect(
        canvas.getByText(/^Image optimization is the bottleneck/)
      ).toBeVisible();
      await toggleByKeyboard(thought, /the cache never hits/);
    });
    if (!ran) {
      return;
    }

    // With motion allowed again, Replay shows and plays the run from the
    // start. The preference reaches React through a media-query listener.
    await expect(await replay(canvasElement)).toHaveTextContent(/^Thinking$/);
    await expect(
      canvas.queryByText(/^Image optimization is the bottleneck/)
    ).not.toBeInTheDocument();
  },
};

/**
 * The summary reads "Researching" and is open while the agent works, and the
 * status names the step in progress. In the final state the summary reads
 * "Researched in 4 steps" and is closed; by keyboard it opens to the steps,
 * the build log step starts open, and a step opens to its own result.
 */
export const ChainOfThought: Story = {
  render: () => <ChainOfThought01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectLoadedFinished(canvasElement, FINAL_STATUS.chainOfThought);
    const status = await replay(canvasElement);
    await expect(status).toHaveTextContent(
      /^Reading the build log for dpl_8Kx2$/
    );
    const researching = canvas.getByRole("button", named(/^Researching$/));
    await expect(researching).toHaveAttribute("aria-expanded", "true");
    await expect(lineIn(researching)).toHaveAttribute("data-status", "running");
    // The step in progress runs too, and has nothing to open yet.
    const step = within(panelOf(researching)).getByText(
      /^Reading the build log for dpl_8Kx2$/
    );
    await expect(step.closest('[data-slot="trace-line"]')).toHaveAttribute(
      "data-status",
      "running"
    );
    await expect(step.closest("button")).toBeNull();

    await withReducedMotion(async () => {
      await expectFinal(canvasElement, FINAL_STATUS.chainOfThought);
      const summary = canvas.getByRole(
        "button",
        named("Researched in 4 steps")
      );
      await expect(summary).toHaveAttribute("aria-expanded", "false");

      summary.focus();
      await userEvent.keyboard("{Enter}");
      await expect(summary).toHaveAttribute("aria-expanded", "true");
      await waitFor(() => expect(panelOf(summary)).toBeVisible());
      await expect(
        canvas.getByRole("button", named("Read the build log for dpl_8Kx2"))
      ).toHaveAttribute("aria-expanded", "true");
      await toggleByKeyboard(
        canvas.getByRole("button", named("Searched the code for cacheKey")),
        /^scripts\/optimize-images\.ts$/
      );
      await toggleByKeyboard(
        canvas.getByRole(
          "button",
          named("Searched the web for next.js image cache key")
        ),
        /^Image component \| nextjs\.org/,
        async (panel) => {
          const links = within(panel).getAllByRole("link");
          await expect(links).toHaveLength(2);
          const [first, second] = links;
          await expect(first).toHaveAttribute("target", "_blank");
          await expect(first).toHaveAccessibleName(/\(opens in a new tab\)$/);
          await expect(second).toHaveAttribute("target", "_blank");
          await expect(second).toHaveAccessibleName(/\(opens in a new tab\)$/);
        }
      );

      summary.focus();
      await userEvent.keyboard(" ");
      await expect(summary).toHaveAttribute("aria-expanded", "false");
    });
  },
};

/**
 * Every step shows from the start: the first runs and the rest are pending,
 * the plan reads "0 of 5 done" and its progress bar says so. In the final
 * state every step is done, the bar is full, and the plan, open by default,
 * closes and opens again by keyboard.
 */
export const Plan: Story = {
  render: () => <Plan01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectLoadedFinished(canvasElement, FINAL_STATUS.plan);
    const status = await replay(canvasElement);
    await expect(status).toHaveTextContent(
      /^Step 1 of 5: Install @base-ui\/react$/
    );
    const plan = canvas.getByRole(
      "button",
      named(/^Plan: migrate the dialogs to Base UI/)
    );
    await expect(plan).toHaveAttribute("aria-expanded", "true");
    await expect(lineIn(plan)).toHaveAttribute("data-status", "running");

    const panel = panelOf(plan);
    const statuses = () =>
      Array.from(
        panel.querySelectorAll('[data-slot="trace"] [data-slot="trace-line"]')
      ).map((line) => line.getAttribute("data-status"));
    await expect(statuses()).toEqual([
      "running",
      "pending",
      "pending",
      "pending",
      "pending",
    ]);
    const bar = canvas.getByRole("progressbar", named("Plan progress"));
    await expect(bar).toHaveAttribute("aria-valuetext", "0 of 5 done");

    await withReducedMotion(async () => {
      await expectFinal(canvasElement, FINAL_STATUS.plan);
      await expect(plan).toHaveTextContent(/5 of 5 done$/);
      await expect(statuses()).toEqual([null, null, null, null, null]);
      await expect(bar).toHaveAttribute("aria-valuenow", "100");
      await expect(bar).toHaveAttribute("aria-valuetext", "5 of 5 done");
      await expect(
        canvas.getByText(/^Migrated Dialog and AlertDialog/)
      ).toBeVisible();

      await expect(plan).toHaveAttribute("aria-expanded", "true");
      plan.focus();
      await userEvent.keyboard("{Enter}");
      await expect(plan).toHaveAttribute("aria-expanded", "false");
      await waitFor(() => expect(panel).not.toBeVisible());
      await userEvent.keyboard(" ");
      await expect(plan).toHaveAttribute("aria-expanded", "true");
      await waitFor(() => expect(panel).toBeVisible());
    });
  },
};

/**
 * The first task appears with its first step running, and the second task
 * does not exist yet. In the final state both tasks are in the past tense,
 * closed, and count the files they touched; the update task opens by
 * keyboard to its edits and their diff stats.
 */
export const Task: Story = {
  render: () => <Task01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectLoadedFinished(canvasElement, FINAL_STATUS.task);
    const status = await replay(canvasElement);
    await expect(status).toHaveTextContent(/^Searching for generateMetadata$/);
    const finding = canvas.getByRole(
      "button",
      named(/^Finding the project files/)
    );
    await expect(finding).toHaveAttribute("aria-expanded", "true");
    await expect(lineIn(finding)).toHaveAttribute("data-status", "running");
    await expect(
      canvas.queryByRole("button", named(/page metadata/))
    ).not.toBeInTheDocument();

    await withReducedMotion(async () => {
      await expectFinal(canvasElement, FINAL_STATUS.task);
      const found = canvas.getByRole(
        "button",
        named("Found the project files 2 files")
      );
      await expect(found).toHaveAttribute("aria-expanded", "false");
      await toggleByKeyboard(
        canvas.getByRole("button", named("Updated the page metadata 2 files")),
        /^Edited app\/layout\.tsx$/,
        async (panel) => {
          await expect(panel).toHaveTextContent("14 lines added, 2 removed");
        }
      );
    });
  },
};

/**
 * Both sections show from the start, even the empty one. The todo in
 * progress runs. When the agent finishes, a focused section trigger keeps
 * focus, because neither section unmounts. In the final state a todo with a
 * description opens to it by keyboard.
 */
export const Queue: Story = {
  render: () => <Queue01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectLoadedFinished(canvasElement, FINAL_STATUS.queue);
    const status = await replay(canvasElement);
    await expect(status).toHaveTextContent(
      /^Working on Write the migration guide, 0 of 5 done$/
    );
    const left = canvas.getByRole("button", named("5 to do"));
    const completed = canvas.getByRole("button", named("0 completed"));
    await expect(left).toHaveAttribute("aria-expanded", "true");
    await expect(completed).toHaveAttribute("aria-expanded", "true");
    await expect(panelOf(completed)).toHaveTextContent(
      "Nothing completed yet."
    );
    await expect(
      lineIn(canvas.getByRole("button", named("Write the migration guide")))
    ).toHaveAttribute("data-status", "running");

    left.focus();
    await withReducedMotion(async () => {
      await expectFinal(canvasElement, FINAL_STATUS.queue);
      await expect(left).toHaveAccessibleName("0 to do");
      await expect(left).toHaveFocus();
      await expect(completed).toHaveAccessibleName("5 completed");
      await expect(panelOf(left)).toHaveTextContent("Nothing left to do.");
      await toggleByKeyboard(
        canvas.getByRole(
          "button",
          named("Fix the focus ring on the select trigger")
        ),
        /clipped by overflow-hidden/
      );
    });
  },
};

/** A todo's trigger, found by the todo's id rather than its text. */
const todoTrigger = (root: HTMLElement, id: string) =>
  root.querySelector<HTMLElement>(
    `[data-todo-id="${id}"] [data-slot="trace-collapsible-trigger"]`
  );

/**
 * A todo the agent finishes remounts in the completed section. Focus on its
 * trigger follows it there, so a keyboard or screen-reader user stays on the
 * same todo instead of landing on the page. Focus the reader took off a row
 * stays off it when that todo moves. When the reader has collapsed the
 * completed section, the moved todo's trigger is hidden, so focus goes to the
 * section's trigger.
 */
export const QueueKeepsFocus: Story = {
  render: () => <Queue01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = await replay(canvasElement);
    const section = canvas.getByRole("button", named("0 completed"));
    const completed = panelOf(section);

    const guide = todoTrigger(canvasElement, "guide");
    await expect(guide).toBeInstanceOf(HTMLElement);
    await expect(completed).not.toContainElement(guide);
    guide?.focus();
    await expect(guide).toHaveFocus();

    await waitFor(() => expect(status).toHaveTextContent(/1 of 5 done$/), {
      timeout: 3000,
    });
    const moved = todoTrigger(canvasElement, "guide");
    await expect(guide?.isConnected).toBe(false);
    await expect(completed).toContainElement(moved);
    await expect(moved).toHaveFocus();

    const focusRing = todoTrigger(canvasElement, "focus-ring");
    focusRing?.focus();
    await expect(focusRing).toHaveFocus();
    focusRing?.blur();
    await expect(document.body).toHaveFocus();
    await waitFor(() => expect(status).toHaveTextContent(/3 of 5 done$/), {
      timeout: 4000,
    });
    await expect(completed).toContainElement(
      todoTrigger(canvasElement, "focus-ring")
    );
    await expect(document.body).toHaveFocus();

    await userEvent.click(section);
    await waitFor(() =>
      expect(section).toHaveAttribute("aria-expanded", "false")
    );
    const tests = todoTrigger(canvasElement, "combobox-tests");
    tests?.focus();
    await expect(tests).toHaveFocus();
    await waitFor(
      () => expect(status).toHaveTextContent("All 5 todos completed"),
      { timeout: 4000 }
    );
    await expect(completed).toContainElement(
      todoTrigger(canvasElement, "combobox-tests")
    );
    await expect(section).toHaveFocus();
  },
};

/**
 * The agent's own step runs first; the subagent row appears next, open and
 * running, with its task. In the final state the row reads "Ran the research
 * agent" with its duration in words, is closed, and opens by keyboard to its
 * result and its calls, each of which opens to its output.
 */
export const Subagent: Story = {
  render: () => <Subagent01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectLoadedFinished(canvasElement, FINAL_STATUS.subagent);
    const status = await replay(canvasElement);
    await expect(status).toHaveTextContent(
      /^Reading the deploy log for dpl_8Kx2$/
    );
    const subagent = await canvas.findByRole(
      "button",
      named(/^Running the research agent$/),
      { timeout: 3000 }
    );
    await expect(subagent).toHaveAttribute("aria-expanded", "true");
    await expect(lineIn(subagent)).toHaveAttribute("data-status", "running");
    await expect(status).toHaveTextContent(/^Running the research agent$/);
    await expect(panelOf(subagent)).toHaveTextContent(
      "Find out why image optimization reruns on every deploy."
    );

    await withReducedMotion(async () => {
      await expectFinal(canvasElement, FINAL_STATUS.subagent);
      const ran = canvas.getByRole(
        "button",
        named("Ran the research agent 48 seconds")
      );
      await expect(ran).toHaveAttribute("aria-expanded", "false");
      await toggleByKeyboard(ran, /all 1,240 images again/, async () => {
        await toggleByKeyboard(
          canvas.getByRole("button", named("Ran grep -rn cacheKey scripts")),
          /COMMIT_SHA/
        );
      });
    });
  },
};

/** Mounts its children on a click, so a play can set up the page first. */
function MountOnClick({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  return mounted ? (
    children
  ) : (
    <button onClick={() => setMounted(true)} type="button">
      Mount
    </button>
  );
}

/**
 * Mounted while the reader prefers reduced motion, every block renders its
 * final state in its first paint: no running row, the done status, and no
 * Replay button.
 */
export const ReducedMotionOnMount: Story = {
  render: () => (
    <MountOnClick>
      <Reasoning01 />
      <ChainOfThought01 />
      <Plan01 />
      <Task01 />
      <Queue01 />
      <Subagent01 />
    </MountOnClick>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withReducedMotion(async () => {
      await userEvent.click(canvas.getByRole("button", named("Mount")));
      await expect(running(canvasElement)).toHaveLength(0);
      await expect(
        canvas.getAllByRole("status").map((status) => status.textContent)
      ).toEqual(Object.values(FINAL_STATUS));
      await expect(
        canvas.queryByRole("button", named("Replay"))
      ).not.toBeInTheDocument();
    });
  },
};
