"use client";
import {
  type AppliedFilter,
  createFilterModel,
  datePresets,
  FilterMenu,
  presetFilter,
} from "@keystoneui/react/filter-menu";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

const presets = datePresets([
  { dir: "this", unit: "day" },
  { dir: "past", count: 7, unit: "day" },
  { dir: "this", unit: "month" },
]);
const model = createFilterModel<{ release: string }>([
  {
    key: "release",
    label: "Released",
    icon: CalendarDays,
    kind: "date",
    operators: [],
    presets,
    read: (row) => row.release,
  },
]);
export default function FilterMenuDates() {
  const [filters, setFilters] = useState<AppliedFilter[]>([
    {
      key: "release",
      operator: "relative",
      date: presetFilter(presets[1]),
      values: [],
    },
  ]);
  return (
    <FilterMenu
      model={model}
      label="Release date"
      filters={filters}
      onChange={setFilters}
    />
  );
}
