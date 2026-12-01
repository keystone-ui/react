import {
  CalendarDays as CloseIcon,
  Building2 as CompanyIcon,
  UserRound as ContactIcon,
  CalendarPlus as CreatedIcon,
  type LucideIcon,
  Footprints as NextStepIcon,
  CircleUser as OwnerIcon,
  Clock as QuietIcon,
  Megaphone as SourceIcon,
  CircleDot as StageIcon,
  TrendingUp as UpsellIcon,
  CircleDollarSign as ValueIcon,
  Globe as WebsiteIcon,
} from "lucide-react";
import {
  type DateFilter,
  type DatePreset,
  dateFilterValue,
  datePresets,
  dateQualifier,
  EMPTY_DATE_FILTER,
  isDateFilterSet,
  matchesDate,
  toIsoDate,
} from "@/components/date-filter";
import { money, STAGE } from "@/components/lead-format";
import { type Lead, type LeadStage, OWNERS } from "@/components/mock-leads";

/**
 * The leads list's filters, each declared once. The filter menu, the count on
 * its button, the summaries in its Applied section and the predicate that
 * narrows the table are all derived from this list, so a new filter is one
 * entry here.
 */

export type FilterKey =
  | "owner"
  | "stage"
  | "source"
  | "company"
  | "contact"
  | "nextStep"
  | "value"
  | "created"
  | "close"
  | "quiet"
  | "upsell"
  | "website";

/**
 * One applied filter. Text and number filters keep what was typed in
 * `values`; a date filter keeps the shared date filter's state in `date`.
 */
export interface AppliedFilter {
  date?: DateFilter;
  key: FilterKey;
  operator: string;
  values: string[];
}

export interface FilterOption {
  label: string;
  value: string;
}

interface BaseField {
  icon: LucideIcon;
  key: FilterKey;
  label: string;
  /** How the operator reads after the label: "Owner is …". */
  operators: FilterOption[];
}

/** Pick any number of values: Owner, Stage, Source. */
interface ManyField extends BaseField {
  kind: "many";
  options: FilterOption[];
  read: (lead: Lead) => string;
}

/** Pick one value from a short list: Quiet for. */
interface OneField extends BaseField {
  kind: "one";
  options: FilterOption[];
  test: (lead: Lead, value: string) => boolean;
}

/** Type some text: Company, Contact, Next step. */
interface TextField extends BaseField {
  kind: "text";
  placeholder: string;
  read: (lead: Lead) => string;
}

/** A number with bounds: Value. */
interface NumberField extends BaseField {
  format: (value: number) => string;
  kind: "number";
  read: (lead: Lead) => number;
}

/** A date with Notion's operators, a calendar and presets. */
interface DateField extends BaseField {
  kind: "date";
  presets: DatePreset[];
  /** The date as `YYYY-MM-DD` in local time, as the date filter reads it. */
  read: (lead: Lead) => string;
}

/** Yes or no, as a checkbox: Upsell, Has website. */
interface CheckField extends BaseField {
  kind: "check";
  read: (lead: Lead) => boolean;
}

export type FilterField =
  | ManyField
  | OneField
  | TextField
  | NumberField
  | DateField
  | CheckField;

/** The demo's today, the same day the fixture counts its dates up to. */
export const FILTER_TODAY = new Date(2026, 10, 28);

const IS: FilterOption[] = [
  { label: "is", value: "is" },
  { label: "is not", value: "is-not" },
];

const TEXT: FilterOption[] = [
  { label: "contains", value: "contains" },
  { label: "does not contain", value: "not-contains" },
  { label: "is", value: "is" },
];

const isoOf = (value: string) => toIsoDate(new Date(value));

export const FILTER_FIELDS: FilterField[] = [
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

export function fieldOf(key: FilterKey): FilterField {
  const field = FILTER_FIELDS.find((entry) => entry.key === key);
  if (!field) {
    throw new Error(`Unknown filter: ${key}`);
  }
  return field;
}

/**
 * A new filter of this kind. A checkbox starts checked, so it applies the
 * moment it is added; everything else waits for a value.
 */
export function emptyFilter(key: FilterKey): AppliedFilter {
  const field = fieldOf(key);
  if (field.kind === "date") {
    return {
      date: EMPTY_DATE_FILTER,
      key,
      operator: EMPTY_DATE_FILTER.op,
      values: [],
    };
  }
  if (field.kind === "check") {
    return { key, operator: "is", values: ["checked"] };
  }
  return { key, operator: field.operators[0].value, values: [] };
}

const NUMBER_JUNK = /[^\d.]/g;

const bound = (raw: string | undefined) => {
  if (raw === undefined || raw.trim() === "") {
    return null;
  }
  const value = Number(raw.replace(NUMBER_JUNK, ""));
  return Number.isFinite(value) ? value : null;
};

/** Whether a filter narrows anything yet: a value picked, a bound typed. */
export function isComplete(filter: AppliedFilter): boolean {
  const field = fieldOf(filter.key);
  switch (field.kind) {
    case "date":
      return filter.date ? isDateFilterSet(filter.date) : false;
    case "number": {
      const [low, high] = filter.values;
      if (filter.operator === "between") {
        return bound(low) !== null || bound(high) !== null;
      }
      return bound(low) !== null;
    }
    case "text":
      return (filter.values[0] ?? "").trim() !== "";
    default:
      return filter.values.length > 0;
  }
}

export function matches(lead: Lead, filter: AppliedFilter): boolean {
  if (!isComplete(filter)) {
    return true;
  }
  const field = fieldOf(filter.key);
  switch (field.kind) {
    case "many": {
      const hit = filter.values.includes(field.read(lead));
      return filter.operator === "is-not" ? !hit : hit;
    }
    case "one":
      return field.test(lead, filter.values[0]);
    case "check":
      return field.read(lead) === (filter.values[0] === "checked");
    case "date":
      return filter.date
        ? matchesDate(field.read(lead), filter.date, FILTER_TODAY)
        : true;
    case "text": {
      const text = field.read(lead).toLowerCase();
      const needle = filter.values[0].trim().toLowerCase();
      if (filter.operator === "is") {
        return text === needle;
      }
      const hit = text.includes(needle);
      return filter.operator === "not-contains" ? !hit : hit;
    }
    default:
      return matchesNumber(field.read(lead), filter);
  }
}

function matchesNumber(value: number, filter: AppliedFilter): boolean {
  const low = bound(filter.values[0]);
  if (filter.operator === "eq") {
    return value === low;
  }
  if (filter.operator === "gt") {
    return value > (low ?? 0);
  }
  if (filter.operator === "lt") {
    return value < (low ?? 0);
  }
  const high = bound(filter.values[1]);
  return (low === null || value >= low) && (high === null || value <= high);
}

/** "is Ada Okonkwo, Dana Fischer", for the Applied section. */
export function summarize(filter: AppliedFilter): string {
  if (!isComplete(filter)) {
    return "not set";
  }
  const field = fieldOf(filter.key);
  const operator =
    field.operators.find((entry) => entry.value === filter.operator)?.label ??
    "";
  switch (field.kind) {
    case "date": {
      const date = filter.date ?? EMPTY_DATE_FILTER;
      const qualifier = dateQualifier(date);
      const value = dateFilterValue(date) ?? "";
      return qualifier ? `${qualifier} ${value}` : value;
    }
    case "check":
      return filter.values[0] === "checked" ? "checked" : "not checked";
    case "text":
      return `${operator} "${filter.values[0].trim()}"`;
    case "number": {
      const low = bound(filter.values[0]);
      if (filter.operator === "between") {
        const high = bound(filter.values[1]);
        if (low !== null && high !== null) {
          return `between ${field.format(low)} and ${field.format(high)}`;
        }
        return low === null
          ? `at most ${field.format(high ?? 0)}`
          : `at least ${field.format(low)}`;
      }
      return `${operator} ${field.format(low ?? 0)}`;
    }
    default: {
      const labels = filter.values.map(
        (value) =>
          field.options.find((option) => option.value === value)?.label ?? value
      );
      return `${operator} ${labels.join(", ")}`;
    }
  }
}
