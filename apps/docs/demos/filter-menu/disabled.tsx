"use client";
import { createFilterModel, FilterMenu } from "@keystoneui/react/filter-menu";
import { Radio } from "lucide-react";

const model = createFilterModel<{ live: boolean }>([
  {
    key: "live",
    label: "Live",
    kind: "check",
    icon: Radio,
    operators: [{ value: "is", label: "is" }],
    read: (row) => row.live,
  },
]);
export default function FilterMenuDisabled() {
  return (
    <FilterMenu
      model={model}
      disabled
      filters={[]}
      onChange={() => undefined}
    />
  );
}
