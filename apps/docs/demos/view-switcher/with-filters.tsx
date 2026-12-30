"use client";

import {
  type AppliedFilter,
  createFilterModel,
  FilterMenu,
} from "@keystoneui/react/filter-menu";
import { Input } from "@keystoneui/react/input";
import { ViewSwitcher } from "@keystoneui/react/view-switcher";
import { Radio } from "lucide-react";
import { useState } from "react";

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

export default function Toolbar() {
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
