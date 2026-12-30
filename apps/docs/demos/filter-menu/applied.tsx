"use client";
import {
  type AppliedFilter,
  createFilterModel,
  FilterMenu,
} from "@keystoneui/react/filter-menu";
import { Clock, Headphones } from "lucide-react";
import { useState } from "react";

const model = createFilterModel<{ minutes: number; audio: boolean }>([
  {
    key: "minutes",
    label: "Duration",
    icon: Clock,
    kind: "number",
    read: (row) => row.minutes,
    format: (value) => `${value} min`,
    operators: [
      { label: "between", value: "between" },
      { label: "greater than", value: "gt" },
      { label: "less than", value: "lt" },
    ],
  },
  {
    key: "audio",
    label: "Audio only",
    icon: Headphones,
    kind: "check",
    read: (row) => row.audio,
    operators: [{ label: "is", value: "is" }],
  },
]);
export default function FilterMenuApplied() {
  const [filters, setFilters] = useState<AppliedFilter[]>([
    { key: "minutes", operator: "between", values: ["5", "30"] },
    model.emptyFilter("audio"),
  ]);
  return <FilterMenu model={model} filters={filters} onChange={setFilters} />;
}
