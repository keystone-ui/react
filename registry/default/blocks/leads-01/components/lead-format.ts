import type { LeadStage } from "@/components/mock-leads";

/**
 * Shared by the leads table and the lead record page. Every stage is a filled
 * soft status Badge with a dot. Badge has five tones for six stages, so the two
 * in-progress stages, Qualified and Proposal, share info blue and their labels
 * tell them apart. An outline Badge is a label (Upsell), not a status.
 */
export const STAGE: Record<
  LeadStage,
  {
    label: string;
    variant: "secondary" | "info" | "warning" | "success" | "error";
  }
> = {
  lost: { label: "Lost", variant: "error" },
  negotiation: { label: "Negotiation", variant: "warning" },
  new: { label: "New", variant: "secondary" },
  proposal: { label: "Proposal", variant: "info" },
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
