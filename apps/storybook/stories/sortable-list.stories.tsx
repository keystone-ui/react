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
 * Space drops it. The settle animates with the duration tokens, so the
 * reduced-motion rule stops it.
 */
export const Default: Story = {
  render: () => <SortableListDefault />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("list", { name: STAGES_LIST });
    await expect(order(list)[0]).toBe("Lead");

    const handle = canvas.getByRole("button", { name: LEAD });
    await expect(handle).toHaveAttribute("aria-roledescription", "sortable");
    handle.focus();
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard(" ");
    await waitFor(() =>
      expect(order(list).slice(0, 2)).toEqual(["Qualified", "Lead"])
    );

    const item = list.querySelector(
      '[data-slot="sortable-item"]'
    ) as HTMLElement;
    await expect(getComputedStyle(item).transitionProperty).toContain(
      "transform"
    );
    await expect(getComputedStyle(item).transitionDuration).toBe("0.18s");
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
