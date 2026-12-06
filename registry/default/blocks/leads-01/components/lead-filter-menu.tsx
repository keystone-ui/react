"use client";

import {
  ChevronDownIcon,
  X as ClearIcon,
  ListFilter as FilterIcon,
  Ellipsis as MoreIcon,
  Trash2 as RemoveIcon,
  RotateCcw as ResetIcon,
  ArrowDownToLine as SaveIcon,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import {
  DATE_OPERATORS,
  type DateFilter,
  type DateOperator,
  dateOperatorLabel,
  EMPTY_DATE_FILTER,
  fromIsoDate,
  highlightOf,
  presetFilter,
  presetFor,
  setDateOperator,
  tapDay,
  toIsoDate,
} from "@/components/date-filter";
import {
  type AppliedFilter,
  emptyFilter,
  FILTER_FIELDS,
  FILTER_TODAY,
  type FilterField,
  type FilterKey,
  type FilterOption,
  fieldOf,
  isComplete,
  summarize,
} from "@/components/lead-filters";
import {
  ChangedDot,
  FLUSH_COMMAND,
  MenuPage,
  MenuPageHeader,
  MenuSurface,
  NO_CHECK,
  useMenuPages,
} from "@/components/lead-menu-pages";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toggle } from "@/components/ui/toggle";

type Update = (patch: Partial<AppliedFilter>) => void;

interface FilterPanelProps {
  /** Whether the filters differ from the view's saved ones. */
  changed: boolean;
  filters: AppliedFilter[];
  onChange: (next: AppliedFilter[]) => void;
  /** Inside the View menu: Back from the list returns to the View page. */
  onExit?: () => void;
  onReset: () => void;
  onSave: () => void;
}

/** A filter opened but never given a value goes away when its menu closes. */
export function pruneFilters(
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
export function LeadFilterMenu(props: Omit<FilterPanelProps, "onExit">) {
  const { changed, filters, onChange } = props;
  const applied = filters.filter(isComplete);
  // Unfinished rows go once the menu has faded out, so they don't vanish
  // mid-fade, and the faded menu unmounts, so it reopens on its list. A
  // reopen during the fade cancels the close, and Base UI then never reports
  // it complete, so the menu prunes and remounts the panel as it opens.
  const closing = useRef(false);
  const [session, setSession] = useState(0);
  return (
    <MenuSurface
      className="w-80 overflow-hidden p-1"
      label="Filter"
      onOpenChange={(next) => {
        if (next && closing.current) {
          pruneFilters(filters, onChange);
          setSession((count) => count + 1);
        }
        closing.current = !next;
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          closing.current = false;
          pruneFilters(filters, onChange);
        }
      }}
      trigger={
        <Button
          // In a narrow view the toolbar shares the views row, so the button is its
          // icon, plus the count once a filter applies. No gap then: the
          // dot's wrapper is still a flex item, and the gap beside it would
          // push the icon off center.
          className={
            applied.length
              ? "relative @max-2xl/leads:px-2"
              : "relative @max-2xl/leads:w-8 @max-2xl/leads:gap-0 @max-2xl/leads:px-0"
          }
          size="sm"
          variant={applied.length ? "secondary" : "outline"}
        />
      }
      triggerContent={
        <>
          <FilterIcon aria-hidden />
          {applied.length ? (
            <>
              <span className="@max-2xl/leads:sr-only">Filter</span>
              <ChangedDot changed={changed}>
                <span className="text-muted-foreground tabular-nums">
                  {applied.length}
                  <span className="sr-only"> applied</span>
                </span>
              </ChangedDot>
            </>
          ) : (
            <ChangedDot changed={changed}>
              <span className="@max-2xl/leads:sr-only">Filter</span>
            </ChangedDot>
          )}
        </>
      }
    >
      <FilterPanel key={session} {...props} />
    </MenuSurface>
  );
}

/**
 * The filter list and a page per filter. The Filter button's menu shows it,
 * and so does the View menu's Filter page: one set of filters, two ways in.
 */
export function FilterPanel({
  changed,
  filters,
  onChange,
  onExit,
  onReset,
  onSave,
}: FilterPanelProps) {
  const pages = useMenuPages<FilterKey>();
  const applied = filters.filter(isComplete);
  const current = pages.page
    ? filters.find((filter) => filter.key === pages.page)
    : undefined;

  const openField = (key: FilterKey) => {
    if (!filters.some((filter) => filter.key === key)) {
      onChange([...filters, emptyFilter(key)]);
    }
    pages.push(key);
  };
  const update = (key: FilterKey, patch: Partial<AppliedFilter>) =>
    onChange(
      filters.map((filter) =>
        filter.key === key ? { ...filter, ...patch } : filter
      )
    );
  const remove = (key: FilterKey) => {
    onChange(filters.filter((filter) => filter.key !== key));
    pages.back();
  };

  return (
    <MenuPage direction={pages.direction} pageKey={pages.page ?? "root"}>
      {current ? (
        <FieldPage
          filter={current}
          onBack={pages.back}
          onRemove={() => remove(current.key)}
          onUpdate={(patch) => update(current.key, patch)}
        />
      ) : (
        <RootPage
          applied={applied}
          changed={changed}
          onClear={() => onChange([])}
          onExit={onExit}
          onOpen={openField}
          onReset={onReset}
          onSave={onSave}
        />
      )}
    </MenuPage>
  );
}

function RootPage({
  applied,
  changed,
  onClear,
  onExit,
  onOpen,
  onReset,
  onSave,
}: {
  applied: AppliedFilter[];
  changed: boolean;
  onClear: () => void;
  onExit?: () => void;
  onOpen: (key: FilterKey) => void;
  onReset: () => void;
  onSave: () => void;
}) {
  const appliedKeys = new Set(applied.map((filter) => filter.key));
  const rest = FILTER_FIELDS.filter((field) => !appliedKeys.has(field.key));
  return (
    <>
      {onExit ? <MenuPageHeader onBack={onExit} title="Filter" /> : null}
      <Command className={FLUSH_COMMAND} loop>
        {/* MenuPage focuses this search with a mouse or keyboard, and the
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
                      keywords={[summarize(filter)]}
                      onSelect={() => onOpen(filter.key)}
                      value={`applied-${field.label}`}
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
                value={field.label}
              >
                <field.icon aria-hidden />
                {field.label}
              </CommandItem>
            ))}
          </CommandGroup>
          {applied.length || changed ? (
            <>
              <CommandSeparator />
              <CommandGroup>
                {/* Notion's pair: keep these filters as the view's own, or
                    go back to the ones it was saved with. */}
                {changed ? (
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
  filter,
  onBack,
  onRemove,
  onUpdate,
}: {
  filter: AppliedFilter;
  onBack: () => void;
  onRemove: () => void;
  onUpdate: Update;
}) {
  const field = fieldOf(filter.key);
  return (
    <>
      <MenuPageHeader onBack={onBack} title={field.label}>
        {field.kind === "date" ? (
          <LeadOperatorMenu
            label={dateOperatorLabel(filter.date?.op ?? "between")}
            name={field.label}
            onValueChange={(op) =>
              onUpdate({
                date: setDateOperator(
                  filter.date ?? EMPTY_DATE_FILTER,
                  op as DateOperator,
                  FILTER_TODAY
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
      </MenuPageHeader>
      <FieldBody field={field} filter={filter} onUpdate={onUpdate} />
    </>
  );
}

function FieldBody({
  field,
  filter,
  onUpdate,
}: {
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
      return <DateValues field={field} filter={filter} onUpdate={onUpdate} />;
    case "check":
      return <CheckValue filter={filter} onUpdate={onUpdate} />;
    default:
      return <OptionValues field={field} filter={filter} onUpdate={onUpdate} />;
  }
}

/** "⋯" with Delete filter, as admin-01's filter pills do. */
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
  field: FilterField;
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const label =
    field.operators.find((entry) => entry.value === filter.operator)?.label ??
    field.operators[0]?.label ??
    "";
  if (field.operators.length < 2) {
    return (
      <span className="shrink-0 px-1.5 font-semibold text-sm">{label}</span>
    );
  }
  return (
    <LeadOperatorMenu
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

function LeadOperatorMenu({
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
                className={many ? NO_CHECK : undefined}
                data-checked={on}
                key={option.value}
                onSelect={() => toggle(option.value)}
                value={option.label}
              >
                {/* Any number can be picked, so a checkbox at the end, as
                    Notion has it; Quiet for takes one, so it keeps Command's
                    check. The row is the control: the box only shows its
                    state. */}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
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
 * Created, Expected close: admin-01's date filter, on this menu's page. The
 * calendar shows what the filter covers (a day, a range, or the days a rule
 * resolves to today), and the presets under it set a rule in one tap.
 */
function DateValues({
  field,
  filter,
  onUpdate,
}: {
  field: Extract<FilterField, { kind: "date" }>;
  filter: AppliedFilter;
  onUpdate: Update;
}) {
  const date = filter.date ?? EMPTY_DATE_FILTER;
  const shown = highlightOf(date, FILTER_TODAY);
  const start = fromIsoDate(shown?.after ?? "") ?? undefined;
  const end = fromIsoDate(shown?.before ?? "") ?? undefined;
  const [month, setMonth] = useState<Date>(() => end ?? start ?? FILTER_TODAY);
  const active = presetFor(date, field.presets);
  const apply = (next: DateFilter) => {
    const range = highlightOf(next, FILTER_TODAY);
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
        Every lead has this date, so this matches{" "}
        {date.op === "empty" ? "none of them" : "all of them"}.
      </p>
    );
  }
  const calendar = {
    captionLayout: "dropdown" as const,
    className: "mx-auto bg-transparent p-0 [--cell-size:--spacing(9)]",
    endMonth: new Date(FILTER_TODAY.getFullYear() + 2, 11, 1),
    fixedWeeks: true,
    month,
    onMonthChange: setMonth,
    startMonth: new Date(FILTER_TODAY.getFullYear() - 5, 0, 1),
    today: FILTER_TODAY,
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
