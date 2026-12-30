import {
  CalendarDays as CloseIcon,
  Building2 as CompanyIcon,
  UserRound as ContactIcon,
  CalendarPlus as CreatedIcon,
  Footprints as NextStepIcon,
  CircleUser as OwnerIcon,
  Clock as QuietIcon,
  Megaphone as SourceIcon,
  CircleDot as StageIcon,
  TrendingUp as UpsellIcon,
  CircleDollarSign as ValueIcon,
  Globe as WebsiteIcon,
} from "lucide-react";
import { money, STAGE } from "@/components/lead-format";
import { type Lead, type LeadStage, OWNERS } from "@/components/mock-leads";
import {
  createFilterModel,
  datePresets,
  type FilterField,
  type FilterOption,
  toIsoDate,
} from "@/components/ui/filter-menu";

export type { AppliedFilter } from "@/components/ui/filter-menu";

/**
 * The leads list's filters, each declared once. The filter menu, the count on
 * its button, the summaries in its Applied section and the predicate that
 * narrows the table are all derived from this list, so a new filter is one
 * entry here.
 */

/** The demo's today, the same day the fixture counts its dates up to. */
export const FILTER_TODAY = new Date(2026, 10, 28);

const IS: [FilterOption, ...FilterOption[]] = [
  { label: "is", value: "is" },
  { label: "is not", value: "is-not" },
];

const TEXT: [FilterOption, ...FilterOption[]] = [
  { label: "contains", value: "contains" },
  { label: "does not contain", value: "not-contains" },
  { label: "is", value: "is" },
];

const isoOf = (value: string) => toIsoDate(new Date(value));

export const FILTER_FIELDS: FilterField<Lead>[] = [
  {
    icon: OwnerIcon,
    key: "owner",
    kind: "many",
    label: "Owner",
    operators: IS,
    options: OWNERS.map((name) => ({ label: name, value: name })),
    read: (lead) => lead.owner,
  },
  {
    icon: StageIcon,
    key: "stage",
    kind: "many",
    label: "Stage",
    operators: IS,
    options: (Object.keys(STAGE) as LeadStage[]).map((stage) => ({
      label: STAGE[stage].label,
      value: stage,
    })),
    read: (lead) => lead.stage,
  },
  {
    icon: SourceIcon,
    key: "source",
    kind: "many",
    label: "Source",
    operators: IS,
    options: ["Referral", "Event", "Partner", "Email", "Website"].map(
      (source) => ({ label: source, value: source })
    ),
    read: (lead) => lead.source,
  },
  {
    icon: CreatedIcon,
    key: "created",
    kind: "date",
    label: "Created",
    operators: [],
    presets: datePresets([
      { dir: "this", unit: "day" },
      { count: 7, dir: "past", unit: "day" },
      { count: 30, dir: "past", unit: "day" },
      { dir: "this", unit: "week" },
      { dir: "this", unit: "month" },
      { dir: "this", unit: "year" },
    ]),
    read: (lead) => isoOf(lead.record.createdOn),
  },
  {
    icon: CloseIcon,
    key: "close",
    kind: "date",
    label: "Expected close",
    operators: [],
    presets: datePresets([
      { dir: "this", unit: "week" },
      { dir: "this", unit: "month" },
      { dir: "this", unit: "year" },
    ]),
    read: (lead) => isoOf(lead.expectedClose),
  },
  {
    format: (value) => money.format(value),
    icon: ValueIcon,
    key: "value",
    kind: "number",
    label: "Value",
    operators: [
      { label: "between", value: "between" },
      { label: "equal to", value: "eq" },
      { label: "greater than", value: "gt" },
      { label: "less than", value: "lt" },
    ],
    read: (lead) => lead.value,
  },
  {
    icon: CompanyIcon,
    key: "company",
    kind: "text",
    label: "Company",
    operators: TEXT,
    placeholder: "e.g. Northwind",
    read: (lead) => lead.company,
  },
  {
    icon: ContactIcon,
    key: "contact",
    kind: "text",
    label: "Contact",
    operators: TEXT,
    placeholder: "e.g. Priya",
    read: (lead) => lead.contact.name,
  },
  {
    icon: NextStepIcon,
    key: "nextStep",
    kind: "text",
    label: "Next step",
    operators: TEXT,
    placeholder: "e.g. demo",
    read: (lead) => lead.nextStep,
  },
  {
    icon: QuietIcon,
    key: "quiet",
    kind: "one",
    label: "Quiet for",
    operators: [{ label: "at least", value: "gte" }],
    options: [
      { label: "7 days", value: "7" },
      { label: "14 days", value: "14" },
      { label: "30 days", value: "30" },
    ],
    test: (lead, value) => lead.quietFor >= Number(value),
  },
  {
    icon: UpsellIcon,
    key: "upsell",
    kind: "check",
    label: "Upsell",
    operators: [{ label: "is", value: "is" }],
    read: (lead) => lead.upsell,
  },
  {
    icon: WebsiteIcon,
    key: "website",
    kind: "check",
    label: "Has website",
    operators: [{ label: "is", value: "is" }],
    read: (lead) => Boolean(lead.record.website),
  },
];

export const leadFilters = createFilterModel(FILTER_FIELDS, FILTER_TODAY);
export const { isComplete, matches } = leadFilters;
