import { type AppliedFilter, isComplete } from "@/components/lead-filters";
import type { RowSize, Sort } from "@/components/leads-table";
import { CURRENT_USER, type Lead } from "@/components/mock-leads";

/**
 * Saved views, as Notion keeps them: each tab owns its filters, sort, columns
 * and row height. Changing any of them makes a draft of that view, shown by a
 * dot on the Filter or View button, until it is saved for everyone or reset.
 */

export type ViewKey = "open" | "mine" | "won" | "lost" | "all";

export interface ViewSettings {
  filters: AppliedFilter[];
  hidden: ReadonlySet<string>;
  size: RowSize;
  sort: Sort | null;
}

export interface SavedView {
  key: ViewKey;
  label: string;
  /** Which leads belong to the view at all, before its filters. */
  match: (lead: Lead) => boolean;
}

const isOpen = (lead: Lead) => lead.stage !== "won" && lead.stage !== "lost";

export const VIEWS: SavedView[] = [
  { key: "open", label: "Open", match: isOpen },
  {
    key: "mine",
    label: "My leads",
    match: (lead) => lead.owner === CURRENT_USER && isOpen(lead),
  },
  { key: "won", label: "Won", match: (lead) => lead.stage === "won" },
  { key: "lost", label: "Lost", match: (lead) => lead.stage === "lost" },
  { key: "all", label: "All", match: () => true },
];

const settings = (patch: Partial<ViewSettings> = {}): ViewSettings => ({
  filters: [],
  hidden: new Set(),
  size: "default",
  sort: null,
  ...patch,
});

/** What each view looks like before anyone changes it. */
export const DEFAULT_VIEWS: Record<ViewKey, ViewSettings> = {
  all: settings(),
  lost: settings({
    hidden: new Set(["probability", "nextStep"]),
    sort: { direction: "desc", key: "expectedClose" },
  }),
  // Every lead here is yours, so the Owner column says nothing.
  mine: settings({
    hidden: new Set(["owner"]),
    sort: { direction: "desc", key: "quietFor" },
  }),
  open: settings({ sort: { direction: "asc", key: "expectedClose" } }),
  won: settings({
    hidden: new Set(["probability", "nextStep"]),
    sort: { direction: "desc", key: "value" },
  }),
};

/**
 * A filter opened but not given a value narrows nothing, so it doesn't make
 * the view a draft either.
 */
const filterKey = (filters: AppliedFilter[]) =>
  JSON.stringify(filters.filter(isComplete));

export interface ViewChanges {
  columns: boolean;
  filters: boolean;
  rows: boolean;
  sort: boolean;
}

/** Which parts of a view differ from how it was saved. */
export function changesOf(
  draft: ViewSettings,
  saved: ViewSettings
): ViewChanges {
  return {
    columns:
      draft.hidden.size !== saved.hidden.size ||
      [...draft.hidden].some((id) => !saved.hidden.has(id)),
    filters: filterKey(draft.filters) !== filterKey(saved.filters),
    rows: draft.size !== saved.size,
    sort: JSON.stringify(draft.sort) !== JSON.stringify(saved.sort),
  };
}
