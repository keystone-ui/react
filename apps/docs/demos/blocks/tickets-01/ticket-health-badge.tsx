"use client";

import { cn } from "@keystoneui/react/utils";

import { healthLabels, type TicketHealth } from "./mock-tickets";

// Status text paints the text tokens: the warning and success fills are too
// light to read as text on a light row. Each falls back to its fill for a
// theme that predates the text tokens.
const healthStyles: Record<TicketHealth, string> = {
  "on-track": "text-(--success-text,var(--success))",
  warning: "text-(--warning-text,var(--warning))",
  breached: "text-destructive",
};

const healthDots: Record<TicketHealth, string> = {
  "on-track": "bg-success",
  warning: "bg-warning",
  breached: "bg-destructive",
};

export function TicketHealthBadge({ health }: { health: TicketHealth }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm",
        healthStyles[health]
      )}
    >
      <span className={cn("size-1.5 rounded-full", healthDots[health])} />
      {healthLabels[health]}
    </span>
  );
}
