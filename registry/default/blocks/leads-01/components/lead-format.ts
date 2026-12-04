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

/** A count grouped the way the money is: 1,284. */
export const count = new Intl.NumberFormat("en-US");

/** "1 seat", "1,200 seats". */
export const seats = (n: number) =>
  `${count.format(n)} ${n === 1 ? "seat" : "seats"}`;

const WHITESPACE = /\s+/;
const HONORIFICS = new Set(["dr", "mr", "mrs", "ms", "mx", "prof"]);

/**
 * The name a person is greeted by: "Dr. Amara Patel" is Amara, and a name
 * typed with a leading space still has one. Empty for an empty name.
 */
export function firstName(name: string): string {
  const words = name.trim().split(WHITESPACE);
  return (
    words.find(
      (word) => !HONORIFICS.has(word.toLowerCase().replace(".", ""))
    ) ??
    words[0] ??
    ""
  );
}
