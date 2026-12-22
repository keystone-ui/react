import {
  type AppliedFilter,
  isComplete,
  matches,
} from "@/components/lead-filters";
import type { RowSize, Sort } from "@/components/leads-table";
import {
  CURRENT_USER,
  type Lead,
  type LeadStage,
  OPEN_STAGES,
} from "@/components/mock-leads";

/**
 * Saved views, as Notion keeps them: each tab owns its filters, sort, columns
 * and row height. Changing any of them makes a draft of that view, shown by a
 * dot on the Filter or View button, until it is saved for everyone, saved as
 * a new view, or reset. The five built-in views can't be renamed or deleted;
 * the ones people save can, and carry an icon: an emoji or a coloured icon.
 */

/** The built-in views' keys, or a saved view's generated one. */
export type ViewKey = string;

/** What a view's rows can be grouped by: one section per value. */
export type GroupKey = "stage" | "owner" | "source";

export interface ViewSettings {
  filters: AppliedFilter[];
  /** Splits the rows into a section per value, or keeps one list. */
  group: GroupKey | null;
  hidden: ReadonlySet<string>;
  size: RowSize;
  sort: Sort | null;
}

const STAGE_ORDER: LeadStage[] = [...OPEN_STAGES, "won", "lost"];

/**
 * Each way to group: its name, the value a lead falls under, and the order
 * of the sections. Stages follow the pipeline; owners and sources are
 * alphabetical. Within a section the rows keep the view's sort.
 */
export const GROUP_FIELDS: {
  compare: (a: string, b: string) => number;
  key: GroupKey;
  label: string;
  of: (lead: Lead) => string;
}[] = [
  {
    compare: (a, b) =>
      STAGE_ORDER.indexOf(a as LeadStage) - STAGE_ORDER.indexOf(b as LeadStage),
    key: "stage",
    label: "Stage",
    of: (lead) => lead.stage,
  },
  {
    compare: (a, b) => a.localeCompare(b),
    key: "owner",
    label: "Owner",
    of: (lead) => lead.owner,
  },
  {
    compare: (a, b) => a.localeCompare(b),
    key: "source",
    label: "Source",
    of: (lead) => lead.source,
  },
];

export interface SavedView {
  /** Saved by someone: it can be renamed, given an icon and deleted. */
  custom?: boolean;
  /**
   * Shown before the name in its tab: an emoji, or an icon and its colour
   * (`"rocket blue"`), as IconPicker stores it. Saved views only.
   */
  icon?: string | null;
  key: ViewKey;
  label: string;
  /** Which leads belong to the view at all, before its filters. */
  match: (lead: Lead) => boolean;
}

const isOpen = (lead: Lead) => lead.stage !== "won" && lead.stage !== "lost";

export const isMyOpenLead = (lead: Lead) =>
  lead.owner === CURRENT_USER && isOpen(lead);

export const VIEWS: SavedView[] = [
  { key: "open", label: "Open", match: isOpen },
  {
    key: "mine",
    label: "My leads",
    match: isMyOpenLead,
  },
  { key: "won", label: "Won", match: (lead) => lead.stage === "won" },
  { key: "lost", label: "Lost", match: (lead) => lead.stage === "lost" },
  { key: "all", label: "All", match: () => true },
];

const settings = (patch: Partial<ViewSettings> = {}): ViewSettings => ({
  filters: [],
  group: null,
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
  group: boolean;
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
    group: draft.group !== saved.group,
    rows: draft.size !== saved.size,
    sort: JSON.stringify(draft.sort) !== JSON.stringify(saved.sort),
  };
}

/**
 * How many leads a view holds: its own leads, narrowed by its filters. A view
 * saved with filters shows the count of what it shows, not of its base.
 */
export function countOf(
  view: SavedView,
  viewSettings: ViewSettings,
  leads: Lead[]
): number {
  const filters = viewSettings.filters.filter(isComplete);
  return leads.filter(
    (lead) =>
      view.match(lead) && filters.every((filter) => matches(lead, filter))
  ).length;
}

/** The icon a new view starts with, until one is picked. */
export const NEW_VIEW_ICON = "📌";
