"use client";

import { statusLabels, type TicketStatus } from "@/components/mock-tickets";
import { Badge } from "@/components/ui/badge";

/**
 * The status tones, as admin-01 and leads-01 draw status: they follow the
 * theme and hold 4.5:1 on every row in both themes, where the old palette
 * classes did neither.
 */
const statusVariant: Record<
  TicketStatus,
  "info" | "warning" | "success" | "secondary"
> = {
  open: "info",
  pending: "warning",
  resolved: "success",
  closed: "secondary",
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <Badge variant={statusVariant[status]}>{statusLabels[status]}</Badge>;
}
