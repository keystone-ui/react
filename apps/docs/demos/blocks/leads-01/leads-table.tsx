"use client";

import { Badge, BadgeDot } from "@keystoneui/react/badge";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableColumnResizer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useTableColumnWidths,
} from "@keystoneui/react/table";
import { cn } from "@keystoneui/react/utils";
import {
  Building2 as BuildingIcon,
  CalendarDays as CalendarIcon,
  ChevronDown as ChevronDownIcon,
  Clock as ClockIcon,
  User as ContactIcon,
  CircleDollarSign as DollarIcon,
  Gauge as GaugeIcon,
  History as HistoryIcon,
  type LucideIcon,
  CircleUser as OwnerIcon,
  Megaphone as SourceIcon,
  CircleDot as StageIcon,
  Footprints as StepIcon,
} from "lucide-react";
import { type CSSProperties, useMemo, useState } from "react";
import { GradientAvatar } from "./lead-avatar";
import { money, STAGE } from "./lead-format";
import type { Lead } from "./mock-leads";

export type RowSize = "sm" | "default" | "lg";
export type SortKey =
  | "company"
  | "value"
  | "probability"
  | "expectedClose"
  | "quietFor";
export interface Sort {
  direction: "asc" | "desc";
  key: SortKey;
}

function lastActivity(days: number) {
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }
  return `${days} days ago`;
}

// -----------------------------------------------------------------------------
// Pinned columns
// -----------------------------------------------------------------------------

/**
 * The checkbox, row number and company columns are `pinned`: they stay put
 * while the rest scrolls sideways. Each pinned column after the first starts
 * where the ones before it end: the checkbox is 44px and the number 48px, so
 * the number sits 44px in and the company 92px in.
 *
 * Below `md` all three would take 348px of a 375px screen. The row number
 * goes, the company moves up beside the checkbox and stops at 40% of the
 * screen, so a row keeps its name in view while the rest scrolls under it.
 */
const PIN_CHECK = "w-11 min-w-11";
const PIN_NUMBER = "w-12 min-w-12 [--ks-pin-offset:2.75rem] max-md:hidden";
const PIN_COMPANY =
  "[--ks-pin-offset:5.75rem] max-md:[--ks-pin-offset:2.75rem]";
/** The company's width: as set, or 40% of a phone's screen if that's less. */
const COMPANY_WIDTH = "w-(--company-w) max-md:w-[min(var(--company-w),40vw)]";
/**
 * The table's width is the sum of its columns. On a phone that drops the
 * 48px number and whatever the company gives up to its cap.
 */
const TABLE_WIDTH =
  "w-(--table-w) max-md:w-[calc(var(--table-w)-3rem-var(--company-w)+min(var(--company-w),40vw))]";

// -----------------------------------------------------------------------------
// Footer calculations
// -----------------------------------------------------------------------------

type Calculation = (rows: Lead[]) => string;

const count: Calculation = (rows) => `Count ${rows.length}`;
const unique =
  (pick: (lead: Lead) => string): Calculation =>
  (rows) =>
    `Unique ${new Set(rows.map(pick)).size}`;

interface Column {
  calculate: Calculation;
  cell: (lead: Lead) => React.ReactNode;
  className?: string;
  icon: LucideIcon;
  id: string;
  label: string;
  numeric?: boolean;
  sortKey?: SortKey;
  /** Default width in px; the user can drag it wider or narrower. */
  width: number;
}

const COLUMNS: Column[] = [
  {
    calculate: count,
    cell: (lead) => {
      const stage = STAGE[lead.stage];
      return (
        <span className="flex items-center gap-1.5">
          <Badge variant={stage.variant}>
            <BadgeDot />
            {stage.label}
          </Badge>
          {lead.quietFor >= 7 &&
          lead.stage !== "won" &&
          lead.stage !== "lost" ? (
            <Badge variant="warning">
              <ClockIcon aria-hidden />
              Quiet {lead.quietFor}d
            </Badge>
          ) : null}
        </span>
      );
    },
    width: 224,
    id: "stage",
    icon: StageIcon,
    label: "Stage",
  },
  {
    calculate: (rows) =>
      `Sum ${money.format(rows.reduce((sum, lead) => sum + lead.value, 0))}`,
    cell: (lead) => (
      <>
        {money.format(lead.value)}
        <span className="text-muted-foreground"> / yr</span>
      </>
    ),
    // Start-aligned like the other columns, so the header icon leads its
    // label; tabular figures keep the amounts readable down the column.
    className: "tabular-nums",
    width: 160,
    id: "value",
    icon: DollarIcon,
    label: "Value",
    sortKey: "value",
  },
  {
    calculate: (rows) =>
      `Avg ${Math.round(rows.reduce((sum, lead) => sum + lead.probability, 0) / Math.max(rows.length, 1))}%`,
    cell: (lead) => (
      <span className="flex items-center gap-2.5">
        {/* The percentage beside it is the accessible value; the bar is a
            glance. */}
        <span
          aria-hidden
          className="h-1 w-10 overflow-hidden rounded-full bg-muted"
        >
          <span
            className="block h-full rounded-full bg-primary"
            style={{ width: `${lead.probability}%` }}
          />
        </span>
        <span className="tabular-nums">{lead.probability}%</span>
      </span>
    ),
    width: 144,
    id: "probability",
    icon: GaugeIcon,
    label: "Probability",
    sortKey: "probability",
  },
  {
    calculate: count,
    cell: (lead) => lead.expectedClose,
    width: 144,
    id: "expectedClose",
    icon: CalendarIcon,
    label: "Expected close",
    sortKey: "expectedClose",
  },
  {
    calculate: unique((lead) => lead.contact.name),
    cell: (lead) => (
      <>
        {lead.contact.name}
        <span className="text-muted-foreground"> · {lead.contact.role}</span>
      </>
    ),
    width: 288,
    id: "contact",
    icon: ContactIcon,
    label: "Contact",
  },
  {
    calculate: count,
    cell: (lead) => lead.nextStep,
    width: 256,
    id: "nextStep",
    icon: StepIcon,
    label: "Next step",
  },
  {
    calculate: unique((lead) => lead.source),
    cell: (lead) => lead.source,
    width: 128,
    id: "source",
    icon: SourceIcon,
    label: "Source",
  },
  {
    calculate: unique((lead) => lead.owner),
    cell: (lead) => (
      <span className="flex items-center gap-2">
        <GradientAvatar seed={lead.owner} size="xs" />
        {lead.owner}
      </span>
    ),
    width: 176,
    id: "owner",
    icon: OwnerIcon,
    label: "Owner",
  },
  {
    calculate: count,
    cell: (lead) => lastActivity(lead.quietFor),
    width: 144,
    id: "lastActivity",
    icon: HistoryIcon,
    label: "Last activity",
    sortKey: "quietFor",
  },
];

/** The checkbox (44px) and row-number (48px) columns, which don't resize. */
const PIN_FIXED_WIDTH = 44 + 48;
const MIN_COLUMN_WIDTH = 96;
const DEFAULT_WIDTHS: Record<string, number> = {
  company: 256,
  ...Object.fromEntries(COLUMNS.map((column) => [column.id, column.width])),
};

// -----------------------------------------------------------------------------
// Table
// -----------------------------------------------------------------------------

/** The columns the View menu can show or hide; Company always shows. */
export const TOGGLEABLE_COLUMNS = COLUMNS.map(({ icon, id, label }) => ({
  icon,
  id,
  label,
}));

const NO_HIDDEN: ReadonlySet<string> = new Set();

interface LeadsTableProps {
  /** Column ids to leave out, from the View menu. */
  hiddenColumns?: ReadonlySet<string>;
  /** Opens a lead's record page; rows aren't clickable without it. */
  onOpenLead?: (id: string) => void;
  onSelectedChange: (next: ReadonlySet<string>) => void;
  onSortChange: (next: Sort | null) => void;
  rows: Lead[];
  selected: ReadonlySet<string>;
  size: RowSize;
  sort: Sort | null;
}

function nextDirection(current: "asc" | "desc" | null) {
  if (current === null) {
    return "asc";
  }
  return current === "asc" ? "desc" : null;
}

export function LeadsTable({
  hiddenColumns = NO_HIDDEN,
  onOpenLead,
  onSelectedChange,
  onSortChange,
  rows,
  selected,
  size,
  sort,
}: LeadsTableProps) {
  const [calcs, setCalcs] = useState<ReadonlySet<string>>(new Set());
  const { reset, setWidth, widths } = useTableColumnWidths(DEFAULT_WIDTHS, {
    minWidth: MIN_COLUMN_WIDTH,
  });

  const resizer = (id: string, label: string) => (
    <TableColumnResizer
      aria-label={`Resize ${label} column`}
      minWidth={MIN_COLUMN_WIDTH}
      onReset={() => reset(id)}
      onWidthChange={(width) => setWidth(id, width)}
      width={widths[id]}
    />
  );

  const selectedCount = rows.filter((lead) => selected.has(lead.id)).length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;

  const directionOf = (key: SortKey) =>
    sort?.key === key ? sort.direction : null;

  const toggleSort = (key: SortKey) => {
    const next = nextDirection(directionOf(key));
    onSortChange(next ? { direction: next, key } : null);
  };

  const toggleCalc = (id: string) =>
    setCalcs((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  const sortHead = (
    key: SortKey | undefined,
    label: string,
    Icon: LucideIcon
  ) => {
    // A column can be dragged narrower than its label: the label gives way
    // with an ellipsis, as the cells below do, while the icon and the sort
    // arrow stay.
    const content = (
      <>
        <Icon aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 truncate">{label}</span>
      </>
    );
    return key ? (
      <TableSortButton
        className="min-w-0 max-w-full gap-2"
        direction={directionOf(key)}
        onClick={() => toggleSort(key)}
        revealOnHover
      >
        {content}
      </TableSortButton>
    ) : (
      <span className="inline-flex min-w-0 max-w-full items-center gap-2">
        {content}
      </span>
    );
  };

  const columns = useMemo(
    () => COLUMNS.filter((column) => !hiddenColumns.has(column.id)),
    [hiddenColumns]
  );
  // The last column shown takes whatever width is left, so the table reaches
  // the container's edge with no empty column after it. Its stored width
  // still counts toward the table's width, so it never drops below it.
  const lastColumn = columns.at(-1)?.id;
  const widthOf = (id: string) => (id === lastColumn ? undefined : widths[id]);
  // The fixed checkbox and number columns plus every resizable one, so
  // widening a column scrolls the table instead of squeezing the rest, and at
  // least as wide as the scroll area.
  const shownWidth = columns.reduce(
    (sum, column) => sum + widths[column.id],
    widths.company
  );
  // The rows don't read the column widths (the <col>s and the CSS variables
  // carry them), so dragging a resizer re-renders the header alone, not
  // every row on every pointer move.
  const body = useMemo(
    () => (
      <>
        {/* The last row keeps its divider: the totals sit in their own table,
      docked to the bottom, so nothing else closes the rows off. */}
        <TableBody className="[&>tr:last-child>*]:border-b">
          {rows.map((lead, index) => {
            const isSelected = selected.has(lead.id);
            return (
              <TableRow
                className={cn("group/row", onOpenLead && "cursor-pointer")}
                data-selected={isSelected || undefined}
                key={lead.id}
                // A convenience for the pointer; the company name is the
                // keyboard-reachable way in.
                onClick={onOpenLead ? () => onOpenLead(lead.id) : undefined}
              >
                <TableCell
                  pinned
                  className={PIN_CHECK}
                  // Selecting a row must not open it.
                  onClick={(event) => event.stopPropagation()}
                >
                  <Checkbox
                    aria-label={`Select ${lead.company}`}
                    checked={isSelected}
                    onCheckedChange={(on) => {
                      const next = new Set(selected);
                      if (on) {
                        next.add(lead.id);
                      } else {
                        next.delete(lead.id);
                      }
                      onSelectedChange(next);
                    }}
                  />
                </TableCell>
                <TableCell
                  pinned
                  className={cn(
                    PIN_NUMBER,
                    "text-center text-muted-foreground"
                  )}
                  numeric
                >
                  {index + 1}
                </TableCell>
                <TableCell pinned className={PIN_COMPANY}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <GradientAvatar
                      shape="square"
                      seed={lead.company}
                      size="xs"
                    />
                    {onOpenLead ? (
                      <button
                        className="min-w-0 cursor-pointer truncate rounded-sm text-start hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
                        // Where focus returns when the record closes.
                        data-open-lead={lead.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpenLead(lead.id);
                        }}
                        type="button"
                      >
                        {lead.company}
                      </button>
                    ) : (
                      <span className="truncate">{lead.company}</span>
                    )}
                    {/* At a phone's 40% width the badge would leave the
                      name five letters; the record page still shows it. */}
                    {lead.upsell ? (
                      <Badge
                        className="max-md:hidden"
                        size="sm"
                        variant="outline"
                      >
                        Upsell
                      </Badge>
                    ) : null}
                  </span>
                </TableCell>
                {/* Every column can be dragged narrow, so every cell
                  clips: text ends in an ellipsis, a badge or a bar is
                  cut at the column's edge instead of spilling over. */}
                {columns.map((column) => (
                  <TableCell
                    className={column.className}
                    key={column.id}
                    numeric={column.numeric}
                    truncate
                  >
                    {column.cell(lead)}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </>
    ),
    [rows, columns, selected, onOpenLead, onSelectedChange]
  );

  const tableStyle = { minWidth: "100%" };
  const columnWidths = (
    <colgroup>
      <col className="w-11" />
      <col className="w-12 max-md:hidden" />
      <col className={COMPANY_WIDTH} />
      {columns.map((column) => (
        <col key={column.id} style={{ width: widthOf(column.id) }} />
      ))}
    </colgroup>
  );

  return (
    // One scroll area for the rows and the totals. The tables inside don't
    // scroll themselves (`overflow-visible`), so the sticky header, the
    // pinned columns and the docked footer all pin to this element.
    <div
      className="min-h-0 flex-1 overflow-auto"
      style={
        {
          "--company-w": `${widths.company}px`,
          "--table-w": `${PIN_FIXED_WIDTH + shownWidth}px`,
        } as CSSProperties
      }
    >
      <div className="flex min-h-full w-max min-w-full flex-col">
        <Table
          aria-label="Leads"
          containerClassName="overflow-visible"
          // Column lines: a dense CRM list where the eye follows a column
          // down.
          dividers="grid"
          hoverable
          layout="fixed"
          size={size}
          stickyHeader
          className={TABLE_WIDTH}
          style={tableStyle}
        >
          {columnWidths}
          {/* Row height changes the rows only: the header and the totals keep
              the 40px rung, so the frame holds still while the rows change
              density. */}
          <TableHeader size="default">
            <TableRow>
              <TableHead pinned className={PIN_CHECK}>
                <Checkbox
                  aria-label="Select all leads"
                  checked={allSelected}
                  indeterminate={selectedCount > 0 && !allSelected}
                  onCheckedChange={(on) =>
                    onSelectedChange(
                      on ? new Set(rows.map((lead) => lead.id)) : new Set()
                    )
                  }
                />
              </TableHead>
              <TableHead pinned className={PIN_NUMBER}>
                <span className="sr-only">Row number</span>
              </TableHead>
              <TableHead
                pinned
                className={cn(PIN_COMPANY, COMPANY_WIDTH)}
                sortDirection={directionOf("company")}
              >
                {sortHead("company", "Company", BuildingIcon)}
                {resizer("company", "Company")}
              </TableHead>
              {columns.map((column) => (
                <TableHead
                  className={cn(column.className)}
                  key={column.id}
                  numeric={column.numeric}
                  sortDirection={
                    column.sortKey ? directionOf(column.sortKey) : undefined
                  }
                  style={{ width: widthOf(column.id) }}
                >
                  {sortHead(column.sortKey, column.label, column.icon)}
                  {resizer(column.id, column.label)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          {body}
        </Table>

        {/* Takes the free height, so the totals dock to the bottom of the
            scroll area even when the rows don't fill it. */}
        <div aria-hidden className="flex-1" />

        {/* The totals: a second table sharing the column widths, sticky to
            the bottom while the rows scroll under it. */}
        <Table
          aria-label="Lead totals"
          containerClassName="sticky bottom-0 z-(--z-sticky,30) overflow-visible bg-(--ks-table-surface,var(--background)) print:static"
          dividers="grid"
          layout="fixed"
          size={size}
          className={TABLE_WIDTH}
          style={tableStyle}
        >
          {columnWidths}
          <TableFooter
            size="default"
            className="bg-(--ks-table-surface,var(--background)) font-normal [&>tr]:[--ks-row-bg:var(--ks-table-surface,var(--background))]"
          >
            <TableRow>
              <TableCell pinned className={PIN_CHECK} />
              <TableCell pinned className={PIN_NUMBER} />
              <TableCell pinned className={PIN_COMPANY}>
                <CalculateButton
                  label="Company"
                  onClick={() => toggleCalc("company")}
                  value={calcs.has("company") ? count(rows) : null}
                />
              </TableCell>
              {columns.map((column) => (
                <TableCell key={column.id}>
                  <CalculateButton
                    label={column.label}
                    onClick={() => toggleCalc(column.id)}
                    value={calcs.has(column.id) ? column.calculate(rows) : null}
                  />
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </div>
  );
}

function CalculateButton({
  label,
  onClick,
  value,
}: {
  label: string;
  onClick: () => void;
  value: string | null;
}) {
  return (
    <button
      aria-label={
        value ? `${label}: ${value}. Hide calculation` : `Calculate ${label}`
      }
      className="-mx-1.5 inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-muted-foreground transition-colors duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
      onClick={onClick}
      type="button"
    >
      <ChevronDownIcon
        aria-hidden
        className={cn(
          "size-3.5 shrink-0 transition-[rotate] duration-(--duration-fast) ease-(--ease-ks-out)",
          value && "-rotate-90"
        )}
      />
      <span className={cn("truncate", value && "text-foreground tabular-nums")}>
        {value ?? "Calculate"}
      </span>
    </button>
  );
}
