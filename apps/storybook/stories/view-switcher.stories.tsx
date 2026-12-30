import {
  type AppliedFilter,
  createFilterModel,
  FilterMenu,
} from "@keystoneui/react/filter-menu";
import { Input } from "@keystoneui/react/input";
import {
  ViewSwitcher,
  type ViewSwitcherProps,
} from "@keystoneui/react/view-switcher";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Radio, Star } from "lucide-react";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const items = [
  { value: "open", label: "Open", count: 26 },
  { value: "mine", label: "My leads", count: 6 },
  { value: "won", label: "Won", count: 4 },
  { value: "lost", label: "Lost", count: 2 },
  { value: "all", label: "All", count: 32 },
];
function Example(
  props: Pick<ViewSwitcherProps, "className" | "arrows" | "items">
) {
  const [view, setView] = useState("open");
  return (
    <ViewSwitcher
      {...props}
      aria-label="Saved views"
      value={view}
      onValueChange={setView}
    />
  );
}
const meta: Meta<typeof ViewSwitcher> = {
  title: "ViewSwitcher",
  component: ViewSwitcher,
  parameters: { layout: "centered" },
};
export default meta;
type Story = StoryObj;
export const Default: Story = {
  render: () => <Example items={items} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const mine = canvas.getByRole("button", { name: /^My leads 6$/ });
    await userEvent.click(mine);
    await expect(mine).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("button", { name: /^Open 26$/ })
    ).toHaveAttribute("aria-pressed", "false");
  },
};
export const Overflow: Story = {
  render: () => <Example className="w-72" items={items} arrows="always" />,
};
export const Icons: Story = {
  render: () => (
    <Example
      items={[
        items[0],
        {
          value: "starred",
          label: "Starred",
          icon: <Star aria-hidden />,
          count: 0,
        },
        { value: "archived", label: "Archived", disabled: true },
      ]}
    />
  ),
};
export const WithFilters: Story = { render: () => <Toolbar /> };
const episodes = [
  { title: "City briefing", channel: "News", status: "Draft" },
  { title: "The final whistle", channel: "Sports", status: "Published" },
  { title: "Evening headlines", channel: "News", status: "Published" },
];
const model = createFilterModel<(typeof episodes)[number]>([
  {
    key: "channel",
    label: "Channel",
    kind: "many",
    icon: Radio,
    operators: [{ value: "is", label: "is" }],
    options: [
      { value: "News", label: "News" },
      { value: "Sports", label: "Sports" },
    ],
    read: (episode) => episode.channel,
  },
]);

function Toolbar() {
  const [view, setView] = useState("All");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<AppliedFilter[]>([]);
  const matches = episodes.filter(
    (episode) =>
      episode.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      filters.every((filter) => model.matches(episode, filter))
  );
  const rowsFor = (status: string) =>
    matches.filter((episode) => status === "All" || episode.status === status);
  const views = ["All", "Draft", "Published"].map((status) => ({
    value: status,
    label: status,
    count: rowsFor(status).length,
  }));
  const visible = rowsFor(view);

  return (
    <section className="@container/filter-toolbar w-full max-w-2xl rounded-xl border bg-card text-card-foreground text-sm">
      <div className="flex items-center gap-2 border-b p-2">
        <ViewSwitcher
          aria-label="Episode views"
          className="flex-1"
          items={views}
          value={view}
          onValueChange={setView}
        />
        <Input
          aria-label="Search episodes"
          className="w-24 shrink-0 sm:w-36"
          size="sm"
          placeholder="Search…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <FilterMenu model={model} filters={filters} onChange={setFilters} />
      </div>
      <ul className="min-h-32 divide-y">
        {visible.map((row) => (
          <li className="flex justify-between gap-2 px-4 py-3" key={row.title}>
            {row.title}
            <span className="text-muted-foreground">{row.channel}</span>
          </li>
        ))}
        {visible.length === 0 && (
          <li className="px-4 py-3 text-muted-foreground">
            No matching episodes
          </li>
        )}
      </ul>
    </section>
  );
}
