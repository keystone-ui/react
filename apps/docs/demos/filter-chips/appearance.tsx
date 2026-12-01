"use client";

import { FilterChip, FilterChips } from "@keystoneui/react/filter-chips";

const TOPICS = [
  { count: 6, label: "All", value: "all" },
  { count: 3, label: "Typography", value: "typography" },
  { count: 2, label: "Color", value: "color" },
];

export default function FilterChipsAppearance() {
  return (
    <div className="flex flex-col items-start gap-4">
      {(["soft", "solid"] as const).map((appearance) => (
        <FilterChips
          appearance={appearance}
          aria-label={`Topic, ${appearance}`}
          defaultValue="all"
          key={appearance}
        >
          {TOPICS.map((t) => (
            <FilterChip count={t.count} key={t.value} value={t.value}>
              {t.label}
            </FilterChip>
          ))}
        </FilterChips>
      ))}
    </div>
  );
}
