"use client";

import {
  SortableHandle,
  SortableItem,
  SortableList,
} from "@keystoneui/react/sortable-list";
import { useState } from "react";

const STAGES: Record<string, string> = {
  lead: "Lead",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
};

export default function SortableListDefault() {
  const [order, setOrder] = useState(Object.keys(STAGES));
  return (
    <SortableList
      aria-label="Stages"
      className="w-full max-w-xs rounded-xl border border-border-muted bg-card"
      getItemLabel={(id) => STAGES[id] ?? id}
      onValueChange={setOrder}
      value={order}
    >
      {order.map((id) => (
        <SortableItem
          className="flex items-start gap-2 border-border-muted not-last:border-b bg-card px-2 py-2 text-sm first:rounded-t-xl last:rounded-b-xl data-dragging:rounded-lg data-dragging:shadow-md"
          id={id}
          key={id}
        >
          <SortableHandle aria-label={`Reorder ${STAGES[id]}`} />
          <span className="wrap-anywhere min-w-0 py-0.5">{STAGES[id]}</span>
        </SortableItem>
      ))}
    </SortableList>
  );
}
