import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import SortableListDefault from "../../docs/demos/sortable-list/default";
import SortableListDisabled from "../../docs/demos/sortable-list/disabled";
import SortableListWithActions from "../../docs/demos/sortable-list/with-actions";

const meta: Meta = {
  title: "Components/SortableList",
};

export default meta;
type Story = StoryObj;

// Labels as constants: the stories/demos lint reads a quoted name as a
// story's display name.
const LEAD = "Reorder Lead";
const INBOX_SWITCH = "Inbox";
const STAGES_LIST = "Stages";
const PAGES_LIST = "Sidebar pages";

const order = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-slot="sortable-item"]')].map((li) =>
    li.textContent?.trim()
  );

/**
 * Keyboard reorder on a handle: Space picks the item up, ArrowDown moves it,
 * Space drops it. While an item is up, the others make way with the duration
 * tokens, so the reduced-motion rule stops them; once it is dropped, nothing
 * transitions.
 */
export const Default: Story = {
  render: () => <SortableListDefault />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("list", { name: STAGES_LIST });
    await expect(order(list)[0]).toBe("Lead");

    const handle = canvas.getByRole("button", { name: LEAD });
    await expect(handle).toHaveAttribute("aria-roledescription", "sortable");
    const sibling = list.querySelectorAll<HTMLElement>(
      '[data-slot="sortable-item"]'
    )[1];
    handle.focus();
    await userEvent.keyboard(" ");
    await waitFor(() => expect(sibling).toHaveAttribute("data-sorting"));
    await expect(getComputedStyle(sibling).transitionProperty).toContain(
      "transform"
    );
    await expect(getComputedStyle(sibling).transitionDuration).toBe("0.18s");
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard(" ");
    await waitFor(() =>
      expect(order(list).slice(0, 2)).toEqual(["Qualified", "Lead"])
    );
    await waitFor(() => expect(sibling).not.toHaveAttribute("data-sorting"));
    await expect(getComputedStyle(sibling).transitionProperty).toBe("none");
  },
};

interface PointerCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
  pointerDown: () => Promise<void>;
  pointerMoveTo: (selector: string) => Promise<void>;
  pointerUp: () => Promise<void>;
}
const pointerCommands = () =>
  (globalThis as { __realCommands?: PointerCommands }).__realCommands;

const waitMs = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** Every frame's top of `element` for `ms` from now, to catch a jump. */
const tops = (element: HTMLElement, ms: number) =>
  new Promise<number[]>((resolve) => {
    const seen: number[] = [];
    const end = performance.now() + ms;
    const sample = () => {
      seen.push(element.getBoundingClientRect().top);
      if (performance.now() < end) {
        requestAnimationFrame(sample);
      } else {
        resolve(seen);
      }
    };
    sample();
  });

/**
 * A pointer drag of Lead below Qualified. Qualified makes way while Lead is
 * held; on the drop it is already in its new place, so it stays there
 * instead of jumping back a row and sliding home.
 */
export const PointerDropStaysPut: Story = {
  tags: ["!dev", "!autodocs"],
  render: () => <SortableListDefault />,
  play: async ({ canvasElement }) => {
    const commands = pointerCommands();
    if (!commands) {
      return;
    }
    await commands.emulateReducedMotion(false);
    const list = within(canvasElement).getByRole("list", {
      name: STAGES_LIST,
    });
    const qualified = list.querySelectorAll<HTMLElement>(
      '[data-slot="sortable-item"]'
    )[1];

    await commands.pointerMoveTo('[aria-label="Reorder Lead"]');
    await commands.pointerDown();
    // The first move past the threshold starts the drag; the second moves
    // Lead over Qualified.
    await commands.pointerMoveTo('[aria-label="Reorder Qualified"]');
    await commands.pointerMoveTo('[aria-label="Reorder Qualified"]');
    await waitFor(() => expect(qualified).toHaveAttribute("data-sorting"));
    // Qualified has made way: let its slide finish.
    await waitMs(400);
    const held = qualified.getBoundingClientRect().top;

    const during = tops(qualified, 300);
    await commands.pointerUp();
    const seen = await during;
    await expect(order(list).slice(0, 2)).toEqual(["Qualified", "Lead"]);
    const drift = Math.max(...seen.map((top) => Math.abs(top - held)));
    await expect(drift).toBeLessThan(2);
  },
};

/** Controls inside an item keep working: only the handle starts a drag. */
export const WithActions: Story = {
  render: () => <SortableListWithActions />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("list", { name: PAGES_LIST });
    const before = order(list);
    const toggle = canvas.getByRole("switch", { name: INBOX_SWITCH });
    await expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    await expect(toggle).not.toBeChecked();
    await expect(order(list)).toEqual(before);
  },
};

/** A disabled list leaves its handles disabled and its order alone. */
export const Disabled: Story = {
  render: () => <SortableListDisabled />,
  play: async ({ canvasElement }) => {
    const handles = within(canvasElement).getAllByRole("button");
    for (const handle of handles) {
      // biome-ignore lint/performance/noAwaitInLoops: a few handles, in order
      await expect(handle).toBeDisabled();
    }
  },
};
