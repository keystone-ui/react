"use client";

import {
  ChevronLeft as BackIcon,
  ChevronDown as ChevronDownIcon,
  X as ClearIcon,
  ListFilter as FilterIcon,
  type LucideIcon,
  Ellipsis as MoreIcon,
  Trash2 as RemoveIcon,
  RotateCcw as ResetIcon,
  ArrowDownToLine as SaveIcon,
} from "lucide-react";
import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Checkbox } from "./checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "./command";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { useMediaQuery } from "./hooks/use-media-query";
import { Input } from "./input";
import { Label } from "./label";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Toggle } from "./toggle";

import { cn, mergeClassName } from "./utils";

/**
 * Date filter operators, relative rules, presets, and the arithmetic under them.
 *
 * A filter is an operator plus what that operator reads: one date (`is`,
 * `is before`, …), two (`is between`), a rule (`is relative to today` —
 * `Past 7 days`, `This month`), or nothing (`is empty`). A rule is stored as a
 * rule and resolved against today each time, so a link to "the past 7 days"
 * still means the past 7 days tomorrow; the presets are rules too.
 *
 * Every conversion here is in local time. `toISOString()` is UTC, so it turns
 * the evening of the 1st into the 2nd anywhere west of Greenwich, and
 * `new Date("2026-07-01")` parses as UTC midnight, which is the 30th anywhere
 * west of it. Both bugs pass every test run in UTC.
 */

type DateOperator =
  | "after"
  | "before"
  | "between"
  | "empty"
  | "is"
  | "notEmpty"
  | "onOrAfter"
  | "onOrBefore"
  | "relative";

/** Operators appear in this order in the date editor. */
const DATE_OPERATORS: readonly { label: string; value: DateOperator }[] = [
  { label: "Is", value: "is" },
  { label: "Is before", value: "before" },
  { label: "Is after", value: "after" },
  { label: "Is on or before", value: "onOrBefore" },
  { label: "Is on or after", value: "onOrAfter" },
  { label: "Is between", value: "between" },
  { label: "Is relative to today", value: "relative" },
  { label: "Is empty", value: "empty" },
  { label: "Is not empty", value: "notEmpty" },
];

/** An operator as a badge or trigger reads it: `is before`. */
function dateOperatorLabel(op: DateOperator): string {
  const label = DATE_OPERATORS.find((item) => item.value === op)?.label ?? "";
  return label.charAt(0).toLowerCase() + label.slice(1);
}

/** The operators that compare against one date. */
const SINGLE: readonly DateOperator[] = [
  "is",
  "before",
  "after",
  "onOrBefore",
  "onOrAfter",
];

type RelativeUnit = "day" | "month" | "week" | "year";

/**
 * A rule relative to today. `Past` counts back from today, today included;
 * `This` is the calendar period today falls in.
 */
type Relative =
  | { count: number; dir: "past"; unit: RelativeUnit }
  | { dir: "this"; unit: RelativeUnit };

/** The filter, whole. `after` is the date the single-date operators read. */
interface DateFilter {
  after: string;
  before: string;
  op: DateOperator;
  /** A relative rule as the URL writes it — `past.7.day`, `this.week` — or `""`. */
  rel: string;
}

const EMPTY_DATE_FILTER: DateFilter = {
  after: "",
  before: "",
  op: "between",
  rel: "",
};

/** The rule a relative filter starts with when nothing else says. */
const DEFAULT_RELATIVE: Relative = { dir: "this", unit: "week" };

// ---------------------------------------------------------------------------
// Local dates
// ---------------------------------------------------------------------------

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A local date as `YYYY-MM-DD`. */
function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * `YYYY-MM-DD` as local midnight, or `null` for anything else — including a
 * well-formed string naming a day that does not exist, like `2026-02-30`,
 * which `Date` would otherwise roll over into March.
 */
function fromIsoDate(value: string): Date | null {
  const match = ISO_DATE.exec(value);
  if (!match) {
    return null;
  }
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Calendar days, not 24-hour steps: a DST day is 23 or 25 hours long. */
function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** The same day `months` back, clamped: 31 Mar minus a month is 28/29 Feb. */
function monthsBack(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() - months, 1);
  const day = Math.min(
    date.getDate(),
    daysInMonth(target.getFullYear(), target.getMonth())
  );
  return new Date(target.getFullYear(), target.getMonth(), day);
}

// ---------------------------------------------------------------------------
// Relative rules
// ---------------------------------------------------------------------------

const RELATIVE_PARAM =
  /^(past)\.(\d{1,3})\.(day|week|month|year)$|^(this)\.(day|week|month|year)$/;

/** `past.7.day` / `this.week` as a rule, or `null` when it is not one. */
function parseRelative(value: string): Relative | null {
  const match = RELATIVE_PARAM.exec(value);
  if (!match) {
    return null;
  }
  if (match[1]) {
    const count = Number(match[2]);
    return count >= 1
      ? { count, dir: "past", unit: match[3] as RelativeUnit }
      : null;
  }
  return { dir: "this", unit: match[5] as RelativeUnit };
}

function relativeToParam(rel: Relative): string {
  return rel.dir === "past"
    ? `past.${rel.count}.${rel.unit}`
    : `this.${rel.unit}`;
}

/** `Past 7 days`, `Past week`, `This month`, `Today`. */
function relativeLabel(rel: Relative): string {
  if (rel.dir === "this") {
    return rel.unit === "day" ? "Today" : `This ${rel.unit}`;
  }
  return rel.count === 1
    ? `Past ${rel.unit}`
    : `Past ${rel.count} ${rel.unit}s`;
}

/**
 * The days a rule covers on `today`, both ends included.
 *
 * `Past 7 days` is seven calendar days ending today. Notion's runs eight — its
 * "past week" on the 10th starts on the 3rd — which is a day more than the
 * label says. Weeks start on Monday, as the calendar does.
 */
function resolveRelative(
  rel: Relative,
  today: Date
): { after: string; before: string } {
  const range = (from: Date, to: Date) => ({
    after: toIsoDate(from),
    before: toIsoDate(to),
  });
  const year = today.getFullYear();
  const month = today.getMonth();

  if (rel.dir === "this") {
    switch (rel.unit) {
      case "day":
        return range(today, today);
      case "week": {
        // getDay() is 0 for Sunday; Monday starts the week.
        const monday = addDays(today, -((today.getDay() + 6) % 7));
        return range(monday, addDays(monday, 6));
      }
      case "month":
        return range(new Date(year, month, 1), new Date(year, month + 1, 0));
      default:
        return range(new Date(year, 0, 1), new Date(year, 11, 31));
    }
  }

  switch (rel.unit) {
    case "day":
      return range(addDays(today, -(rel.count - 1)), today);
    case "week":
      return range(addDays(today, -(7 * rel.count - 1)), today);
    case "month":
      return range(addDays(monthsBack(today, rel.count), 1), today);
    default:
      return range(addDays(monthsBack(today, 12 * rel.count), 1), today);
  }
}

// ---------------------------------------------------------------------------
// Presets
// ---------------------------------------------------------------------------

interface DatePreset {
  label: string;
  rel: Relative;
}

/** Presets are rules: a label and the relative filter it sets. */
function datePresets(rules: readonly Relative[]): DatePreset[] {
  return rules.map((rel) => ({ label: relativeLabel(rel), rel }));
}

/** The preset a filter is exactly, if any. */
function presetFor(
  filter: DateFilter,
  presets: readonly DatePreset[]
): DatePreset | null {
  if (filter.op !== "relative") {
    return null;
  }
  return (
    presets.find((preset) => relativeToParam(preset.rel) === filter.rel) ?? null
  );
}

/** A preset as a filter. */
function presetFilter(preset: DatePreset): DateFilter {
  return {
    after: "",
    before: "",
    op: "relative",
    rel: relativeToParam(preset.rel),
  };
}

// ---------------------------------------------------------------------------
// Reading a filter
// ---------------------------------------------------------------------------

/** The rule a relative filter holds, falling back to the default one. */
function relativeOf(filter: DateFilter): Relative {
  return parseRelative(filter.rel) ?? DEFAULT_RELATIVE;
}

/** Whether the filter narrows anything. */
function isDateFilterSet(filter: DateFilter): boolean {
  switch (filter.op) {
    case "empty":
    case "notEmpty":
      return true;
    case "relative":
      return parseRelative(filter.rel) !== null;
    case "between":
      return Boolean(filter.after || filter.before);
    default:
      return Boolean(filter.after);
  }
}

/**
 * The days a filter highlights on a calendar — the range a rule resolves to,
 * or the picked dates — or `null` when there is nothing to show.
 */
function highlightOf(
  filter: DateFilter,
  today: Date
): { after: string; before: string } | null {
  if (filter.op === "relative") {
    const rel = parseRelative(filter.rel);
    return rel ? resolveRelative(rel, today) : null;
  }
  if (filter.op === "between") {
    return filter.after || filter.before
      ? {
          after: filter.after || filter.before,
          before: filter.before || filter.after,
        }
      : null;
  }
  if (SINGLE.includes(filter.op) && filter.after) {
    return { after: filter.after, before: filter.after };
  }
  return null;
}

/**
 * Whether a row's date (`YYYY-MM-DD`, or `""` for none) passes. An operator
 * with nothing picked narrows nothing, the same as every other filter.
 */
function matchesDate(value: string, filter: DateFilter, today: Date): boolean {
  const { after, before, op } = filter;
  switch (op) {
    case "empty":
      return value === "";
    case "notEmpty":
      return value !== "";
    case "relative": {
      const rel = parseRelative(filter.rel);
      if (!rel) {
        return true;
      }
      const range = resolveRelative(rel, today);
      return value >= range.after && value <= range.before;
    }
    case "between":
      return (!after || value >= after) && (!before || value <= before);
    default:
      if (!after) {
        return true;
      }
      if (op === "is") {
        return value === after;
      }
      if (op === "before") {
        return value !== "" && value < after;
      }
      if (op === "after") {
        return value > after;
      }
      if (op === "onOrBefore") {
        return value !== "" && value <= after;
      }
      return value >= after;
  }
}

/**
 * What the pill reads after its label, or `null` when unset. `is`,
 * `is between` and a rule go unsaid — a single date, a range and `Past 7 days`
 * each say what they are — so only a qualifier earns words, which is
 * `dateQualifier`'s job.
 */
function dateFilterValue(filter: DateFilter): string | null {
  if (!isDateFilterSet(filter)) {
    return null;
  }
  switch (filter.op) {
    case "empty":
      return "Empty";
    case "notEmpty":
      return "Not empty";
    case "relative":
      return relativeLabel(relativeOf(filter));
    default:
      return dateOperand(filter);
  }
}

/** The operator the pill names, when it is not one that goes unsaid. */
function dateQualifier(filter: DateFilter): string | null {
  if (!isDateFilterSet(filter)) {
    return null;
  }
  return ["before", "after", "onOrBefore", "onOrAfter"].includes(filter.op)
    ? dateOperatorLabel(filter.op)
    : null;
}

/**
 * The value with its operator taken out, for a row that shows the operator as
 * a badge of its own — `Created [is before] 2026-07-01`. `null` where there is
 * no value to show beside the badge (`is empty`).
 */
function dateOperand(filter: DateFilter): string | null {
  if (!isDateFilterSet(filter)) {
    return null;
  }
  switch (filter.op) {
    case "empty":
    case "notEmpty":
      return null;
    case "relative":
      return relativeLabel(relativeOf(filter));
    case "between": {
      const { after, before } = filter;
      if (after && before) {
        return after === before ? after : `${after} – ${before}`;
      }
      return after ? `${after} – any` : `any – ${before}`;
    }
    default:
      return filter.after;
  }
}

// ---------------------------------------------------------------------------
// Changing a filter
// ---------------------------------------------------------------------------

/**
 * Switching operator, as the new filter. Each drops what it does not read, so
 * nothing narrows the table that the label no longer mentions — the rule
 * `setAmountOp` keeps — but the date you were looking at carries over: a range
 * switched to `is before` keeps its start, a rule switched to `is between`
 * becomes the dates it covers today.
 */
function setDateOperator(
  filter: DateFilter,
  op: DateOperator,
  today: Date
): DateFilter {
  const shown = highlightOf(filter, today);
  if (op === "empty" || op === "notEmpty") {
    return { after: "", before: "", op, rel: "" };
  }
  if (op === "relative") {
    const rel =
      filter.op === "relative" ? filter.rel : relativeToParam(DEFAULT_RELATIVE);
    return { after: "", before: "", op, rel };
  }
  if (op === "between") {
    return {
      after: shown?.after ?? "",
      before: shown?.before ?? "",
      op,
      rel: "",
    };
  }
  return { after: shown?.after ?? "", before: "", op, rel: "" };
}

/**
 * A tap on the calendar in `Between` mode.
 *
 * One tap is a day, a second makes it a range (in whichever order they came),
 * and a tap on a finished range starts again. react-day-picker's own range
 * logic instead moves whichever end is nearer, so a third tap quietly
 * shortens the range you had; and its reset option starts a range with an
 * open end, which — since the drawer applies live — would show every row after
 * that day until the second tap. This never leaves an end open that you did
 * not open.
 */
function nextBetween(
  bounds: { after: string; before: string },
  day: string
): { after: string; before: string } {
  const { after, before } = bounds;
  if (after && before && after !== before) {
    return { after: day, before: day };
  }
  const held = after || before;
  if (!held) {
    return { after: day, before: day };
  }
  if (held === day) {
    return after && before
      ? { after: "", before: "" }
      : { after: day, before: day };
  }
  return held < day
    ? { after: held, before: day }
    : { after: day, before: held };
}

/**
 * A tap on the calendar. The single-date operators set their date, and
 * tapping the date already set takes it off; a rule gives way to the day
 * tapped, as `is` — the calendar is where you go to name a day.
 */
function tapDay(filter: DateFilter, day: string): DateFilter {
  switch (filter.op) {
    case "between":
      return { ...nextBetween(filter, day), op: "between", rel: "" };
    case "relative":
    case "empty":
    case "notEmpty":
      return { after: day, before: "", op: "is", rel: "" };
    default:
      return {
        after: filter.after === day ? "" : day,
        before: "",
        op: filter.op,
        rel: "",
      };
  }
}

/**
 * One applied filter. Text and number filters keep what was typed in
 * `values`; a date filter keeps the shared date filter's state in `date`.
 */
interface AppliedFilter {
  date?: DateFilter;
  key: string;
  operator: string;
  values: string[];
}

interface FilterOption {
  icon?: ReactNode;
  label: string;
  value: string;
}

interface BaseField {
  icon: LucideIcon;
  key: string;
  keywords?: string[];
  label: string;
  /** How the operator reads after the label: "Owner is …". */
  operators: [FilterOption, ...FilterOption[]];
}

/** Pick any number of values: Owner, Stage, Source. */
interface ManyField<Row> extends BaseField {
  formatSummary?: (values: string[]) => string;
  kind: "many";
  options: FilterOption[];
  read: (row: Row) => string;
  /** Optional custom picker for selections such as remote destinations. */
  renderValues?: (
    values: string[],
    onChange: (values: string[]) => void
  ) => ReactNode;
}

/** Pick one value from a short list: Quiet for. */
interface OneField<Row> extends BaseField {
  kind: "one";
  options: FilterOption[];
  /** Return to the field list immediately after choosing a value. */
  returnOnSelect?: boolean;
  test: (row: Row, value: string) => boolean;
}

/** Type some text: Company, Contact, Next step. */
interface TextField<Row> extends BaseField {
  kind: "text";
  placeholder: string;
  read: (row: Row) => string;
}

/** A number with bounds: Value. */
interface NumberField<Row> extends BaseField {
  format: (value: number) => string;
  kind: "number";
  read: (row: Row) => number;
}

/** A date with comparison operators, a calendar and presets. */
interface DateField<Row> extends Omit<BaseField, "operators"> {
  kind: "date";
  operators: [];
  presets: DatePreset[];
  /** The date as `YYYY-MM-DD` in local time, as the date filter reads it. */
  read: (row: Row) => string;
}

/** Yes or no, as a checkbox: Upsell, Has website. */
interface CheckField<Row> extends BaseField {
  kind: "check";
  read: (row: Row) => boolean;
}

type FilterField<Row = never> =
  | ManyField<Row>
  | OneField<Row>
  | TextField<Row>
  | NumberField<Row>
  | DateField<Row>
  | CheckField<Row>;

const GROUP_SEPARATOR = /,/g;
const DECIMAL = /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?$|^[+-]?\.\d+$/;

const bound = (raw: string | undefined) => {
  if (raw === undefined || !DECIMAL.test(raw.trim())) {
    return null;
  }
  const value = Number(raw.replace(GROUP_SEPARATOR, ""));
  return Number.isFinite(value) ? value : null;
};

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

function summarizeNumber(
  field: NumberField<never>,
  filter: AppliedFilter,
  operator: string
) {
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

/** One model per list. The menu and the rows share the same field definitions. */
function createFilterModel<Row>(
  fields: readonly FilterField<Row>[],
  today = new Date()
) {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  if (byKey.size !== fields.length || byKey.has("")) {
    throw new Error("Filter keys must be unique and nonempty");
  }
  function fieldOf(key: string): FilterField<Row> {
    const field = byKey.get(key);
    if (!field) {
      throw new Error(`Unknown filter: ${key}`);
    }
    return field;
  }

  /**
   * A new filter of this kind. A checkbox starts checked, so it applies the
   * moment it is added; everything else waits for a value.
   */
  function emptyFilter(key: string): AppliedFilter {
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

  /** Whether a filter narrows anything yet: a value picked, a bound typed. */
  function isComplete(filter: AppliedFilter): boolean {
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

  function matches(row: Row, filter: AppliedFilter): boolean {
    if (!isComplete(filter)) {
      return true;
    }
    const field = fieldOf(filter.key);
    switch (field.kind) {
      case "many": {
        const hit = filter.values.includes(field.read(row));
        return filter.operator === "is-not" ? !hit : hit;
      }
      case "one":
        return field.test(row, filter.values[0]);
      case "check":
        return field.read(row) === (filter.values[0] === "checked");
      case "date":
        return filter.date
          ? matchesDate(field.read(row), filter.date, today)
          : true;
      case "text": {
        const text = field.read(row).toLowerCase();
        const needle = filter.values[0].trim().toLowerCase();
        if (filter.operator === "is") {
          return text === needle;
        }
        const hit = text.includes(needle);
        return filter.operator === "not-contains" ? !hit : hit;
      }
      default:
        return matchesNumber(field.read(row), filter);
    }
  }

  /** "is Ada Okonkwo, Dana Fischer", for the Applied section. */
  function summarize(filter: AppliedFilter): string {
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
      case "number":
        return summarizeNumber(field, filter, operator);
      default: {
        if (field.kind === "many" && field.formatSummary) {
          return field.formatSummary(filter.values);
        }
        const labels = filter.values.map(
          (value) =>
            field.options.find((option) => option.value === value)?.label ??
            value
        );
        return `${operator} ${labels.join(", ")}`;
      }
    }
  }

  return {
    fields,
    today,
    fieldOf,
    emptyFilter,
    isComplete,
    matches,
    summarize,
  };
}
type FilterModel<Row = never> = ReturnType<typeof createFilterModel<Row>>;

/** A Command that sits flush inside the popover. */
const FLUSH_COMMAND = "rounded-none bg-transparent p-0";
/** For rows that end in a summary or a chevron: hides Command's check. */
const NO_CHECK = "[&>svg:last-child]:hidden";

/**
 * The dot shown on a toolbar button while the view differs from how it
 * was saved. It sits at the top corner of the button's last word or count,
 * not the button's, so it reads as part of the label.
 */
function FilterMenuIndicator({
  changed,
  children,
}: {
  changed: boolean;
  children: ReactNode;
}) {
  return (
    // In a narrow view the label is read but not shown, so the dot moves to the
    // button's corner: the button sets `relative` for it.
    <span
      data-slot="filter-menu-indicator"
      className="@max-2xl/filter-toolbar:static relative"
    >
      {children}
      {changed ? (
        <>
          <span
            aria-hidden
            className="absolute -end-1.5 @max-2xl/filter-toolbar:end-1 -top-0.5 @max-2xl/filter-toolbar:top-1 size-1.5 rounded-full bg-warning"
          />
          <span className="sr-only">, not saved</span>
        </>
      ) : null}
    </span>
  );
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab inside a menu. from the last control it wraps to
 * the first, and Shift+Tab the other way. Put it on the popup's onKeyDown.
 */
function cycleTab(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab" || event.defaultPrevented) {
    return;
  }
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(TABBABLE),
  ].filter((item) => item.tabIndex >= 0 && item.getClientRects().length > 0);
  const first = items[0];
  const last = items.at(-1);
  if (!(first && last)) {
    return;
  }
  const active = document.activeElement;
  if (event.shiftKey ? active === first : active === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/** Below Tailwind's `sm` breakpoint, where the toolbar turns to icons. */
const PHONE = "(max-width: 39.999rem)";

/**
 * Where a toolbar menu opens: a popover under its button on a desktop, a
 * bottom sheet on a phone, where a 320px popover under a 32px button leaves
 * the thumb reaching across the screen. The pages inside are the same.
 */
function FilterMenuSurface({
  children,
  className,
  label,
  onOpenChange,
  onOpenChangeComplete,
  open,
  trigger,
  triggerContent,
}: {
  children: ReactNode;
  /** The popover's classes: its width. The sheet is always full width. */
  className: string;
  /** The sheet's name for screen readers; the popover is named by its button. */
  label: string;
  onOpenChange?: (open: boolean) => void;
  /**
   * After the open or close animation ends. Reset a menu's pages here, not
   * in onOpenChange, or it changes page while it is still fading out.
   */
  onOpenChangeComplete?: (open: boolean) => void;
  open?: boolean;
  trigger: ReactElement;
  triggerContent: ReactNode;
}) {
  // The server has no screen, so it renders the popover and a phone swaps in
  // the sheet as it hydrates. The trigger is the same either way, so nothing
  // visible moves.
  const phone = useMediaQuery(PHONE);
  if (phone) {
    return (
      <Drawer
        onOpenChange={onOpenChange}
        onOpenChangeComplete={onOpenChangeComplete}
        open={open}
      >
        <DrawerTrigger render={trigger}>{triggerContent}</DrawerTrigger>
        {/* Nothing takes focus as the sheet opens: a focused search would
            raise the keyboard over it before anyone asked to type. */}
        <DrawerContent initialFocus={false} onKeyDown={cycleTab}>
          <DrawerTitle className="sr-only">{label}</DrawerTitle>
          <div
            data-slot="filter-menu-surface"
            className="flex min-h-0 flex-col px-2 pt-2 pb-4"
          >
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Popover
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      open={open}
    >
      <PopoverTrigger render={trigger}>{triggerContent}</PopoverTrigger>
      <PopoverContent
        aria-label={label}
        align="end"
        className={className}
        onKeyDown={cycleTab}
      >
        <div data-slot="filter-menu-surface" className="contents">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** A page stack: the root is `null`. */
function useFilterMenuPages<Page>() {
  const [stack, setStack] = useState<Page[]>([]);
  // +1 when a page opens, -1 when Back returns, so the slide has a side.
  const direction = useRef<1 | -1>(1);
  const push = useCallback((page: Page) => {
    direction.current = 1;
    setStack((current) => [...current, page]);
  }, []);
  const back = useCallback(() => {
    direction.current = -1;
    setStack((current) => current.slice(0, -1));
  }, []);
  const reset = useCallback(() => setStack([]), []);
  return {
    back,
    direction: direction.current,
    page: stack.at(-1) ?? null,
    push,
    reset,
  };
}

/** A CSS time token in ms. Browsers report "125ms" as ".125s". */
function toMs(value: string, fallback: number) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return value.trim().endsWith("ms") ? number : number * 1000;
}

/** The popover or sheet a menu page sits in, whose height follows the page. */
const SURFACE = '[data-slot="popover-content"], [data-slot="drawer-content"]';
const GROWING = "menu-page-height";

/**
 * Eases the surface from the old page's height to the new one's, on the
 * same tokens as the slide, instead of snapping. The surface clips while it
 * grows, and remembers the new height when it is done.
 */
function growSurface(
  surface: HTMLElement | null,
  timing: KeyframeAnimationOptions,
  settled: { current: number | null }
) {
  if (!surface) {
    return;
  }
  // Already growing: carry on from where it is now, not from where it began.
  const growing = surface.getAnimations().find((a) => a.id === GROWING);
  const from = growing
    ? surface.getBoundingClientRect().height
    : settled.current;
  growing?.cancel();
  const to = surface.offsetHeight;
  if (from === null || Math.abs(to - from) <= 1) {
    return;
  }
  const overflow = surface.style.overflow;
  surface.style.overflow = "hidden";
  const animation = surface.animate(
    [{ height: `${from}px` }, { height: `${to}px` }],
    timing
  );
  animation.id = GROWING;
  const done = () => {
    surface.style.overflow = overflow;
    settled.current = surface.offsetHeight;
  };
  animation.addEventListener("finish", done);
  animation.addEventListener("cancel", done);
}

/**
 * The row that opened a page is gone, and focus with it. Put it where the
 * keyboard works, in this order: the page's search, its list (where the
 * arrow keys move and Enter picks), or its first field. A page that wants
 * its field first, such as a new view's name, autofocuses it. On a touch
 * screen a focused search would raise the keyboard over the sheet before
 * anyone asked to type, so the list takes focus there.
 */
function focusPage(node: HTMLElement) {
  if (node.contains(document.activeElement)) {
    return;
  }
  const touch = window.matchMedia?.("(pointer: coarse)")?.matches;
  const order = touch
    ? ["[cmdk-list]"]
    : ["[cmdk-input]", "[cmdk-list]", "input:not([type=hidden])"];
  const target = order
    .map((selector) => node.querySelector<HTMLElement>(selector))
    .find(Boolean);
  target?.focus({ preventScroll: true });
}

/**
 * Stops a page's slide, and its surface's growth, if one is still running.
 * Returns whether anything was.
 */
function stopMotion(node: HTMLElement) {
  const running = [
    ...node.getAnimations(),
    ...(node
      .closest<HTMLElement>(SURFACE)
      ?.getAnimations()
      .filter((animation) => animation.id === GROWING) ?? []),
  ];
  for (const animation of running) {
    animation.cancel();
  }
  return running.length > 0;
}

/**
 * Slides its content in from the side it came from whenever `pageKey`
 * changes, on the motion tokens. Under reduced motion the page appears in
 * place: script-run motion is out of reach of the stylesheet's
 * reduced-motion rule, so it checks the preference itself.
 */
function FilterMenuPage({
  children,
  direction,
  pageKey,
}: {
  children: ReactNode;
  direction: 1 | -1;
  pageKey: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  // Whether the last press inside the menu was a key. A page opened from the
  // keyboard appears at once: keyboard navigation is repeated too often to
  // wait on motion.
  const byKeyboard = useRef(false);
  // The surface's height as it last settled, so a page change knows where
  // it is growing from: the new page is already laid out when the effect
  // below runs, and the observer has not reported it yet.
  const settled = useRef<number | null>(null);
  useEffect(() => {
    const surface = ref.current?.closest<HTMLElement>(SURFACE);
    if (!surface) {
      return;
    }
    const observer = new ResizeObserver(() => {
      if (!surface.getAnimations?.().some((a) => a.id === GROWING)) {
        settled.current = surface.offsetHeight;
      }
    });
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const onKey = () => {
      byKeyboard.current = true;
    };
    const onPointer = () => {
      byKeyboard.current = false;
    };
    node.addEventListener("keydown", onKey, true);
    node.addEventListener("pointerdown", onPointer, true);
    return () => {
      node.removeEventListener("keydown", onKey, true);
      node.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per page
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    focusPage(node);
    if (first.current) {
      first.current = false;
      return;
    }
    // A slide still running means pages are changing faster than it plays:
    // stop it and show this page as it is, rather than flash back to
    // transparent and start again.
    if (
      typeof node.getAnimations !== "function" ||
      typeof node.animate !== "function" ||
      stopMotion(node)
    ) {
      return;
    }
    if (
      byKeyboard.current ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }
    const tokens = getComputedStyle(node);
    const timing = {
      duration: toMs(tokens.getPropertyValue("--duration-fast"), 125),
      easing:
        tokens.getPropertyValue("--ease-ks-out").trim() ||
        "cubic-bezier(0.23, 1, 0.32, 1)",
    };
    // Forward is toward the inline end, so the sign flips right to left.
    const side = tokens.direction === "rtl" ? -direction : direction;
    node.animate(
      [
        { opacity: 0, translate: `${side * 12}px 0` },
        { opacity: 1, translate: "0 0" },
      ],
      timing
    );
    growSurface(node.closest<HTMLElement>(SURFACE), timing, settled);
  }, [pageKey]);
  return (
    <div
      data-slot="filter-menu-page"
      className="flex min-h-0 flex-col"
      ref={ref}
    >
      {children}
    </div>
  );
}

/**
 * A page's header: Back, the title, and room for the page's own controls
 * (an operator picker, a remove button) at the end.
 */
function FilterMenuPageHeader({
  children,
  onBack,
  title,
}: {
  children?: ReactNode;
  onBack: () => void;
  title: ReactNode;
}) {
  return (
    // Filter header with no divider, the label muted and the
    // operator beside it in bold, the actions at the end. 32px, the height
    // of the rows under it.
    <div
      data-slot="filter-menu-page-header"
      className="flex h-(--ks-control-sm,2rem) shrink-0 items-center gap-1 pe-0.5"
    >
      <Button
        aria-label="Back"
        className="text-muted-foreground"
        onClick={onBack}
        size="icon-xs"
        variant="ghost"
      >
        <BackIcon aria-hidden />
      </Button>
      <span className="min-w-0 truncate text-muted-foreground text-sm">
        {title}
      </span>
      {children}
    </div>
  );
}

type Update = (patch: Partial<AppliedFilter>) => void;

interface FilterMenuPanelProps {
  /** Whether the filters differ from the view's saved ones. */
  changed?: boolean;
  filters: AppliedFilter[];
  model: FilterModel;
  onChange: (next: AppliedFilter[]) => void;
  /** Handle Clear all separately from removing the last filter. */
  onClear?: () => void;
  /** Inside the View menu: Back from the list returns to the View page. */
  onExit?: () => void;
  onReset?: () => void;
  onSave?: () => void;
}

/** A filter opened but never given a value goes away when its menu closes. */
function pruneFilters(
  { isComplete }: FilterModel,
  filters: AppliedFilter[],
  onChange: (next: AppliedFilter[]) => void
) {
  const applied = filters.filter(isComplete);
  if (applied.length !== filters.length) {
    onChange(applied);
  }
}

/**
 * The Filter button and its menu. The button turns to the active style with
 * a count once a filter applies, and shows a dot while the filters differ
 * from the view's saved ones, so neither is ever out of sight.
 */
interface FilterMenuProps extends Omit<FilterMenuPanelProps, "onExit"> {
  /** Applied to the trigger. */
  className?: string;
  /** Accessible name of the popover and drawer. Defaults to the trigger label. */
  dialogLabel?: string;
  disabled?: boolean;
  /** Visible trigger text and accessible name of the mobile drawer. */
  label?: string;
}

function FilterMenu({
  label = "Filter",
  dialogLabel = label,
  className,
  disabled,
  ...props
}: FilterMenuProps) {
  const {
    changed = false,
    filters,
    onChange,
    model: { isComplete },
  } = props;
  const applied = filters.filter(isComplete);
  // Unfinished rows go once the menu has faded out, so they don't vanish
  // mid-fade, and the faded menu unmounts, so it reopens on its list. A
  // reopen during the fade cancels the close, and Base UI then never reports
  // it complete, so the menu prunes and remounts the panel as it opens.
  const closing = useRef(false);
  const [session, setSession] = useState(0);
  return (
    <FilterMenuSurface
      className="w-80 overflow-hidden p-1"
      label={dialogLabel}
      onOpenChange={(next) => {
        if (next && closing.current) {
          pruneFilters(props.model, filters, onChange);
          setSession((count) => count + 1);
        }
        closing.current = !next;
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          closing.current = false;
          pruneFilters(props.model, filters, onChange);
        }
      }}
      trigger={
        <Button
          // In a narrow view the toolbar shares the views row, so the button is its
          // icon, plus the count once a filter applies. No gap then: the
          // dot's wrapper is still a flex item, and the gap beside it would
          // push the icon off center.
          data-slot="filter-menu"
          disabled={disabled}
          className={mergeClassName(
            applied.length
              ? "relative @max-2xl/filter-toolbar:px-2"
              : "relative @max-2xl/filter-toolbar:w-8 @max-2xl/filter-toolbar:gap-0 @max-2xl/filter-toolbar:px-0",
            className
          )}
          size="sm"
          variant={applied.length ? "secondary" : "outline"}
        />
      }
      triggerContent={
        <>
          <FilterIcon aria-hidden />
          {applied.length ? (
            <>
              <span className="@max-2xl/filter-toolbar:sr-only">{label}</span>
              <FilterMenuIndicator changed={changed}>
                <span className="text-muted-foreground tabular-nums">
                  {applied.length}
                  <span className="sr-only"> applied</span>
                </span>
              </FilterMenuIndicator>
            </>
          ) : (
            <FilterMenuIndicator changed={changed}>
              <span className="@max-2xl/filter-toolbar:sr-only">{label}</span>
            </FilterMenuIndicator>
          )}
        </>
      }
    >
      <FilterMenuPanel key={session} {...props} />
    </FilterMenuSurface>
  );
}

/**
 * The filter list and a page per filter. The Filter button's menu shows it,
 * and so does the View menu's Filter page: one set of filters, two ways in.
 */
function FilterMenuPanel({
  model,
  changed,
  filters,
  onChange,
  onClear,
  onExit,
  onReset,
  onSave,
}: FilterMenuPanelProps) {
  const { isComplete, emptyFilter } = model;
  const pages = useFilterMenuPages<string>();
  const applied = filters.filter(isComplete);
  const current = pages.page
    ? filters.find((filter) => filter.key === pages.page)
    : undefined;

  const openField = (key: string) => {
    if (!filters.some((filter) => filter.key === key)) {
      onChange([...filters, emptyFilter(key)]);
    }
    pages.push(key);
  };
  const update = (key: string, patch: Partial<AppliedFilter>) =>
    onChange(
      filters.map((filter) =>
        filter.key === key ? { ...filter, ...patch } : filter
      )
    );
  const remove = (key: string) => {
    onChange(filters.filter((filter) => filter.key !== key));
    pages.back();
  };

  return (
    <FilterMenuPage direction={pages.direction} pageKey={pages.page ?? "root"}>
      <div className="contents" data-slot="filter-menu-panel">
        {current ? (
          <FieldPage
            model={model}
            filter={current}
            onBack={pages.back}
            onRemove={() => remove(current.key)}
            onUpdate={(patch) => update(current.key, patch)}
          />
        ) : (
          <RootPage
            model={model}
            applied={applied}
            changed={changed}
            onClear={onClear ?? (() => onChange([]))}
            onExit={onExit}
            onOpen={openField}
            onReset={onReset}
            onSave={onSave}
          />
        )}
      </div>
    </FilterMenuPage>
  );
}

function RootPage({
  model: { fields, fieldOf, summarize },
  applied,
  changed,
  onClear,
  onExit,
  onOpen,
  onReset,
  onSave,
}: {
  model: FilterModel;
  applied: AppliedFilter[];
  changed?: boolean;
  onClear: () => void;
  onExit?: () => void;
  onOpen: (key: string) => void;
  onReset?: () => void;
  onSave?: () => void;
}) {
  const appliedKeys = new Set(applied.map((filter) => filter.key));
  const rest = fields.filter((field) => !appliedKeys.has(field.key));
  return (
    <>
      {onExit ? <FilterMenuPageHeader onBack={onExit} title="Filter" /> : null}
      <Command className={FLUSH_COMMAND} loop>
        {/* FilterMenuPage focuses this search with a mouse or keyboard, and the
            list on a touch screen, where focus would raise the keyboard. */}
        <CommandInput placeholder="Filter by…" size="sm" />
        <CommandList label="Filters">
          <CommandEmpty>No filter matches.</CommandEmpty>
          {applied.length ? (
            <>
              <CommandGroup heading="Applied">
                {applied.map((filter) => {
                  const field = fieldOf(filter.key);
                  return (
                    <CommandItem
                      className={NO_CHECK}
                      key={filter.key}
                      keywords={[
                        field.label,
                        ...(field.keywords ?? []),
                        summarize(filter),
                      ]}
                      onSelect={() => onOpen(filter.key)}
                      value={`applied-${field.key}`}
                    >
                      <field.icon aria-hidden />
                      <span className="shrink-0">{field.label}</span>
                      <span
                        className="ms-auto min-w-0 truncate ps-3 text-muted-foreground text-xs"
                        title={summarize(filter)}
                      >
                        {summarize(filter)}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              <CommandSeparator />
            </>
          ) : null}
          <CommandGroup heading={applied.length ? "Add a filter" : undefined}>
            {rest.map((field) => (
              <CommandItem
                className={NO_CHECK}
                key={field.key}
                onSelect={() => onOpen(field.key)}
                keywords={[field.label, ...(field.keywords ?? [])]}
                value={`field-${field.key}`}
              >
                <field.icon aria-hidden />
                {field.label}
              </CommandItem>
            ))}
          </CommandGroup>
          {applied.length || (changed && onSave && onReset) ? (
            <>
              <CommandSeparator />
              <CommandGroup>
                {/* Saved views: keep these filters as the view's own, or
                    go back to the ones it was saved with. */}
                {changed && onSave && onReset ? (
                  <>
                    <CommandItem
                      className={NO_CHECK}
                      onSelect={onSave}
                      value="save-filters"
                    >
                      <SaveIcon aria-hidden />
                      Save for everyone
                    </CommandItem>
                    <CommandItem
                      className={NO_CHECK}
                      onSelect={onReset}
                      value="reset-filters"
                    >
                      <ResetIcon aria-hidden />
                      Reset filters
                    </CommandItem>
                  </>
                ) : null}
                {applied.length ? (
                  <CommandItem
                    className={NO_CHECK}
                    onSelect={onClear}
                    value="clear-all-filters"
                  >
                    <ClearIcon aria-hidden />
                    Clear all filters
                  </CommandItem>
                ) : null}
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
      </Command>
    </>
  );
}

function FieldPage({
  model: { fieldOf, today },
  filter,
  onBack,
  onRemove,
  onUpdate,
}: {
  model: FilterModel;
  filter: AppliedFilter;
  onBack: () => void;
  onRemove: () => void;
  onUpdate: Update;
}) {
  const field = fieldOf(filter.key);
  return (
    <>
      <FilterMenuPageHeader onBack={onBack} title={field.label}>
        {field.kind === "date" ? (
          <OperatorMenu
            label={dateOperatorLabel(filter.date?.op ?? "between")}
            name={field.label}
            onValueChange={(op) =>
              onUpdate({
                date: setDateOperator(
                  filter.date ?? EMPTY_DATE_FILTER,
                  op as DateOperator,
                  today
                ),
                operator: op,
              })
            }
            options={[...DATE_OPERATORS]}
            value={filter.date?.op ?? "between"}
          />
        ) : (
          <FieldOperator field={field} filter={filter} onUpdate={onUpdate} />
        )}
        <FieldActions label={field.label} onRemove={onRemove} />
      </FilterMenuPageHeader>
      <FieldBody
        today={today}
        field={field}
        filter={filter}
        onUpdate={(patch) => {
          onUpdate(patch);
          if (field.kind === "one" && field.returnOnSelect) {
            onBack();
          }
        }}
      />
    </>
  );
}

function FieldBody({
  today,
  field,
  filter,
  onUpdate,
}: {
  today: Date;
  field: FilterField;
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  switch (field.kind) {
    case "number":
      return <NumberValues filter={filter} onUpdate={onUpdate} />;
    case "text":
      return (
        <TextValue
          label={field.label}
          onUpdate={onUpdate}
          placeholder={field.placeholder}
          value={filter.values[0] ?? ""}
        />
      );
    case "date":
      return (
        <DateValues
          today={today}
          field={field}
          filter={filter}
          onUpdate={onUpdate}
        />
      );
    case "check":
      return <CheckValue filter={filter} onUpdate={onUpdate} />;
    default:
      if (field.kind === "many" && field.renderValues) {
        return field.renderValues(filter.values, (values) =>
          onUpdate({ values })
        );
      }
      return <OptionValues field={field} filter={filter} onUpdate={onUpdate} />;
  }
}

/** "⋯" with Delete filter, for the current field. */
function FieldActions({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`More actions for the ${label} filter`}
            className="ms-auto text-muted-foreground"
            size="icon-xs"
            variant="ghost"
          />
        }
      >
        <MoreIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem onClick={onRemove} variant="destructive">
          <RemoveIcon aria-hidden />
          Delete filter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The operator, as a menu when there is a choice and as text when not. */
function FieldOperator({
  field,
  filter,
  onUpdate,
}: {
  field: Exclude<FilterField, { kind: "date" }>;
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const label =
    field.operators.find((entry) => entry.value === filter.operator)?.label ??
    field.operators[0].label;
  if (field.operators.length < 2) {
    return (
      <span className="shrink-0 px-1.5 font-semibold text-sm">{label}</span>
    );
  }
  return (
    <OperatorMenu
      label={label}
      name={field.label}
      onValueChange={(operator) => {
        // Between reads two bounds; the rest read one.
        const values =
          field.kind === "number" && operator !== "between"
            ? filter.values.slice(0, 1)
            : filter.values;
        onUpdate({ operator, values });
      }}
      options={field.operators}
      value={filter.operator}
    />
  );
}

function OperatorMenu({
  label,
  name,
  onValueChange,
  options,
  value,
}: {
  label: string;
  name: string;
  onValueChange: (value: string) => void;
  options: FilterOption[];
  value: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`${name} ${label}. Change how it matches`}
            className="gap-1 px-1.5 font-semibold"
            size="xs"
            variant="ghost"
          />
        }
      >
        {label}
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuRadioGroup
          onValueChange={(next) => onValueChange(String(next))}
          value={value}
        >
          {options.map((entry) => (
            <DropdownMenuRadioItem key={entry.value} value={entry.value}>
              {entry.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A checklist (Owner, Stage, Source) or a pick-one list (Quiet for). */
function OptionValues({
  field,
  filter,
  onUpdate,
}: {
  field: Extract<FilterField, { kind: "many" | "one" }>;
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const many = field.kind === "many";
  const toggle = (value: string) => {
    const on = filter.values.includes(value);
    if (many) {
      onUpdate({
        values: on
          ? filter.values.filter((entry) => entry !== value)
          : [...filter.values, value],
      });
    } else {
      onUpdate({ values: on ? [] : [value] });
    }
  };
  return (
    <Command className={FLUSH_COMMAND} loop>
      {field.options.length > 5 ? (
        <CommandInput
          placeholder={`Search ${field.label.toLowerCase()}…`}
          size="sm"
        />
      ) : null}
      <CommandList label={field.label}>
        <CommandEmpty>Nothing matches.</CommandEmpty>
        <CommandGroup>
          {field.options.map((option) => {
            const on = filter.values.includes(option.value);
            return (
              <CommandItem
                className={cn(
                  "h-auto min-h-8 py-1 [[data-size=compact]_&]:h-auto [[data-size=compact]_&]:min-h-7",
                  many && NO_CHECK
                )}
                data-checked={on}
                key={option.value}
                onSelect={() => toggle(option.value)}
                keywords={[option.label]}
                value={`value-${option.value}`}
              >
                {/* Any number can be picked, so a checkbox at the end, as
                    a multi-select list uses. Single choice keeps Command's
                    check. The row is the control: the box only shows its
                    state. */}
                {option.icon}
                <span
                  data-slot="filter-menu-option-label"
                  className="wrap-anywhere min-w-0 flex-1 whitespace-normal"
                >
                  {option.label}
                </span>
                {many ? (
                  <Checkbox
                    aria-hidden
                    checked={on}
                    className="pointer-events-none"
                    tabIndex={-1}
                  />
                ) : null}
                {on ? <span className="sr-only">, selected</span> : null}
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

/** Company, Contact, Next step: what to look for. */
function TextValue({
  label,
  onUpdate,
  placeholder,
  value,
}: {
  label: string;
  onUpdate: Update;
  placeholder: string;
  value: string;
}) {
  return (
    <div className="p-1">
      <Input
        aria-label={label}
        autoFocus
        onChange={(event) => onUpdate({ values: [event.currentTarget.value] })}
        placeholder={placeholder}
        size="sm"
        value={value}
      />
    </div>
  );
}

/** Value: Min and Max for between, one amount for the rest. */
function NumberValues({
  filter,
  onUpdate,
}: {
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const id = useId();
  const between = filter.operator === "between";
  const [low = "", high = ""] = filter.values;
  const set = (index: 0 | 1, value: string) => {
    const next = [low, high];
    next[index] = value;
    onUpdate({ values: between ? next : [next[0]] });
  };
  return (
    <div className="flex gap-2 p-1">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Label htmlFor={`${id}-low`}>{between ? "Min" : "Amount"}</Label>
        <Input
          autoFocus
          id={`${id}-low`}
          inputMode="decimal"
          onChange={(event) => set(0, event.currentTarget.value)}
          placeholder="0"
          size="sm"
          value={low}
        />
      </div>
      {between ? (
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Label htmlFor={`${id}-high`}>Max</Label>
          <Input
            id={`${id}-high`}
            inputMode="decimal"
            onChange={(event) => set(1, event.currentTarget.value)}
            placeholder="Any"
            size="sm"
            value={high}
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * The
 * calendar shows what the filter covers (a day, a range, or the days a rule
 * resolves to today), and the presets under it set a rule in one tap.
 */
function DateValues({
  today,
  field,
  filter,
  onUpdate,
}: {
  today: Date;
  field: Extract<FilterField, { kind: "date" }>;
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const date = filter.date ?? EMPTY_DATE_FILTER;
  const shown = highlightOf(date, today);
  const start = fromIsoDate(shown?.after ?? "") ?? undefined;
  const end = fromIsoDate(shown?.before ?? "") ?? undefined;
  const [month, setMonth] = useState<Date>(() => end ?? start ?? today);
  const active = presetFor(date, field.presets);
  const apply = (next: DateFilter) => {
    const range = highlightOf(next, today);
    const to = fromIsoDate(range?.before ?? "");
    if (to) {
      setMonth(to);
    }
    onUpdate({ date: next, operator: next.op });
  };
  const onDay = (day: Date | undefined) => {
    if (day) {
      apply(tapDay(date, toIsoDate(day)));
    }
  };
  if (date.op === "empty" || date.op === "notEmpty") {
    return (
      <p className="px-2 pt-1 pb-2 text-muted-foreground text-sm">
        {date.op === "empty"
          ? "Matches rows without a date."
          : "Matches rows with a date."}
      </p>
    );
  }
  const calendar = {
    captionLayout: "dropdown" as const,
    className: "mx-auto bg-transparent p-0 [--cell-size:--spacing(9)]",
    endMonth: new Date(today.getFullYear() + 2, 11, 1),
    fixedWeeks: true,
    month,
    onMonthChange: setMonth,
    startMonth: new Date(today.getFullYear() - 5, 0, 1),
    today,
    weekStartsOn: 1 as const,
  };
  return (
    <div className="pb-1">
      {date.op === "between" || date.op === "relative" ? (
        <Calendar
          {...calendar}
          mode="range"
          onSelect={(_range, day) => onDay(day)}
          selected={start ? { from: start, to: end } : undefined}
        />
      ) : (
        <Calendar
          {...calendar}
          mode="single"
          onSelect={(_day, day) => onDay(day)}
          selected={start}
        />
      )}
      <fieldset className="mt-2 border-border-muted border-t px-2 pt-2.5">
        <legend className="sr-only">Presets</legend>
        <div className="flex flex-wrap gap-2">
          {field.presets.map((preset) => (
            <Toggle
              className="h-(--ks-control-xs,1.5rem) min-w-0 shrink-0 rounded-sm px-2.5 text-xs"
              key={preset.label}
              // Pressing the active preset again keeps it: these are choices.
              onPressedChange={() => apply(presetFilter(preset))}
              pressed={active?.label === preset.label}
              size="sm"
              variant="outline"
            >
              {preset.label}
            </Toggle>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Upsell, Has website: a checkbox, checked to match yes. */
function CheckValue({
  filter,
  onUpdate,
}: {
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const id = useId();
  const checked = filter.values[0] === "checked";
  return (
    <div className="flex items-center gap-2 px-2 pt-1 pb-2">
      <Checkbox
        checked={checked}
        id={id}
        onCheckedChange={(next) =>
          onUpdate({ values: [next ? "checked" : "unchecked"] })
        }
      />
      <Label htmlFor={id}>{checked ? "Checked" : "Not checked"}</Label>
    </div>
  );
}

export type {
  AppliedFilter,
  DateFilter,
  DateOperator,
  DatePreset,
  FilterField,
  FilterMenuPanelProps,
  FilterMenuProps,
  FilterModel,
  FilterOption,
  Relative,
  RelativeUnit,
};
export {
  createFilterModel,
  datePresets,
  FilterMenu,
  FilterMenuIndicator,
  FilterMenuPage,
  FilterMenuPageHeader,
  FilterMenuPanel,
  FilterMenuSurface,
  presetFilter,
  pruneFilters,
  toIsoDate,
  useFilterMenuPages,
};
