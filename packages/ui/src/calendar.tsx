"use client";

import {
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "lucide-react";
import { type ComponentProps, useEffect, useRef } from "react";
import {
  type Chevron,
  type DayButton,
  DayPicker,
  type Dropdown,
  defaultDateLib,
  getDefaultClassNames,
  type Root,
  type WeekNumber,
} from "react-day-picker";
import { Button, buttonVariants } from "./button";
import { NativeSelect } from "./native-select";
import { cn } from "./utils";

// Hoisted to module scope — pure function with no parameters, avoids repeated
// allocations on every render (CalendarDayButton alone renders ~42 instances).
const defaultClassNames = getDefaultClassNames();

// =============================================================================
// react-day-picker slots
//
// Module scope, deliberately. These used to be arrow functions inside
// Calendar's render, so every render handed react-day-picker a brand-new
// component type for each slot, and React unmounted and remounted the whole
// grid on every selection — focus, hover state and any in-flight transition
// were lost. None of them closes over a Calendar prop, so nothing is lost by
// hoisting them.
// =============================================================================

function CalendarRoot({
  className,
  rootRef,
  ...props
}: ComponentProps<typeof Root>) {
  return (
    <div
      className={cn(className)}
      data-slot="calendar"
      ref={rootRef}
      {...props}
    />
  );
}

function CalendarChevron({
  className,
  orientation,
  ...props
}: ComponentProps<typeof Chevron>) {
  if (orientation === "left") {
    return <ChevronLeftIcon className={cn("size-4", className)} {...props} />;
  }

  if (orientation === "right") {
    return <ChevronRightIcon className={cn("size-4", className)} {...props} />;
  }

  return <ChevronDownIcon className={cn("size-4", className)} {...props} />;
}

function CalendarDropdown({
  options,
  className: _className,
  size: htmlSize,
  ...selectProps
}: ComponentProps<typeof Dropdown>) {
  return (
    <NativeSelect htmlSize={htmlSize} size="sm" {...selectProps}>
      {options?.map(({ value, label, disabled }) => (
        <option disabled={disabled} key={value} value={value}>
          {label}
        </option>
      ))}
    </NativeSelect>
  );
}

// A <th>, not a <td>: react-day-picker passes `scope="row"` and
// `role="rowheader"`, which are only valid on a header cell (axe
// `scope-attr-valid`). `week` is the row's data, not an attribute.
function CalendarWeekNumber({
  children,
  week: _week,
  ...props
}: ComponentProps<typeof WeekNumber>) {
  return (
    <th {...props}>
      <div className="flex size-(--cell-size) items-center justify-center text-center">
        {children}
      </div>
    </th>
  );
}

// =============================================================================
// Calendar
// =============================================================================

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  // Six weeks in every month, so paging months never changes the calendar's
  // height. With four to six rows, each page moved whatever sat below the
  // calendar, and a popover opened above its trigger moved its own month
  // buttons out from under the pointer. Next month's days fill the rows.
  fixedWeeks = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  formatters,
  components,
  ...props
}: ComponentProps<typeof DayPicker> & {
  /**
   * The variant to use for the navigation buttons.
   * @default "ghost"
   */
  buttonVariant?: ComponentProps<typeof Button>["variant"];
}) {
  return (
    <DayPicker
      captionLayout={captionLayout}
      className={cn(
        "group/calendar bg-background p-3 [--cell-radius:calc(var(--radius)*0.8)] [--cell-size:--spacing(7.5)] [[data-slot=card-content]_&]:bg-transparent [[data-slot=popover-content]_&]:bg-transparent",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className
      )}
      classNames={{
        // Seven rem-sized columns need ~468px at 200% text: wider than a
        // 320px phone. The calendar stays inside its container and scrolls
        // sideways there, so every day stays reachable; at 100% text it is
        // never wider than its content. `min-w-max` keeps the caption as
        // wide as the grid it scrolls with, so the month and year selects
        // are not squeezed past the nav buttons.
        root: cn("w-fit max-w-full overflow-x-auto", defaultClassNames.root),
        months: cn(
          "relative flex min-w-max flex-col gap-4 md:flex-row",
          defaultClassNames.months
        ),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) select-none p-0 aria-disabled:opacity-50",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) select-none p-0 aria-disabled:opacity-50",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          "flex h-(--cell-size) w-full items-center justify-center gap-1.5 font-medium text-sm",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn("relative", defaultClassNames.dropdown_root),
        dropdown: cn(defaultClassNames.dropdown),
        caption_label: cn(
          "select-none font-medium text-sm",
          captionLayout !== "label" && "hidden",
          defaultClassNames.caption_label
        ),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 select-none rounded-(--cell-radius) font-normal text-[0.8rem] text-muted-foreground",
          defaultClassNames.weekday
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        week_number_header: cn(
          "w-(--cell-size) select-none",
          defaultClassNames.week_number_header
        ),
        week_number: cn(
          "select-none text-[0.8rem] text-muted-foreground",
          defaultClassNames.week_number
        ),
        day: cn(
          "group/day relative aspect-square h-full w-full select-none rounded-(--cell-radius) p-0 text-center has-[:focus-visible]:z-20 [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
          props.showWeekNumber
            ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
            : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
          defaultClassNames.day
        ),
        range_start: cn(
          "relative isolate -z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate -z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end
        ),
        today: cn(
          "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground aria-selected:text-muted-foreground",
          defaultClassNames.outside
        ),
        disabled: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: CalendarRoot,
        Chevron: CalendarChevron,
        Dropdown: CalendarDropdown,
        DayButton: CalendarDayButton,
        WeekNumber: CalendarWeekNumber,
        ...components,
      }}
      formatters={{
        // The short month in the calendar's own `locale` (react-day-picker
        // passes its date library). The runtime's default locale put
        // "Sep" beside French weekdays, and differed between server and
        // browser.
        formatMonthDropdown: (date, dateLib = defaultDateLib) =>
          dateLib.format(date, "LLL"),
        ...formatters,
      }}
      fixedWeeks={fixedWeeks}
      showOutsideDays={showOutsideDays}
      {...props}
    />
  );
}

// =============================================================================
// CalendarDayButton
// =============================================================================

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: ComponentProps<typeof DayButton>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) {
      ref.current?.focus();
    }
  }, [modifiers.focused]);

  return (
    <Button
      className={cn(
        "data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground",
        "data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground",
        "data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground",
        "data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground",
        "dark:active:text-foreground dark:hover:text-foreground",
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-0.5 border-0 p-0 font-normal text-sm leading-none",
        "data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius)",
        "data-[range-middle=true]:rounded-none",
        "data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius)",
        defaultClassNames.day,
        className
      )}
      data-day={day.date.toLocaleDateString()}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      data-range-start={modifiers.range_start}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-slot="calendar-day-button"
      ref={ref}
      size="icon"
      variant="ghost"
      {...props}
    />
  );
}

// =============================================================================
// Exports
// =============================================================================

export { Calendar, CalendarDayButton };
