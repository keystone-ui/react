"use client";

import {
  type AppliedFilter,
  createFilterModel,
  FilterMenu,
} from "@keystoneui/react/filter-menu";
import { Radio, Type } from "lucide-react";
import { useState } from "react";

const episodes = [
  { title: "City briefing", channel: "news" },
  { title: "The final whistle", channel: "sports" },
  { title: "Evening headlines", channel: "news" },
];
const model = createFilterModel<(typeof episodes)[number]>([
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
    read: (row) => row.channel,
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
    read: (row) => row.title,
  },
]);

export default function FilterMenuDefault() {
  const [filters, setFilters] = useState<AppliedFilter[]>([]);
  const visible = episodes.filter((row) =>
    filters.every((filter) => model.matches(row, filter))
  );
  return (
    <section className="w-full max-w-sm overflow-hidden rounded-xl border bg-card text-card-foreground text-sm">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="font-medium">
          Episodes{" "}
          <span className="text-muted-foreground tabular-nums">
            {visible.length}
          </span>
        </h3>
        <FilterMenu model={model} filters={filters} onChange={setFilters} />
      </div>
      <ul className="min-h-32 divide-y">
        {visible.map((row) => (
          <li key={row.title} className="flex justify-between gap-2 px-4 py-3">
            {row.title}
            <span className="text-muted-foreground capitalize">
              {row.channel}
            </span>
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
