import { Button } from "@keystoneui/react/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@keystoneui/react/segmented-control";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Columns3, LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/SegmentedControl",
  component: SegmentedControl,
  parameters: { layout: "centered" },
  argTypes: {
    shape: { control: "inline-radio", options: ["rounded", "pill"] },
    size: { control: "inline-radio", options: ["sm", "default", "lg"] },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

function expectHighlight(group: HTMLElement, radio: HTMLElement) {
  const indicator = group.querySelector(
    '[data-slot="segmented-control-indicator"]'
  );
  if (!indicator) {
    throw new Error("Missing segment indicator");
  }
  const actual = indicator.getBoundingClientRect();
  const expected = radio.getBoundingClientRect();
  for (const edge of ["left", "right", "top", "bottom"] as const) {
    expect(Math.abs(actual[edge] - expected[edge])).toBeLessThan(1);
  }
}

export const Default: Story = {
  args: { defaultValue: "week", size: "default", disabled: false },
  render: (args) => (
    <SegmentedControl aria-label="Calendar view" {...args}>
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
    </SegmentedControl>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const week = canvas.getByRole("radio", { name: /^Week$/ });
    const month = canvas.getByRole("radio", { name: /^Month$/ });
    const group = canvas.getByRole("radiogroup");
    expectHighlight(group, week);
    await expect(week).toBeChecked();
    await userEvent.click(week);
    await expect(week).toBeChecked();
    await userEvent.keyboard("{ArrowRight}");
    await expect(month).toHaveFocus();
    await expect(month).toBeChecked();
    await expect(week).not.toBeChecked();
    await waitFor(() => expectHighlight(group, month));
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expectHighlight(group, week));
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col items-center gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <SegmentedControl
          aria-label={`Range (${size})`}
          defaultValue="7d"
          key={size}
          size={size}
        >
          <SegmentedControlItem value="1d">1D</SegmentedControlItem>
          <SegmentedControlItem value="7d">7D</SegmentedControlItem>
          <SegmentedControlItem value="1m">1M</SegmentedControlItem>
          <SegmentedControlItem value="1y">1Y</SegmentedControlItem>
        </SegmentedControl>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const groups = within(canvasElement).getAllByRole("radiogroup");
    await expect(groups.map((group) => group.offsetHeight)).toEqual([
      32, 40, 48,
    ]);
    // A custom override can still change the small control height.
    const small = groups[0];
    small.style.setProperty("--ks-control-sm", "1.75rem");
    try {
      await expect(small.offsetHeight).toBe(28);
    } finally {
      small.style.removeProperty("--ks-control-sm");
    }
  },
};

export const Icons: Story = {
  render: () => (
    <SegmentedControl aria-label="Project layout" defaultValue="list">
      <SegmentedControlItem aria-label="List" value="list">
        <List />
      </SegmentedControlItem>
      <SegmentedControlItem aria-label="Grid" value="grid">
        <LayoutGrid />
      </SegmentedControlItem>
      <SegmentedControlItem aria-label="Board" value="board">
        <Columns3 />
      </SegmentedControlItem>
    </SegmentedControl>
  ),
};

export const Controlled: Story = {
  render() {
    const [mode, setMode] = useState("private");
    const [pending, setPending] = useState("private");
    function confirm() {
      setMode(pending);
    }
    return (
      <div className="flex w-80 max-w-full flex-col items-center gap-3">
        <SegmentedControl
          aria-describedby="description"
          aria-label="Answer mode"
          className="w-full"
          onValueChange={setPending}
          value={mode}
        >
          <SegmentedControlItem value="private">
            Private buttons
          </SegmentedControlItem>
          <SegmentedControlItem value="poll">Native poll</SegmentedControlItem>
        </SegmentedControl>
        <p className="text-muted-foreground text-sm" id="description">
          {mode === "private"
            ? "Players answer in private."
            : "Players vote in a poll."}
        </p>
        {pending !== mode && (
          <Button onClick={confirm} size="sm">
            Confirm change
          </Button>
        )}
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("radiogroup");
    const current = canvas.getByRole("radio", { name: /^Private buttons$/ });
    const poll = canvas.getByRole("radio", { name: /^Native poll$/ });
    await userEvent.click(poll);
    await expect(current).toBeChecked();
    expectHighlight(group, current);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Confirm change$/ })
    );
    await expect(poll).toBeChecked();
    await expect(canvas.getByText("Players vote in a poll.")).toBeVisible();
    await waitFor(() => expectHighlight(group, poll));
  },
};

export const Pill: Story = {
  render: () => (
    <SegmentedControl
      aria-label="Quiz mode"
      className="w-80"
      defaultValue="private"
      shape="pill"
    >
      <SegmentedControlItem value="private">Private quiz</SegmentedControlItem>
      <SegmentedControlItem value="simultaneous">
        Simultaneous
      </SegmentedControlItem>
      <SegmentedControlItem value="live">Live trivia</SegmentedControlItem>
    </SegmentedControl>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("radiogroup");
    const items = canvas.getAllByRole("radio");
    await expect(group.offsetHeight).toBe(40);
    group.style.width = "224px";
    for (const item of items) {
      expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth);
      expect(item.scrollHeight).toBeLessThanOrEqual(item.clientHeight);
    }
    expectHighlight(group, items[0]);
    group.style.removeProperty("width");
    const commands = (
      globalThis as {
        __realCommands?: {
          emulateReducedMotion: (reduce: boolean) => Promise<void>;
        };
      }
    ).__realCommands;
    if (!commands) {
      return;
    }
    try {
      await commands.emulateReducedMotion(false);
      const indicator = group.querySelector(
        '[data-slot="segmented-control-indicator"]'
      );
      const started: string[] = [];
      function onRun(event: TransitionEvent) {
        if (event.target === indicator) {
          started.push(event.propertyName);
        }
      }
      group.addEventListener("transitionrun", onRun);
      await userEvent.click(items[2]);
      await waitFor(() => expectHighlight(group, items[2]));
      await expect(started).toContain("translate");
      group.removeEventListener("transitionrun", onRun);
      await commands.emulateReducedMotion(true);
      await userEvent.click(items[1]);
      expectHighlight(group, items[1]);
      await expect(indicator?.getAnimations()).toHaveLength(0);
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
};

export const Disabled: Story = {
  render: () => (
    <SegmentedControl aria-label="Export format" defaultValue="csv">
      <SegmentedControlItem value="csv">CSV</SegmentedControlItem>
      <SegmentedControlItem disabled value="xlsx">
        XLSX
      </SegmentedControlItem>
      <SegmentedControlItem value="json">JSON</SegmentedControlItem>
    </SegmentedControl>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^CSV$/ }));
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: /^JSON$/ })).toBeChecked();
  },
};
