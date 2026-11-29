import type { LeadStage } from "@/components/mock-leads";

/** Shared by the leads table and the lead record page. */
export const STAGE: Record<
  LeadStage,
  {
    label: string;
    variant: "secondary" | "info" | "warning" | "success" | "error" | "outline";
  }
> = {
  lost: { label: "Lost", variant: "error" },
  negotiation: { label: "Negotiation", variant: "warning" },
  new: { label: "New", variant: "secondary" },
  proposal: { label: "Proposal", variant: "outline" },
  qualified: { label: "Qualified", variant: "info" },
  won: { label: "Won", variant: "success" },
};

/** Company marks take a chart token, so they follow the theme. */
export const MARKS = [
  "bg-(--chart-1)",
  "bg-(--chart-2)",
  "bg-(--chart-3)",
  "bg-(--chart-4)",
  "bg-(--chart-5)",
];

export const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}
