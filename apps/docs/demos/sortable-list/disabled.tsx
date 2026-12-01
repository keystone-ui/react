"use client";

import {
  SortableHandle,
  SortableItem,
  SortableList,
} from "@keystoneui/react/sortable-list";

const STAGES = ["Lead", "Qualified", "Proposal", "Won"];

export default function SortableListDisabled() {
  return (
    <SortableList
      aria-label="Stages"
      className="w-full max-w-xs rounded-xl border border-border-muted bg-card"
      disabled
      onValueChange={() => undefined}
      value={STAGES}
    >
      {STAGES.map((stage) => (
        <SortableItem
          className="flex items-center gap-2 border-border-muted not-last:border-b px-2 py-2 text-sm"
          id={stage}
          key={stage}
        >
          <SortableHandle aria-label={`Reorder ${stage}`} />
          {stage}
        </SortableItem>
      ))}
    </SortableList>
  );
}
