import {
  type AppliedFilter,
  createFilterModel,
  datePresets,
  FilterMenu,
} from "@keystoneui/react/filter-menu";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarDays, Radio, Type } from "lucide-react";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const model = createFilterModel<{
  channel: string;
  title: string;
  released: string;
}>([
  {
    key: "channel",
    label: "Channel",
    kind: "many",
    icon: Radio,
    operators: [
      { value: "is", label: "is" },
      { value: "is-not", label: "is not" },
    ],
    options: [
      { label: "News", value: "news" },
      { label: "Sports", value: "sports" },
    ],
    read: (r) => r.channel,
  },
  {
    key: "title",
    label: "Title",
    kind: "text",
    icon: Type,
    operators: [
      { value: "contains", label: "contains" },
      { value: "is", label: "is" },
    ],
    placeholder: "Search titles",
    read: (r) => r.title,
  },
  {
    key: "released",
    label: "Released",
    kind: "date",
    icon: CalendarDays,
    operators: [],
    presets: datePresets([
      { dir: "this", unit: "day" },
      { dir: "past", unit: "day", count: 7 },
    ]),
    read: (r) => r.released,
  },
]);

function Example({
  initial = [],
  disabled = false,
}: {
  initial?: AppliedFilter[];
  disabled?: boolean;
}) {
  const [filters, setFilters] = useState(initial);
  return (
    <FilterMenu
      model={model}
      filters={filters}
      onChange={setFilters}
      disabled={disabled}
    />
  );
}

const meta = {
  title: "Components/FilterMenu",
  component: FilterMenu,
  parameters: { layout: "centered" },
  render: () => <Example />,
} satisfies Meta<typeof FilterMenu>;
export default meta;
type Story = StoryObj;
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const trigger = within(canvasElement).getByRole("button", {
      name: /^Filter$/,
    });
    await userEvent.click(trigger);
    await userEvent.click(
      await page.findByRole("option", { name: /^Channel$/ })
    );
    await userEvent.click(await page.findByRole("option", { name: /^News$/ }));
    await userEvent.click(page.getByRole("button", { name: /^Back$/ }));
    await waitFor(() => expect(page.getByText("is News")).toBeVisible());
    await userEvent.click(
      page.getByRole("option", { name: /^Clear all filters$/ })
    );
    await userEvent.keyboard("{Escape}");
    await expect(trigger).toHaveTextContent("Filter");
  },
};
export const Applied: Story = {
  render: () => (
    <Example initial={[{ key: "channel", operator: "is", values: ["news"] }]} />
  ),
};
export const Dates: Story = {
  render: () => (
    <Example
      initial={[
        {
          key: "released",
          operator: "is",
          values: [],
          date: { op: "is", after: "2026-05-04", before: "", rel: "" },
        },
      ]}
    />
  ),
};
export const Disabled: Story = { render: () => <Example disabled /> };
