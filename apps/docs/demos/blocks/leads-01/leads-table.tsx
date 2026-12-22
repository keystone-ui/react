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
  ChevronRight as ChevronRightIcon,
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
import {
  type CSSProperties,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GradientAvatar } from "./lead-avatar";
import { count as countFormat, money, STAGE } from "./lead-format";
import { GROUP_FIELDS, type GroupKey } from "./lead-views";
import { type Lead, leadTags } from "./mock-leads";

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

const count: Calculation = (rows) => `Count ${countFormat.format(rows.length)}`;
const unique =
  (pick: (lead: Lead) => string): Calculation =>
  (rows) =>
    `Unique ${countFormat.format(new Set(rows.map(pick)).size)}`;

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
      // The name in a span of its own: a bare text node in a flex row is
      // clipped mid-glyph, never ellipsized.
      <span className="flex min-w-0 items-center gap-2">
        <GradientAvatar seed={lead.owner} size="xs" />
        <span className="truncate" title={lead.owner}>
          {lead.owner}
        </span>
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
  /**
   * Changes when the rows change by choice (a filter, the sort, the view,
   * the grouping), so they glide to their new places. A search typed letter
   * by letter leaves it alone, and the rows swap at once.
   */
  glideKey?: string;
  /** What the rows are grouped by; `rows` come in section order. */
  group?: GroupKey | null;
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
  glideKey = "",
  group = null,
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
  // Widths survive a reload; double-click a column's edge to reset it.
  const { reset, setWidth, widths } = useTableColumnWidths(DEFAULT_WIDTHS, {
    minWidth: MIN_COLUMN_WIDTH,
    storageKey: "leads-01:column-widths",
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
  const groupField = GROUP_FIELDS.find((field) => field.key === group);
  // Folded sections, by value. A new grouping starts with every one open.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [collapsedFor, setCollapsedFor] = useState(group);
  if (collapsedFor !== group) {
    setCollapsedFor(group);
    setCollapsed(new Set());
  }
  // How many leads each section holds, for its header.
  const counts = useMemo(() => {
    const byValue = new Map<string, number>();
    if (groupField) {
      for (const lead of rows) {
        const value = groupField.of(lead);
        byValue.set(value, (byValue.get(value) ?? 0) + 1);
      }
    }
    return byValue;
  }, [rows, groupField]);
  const toggleSection = useCallback(
    (value: string) =>
      setCollapsed((current) => {
        const next = new Set(current);
        if (next.has(value)) {
          next.delete(value);
        } else {
          next.add(value);
        }
        return next;
      }),
    []
  );

  const body = useMemo(
    () => (
      <>
        {/* The last row keeps its divider: the totals sit in their own table,
      docked to the bottom, so nothing else closes the rows off. */}
        <TableBody className="[&>tr:last-child>*]:border-b">
          {rows.flatMap((lead, index) => {
            // Grouped, a section header comes before the first lead of each
            // value; the rows arrive already in section order.
            const header = sectionHeader({
              collapsed,
              counts,
              field: groupField,
              index,
              onToggle: toggleSection,
              rows,
              span: columns.length + 3,
            });
            // A folded section shows its header and none of its rows.
            if (groupField && collapsed.has(groupField.of(lead))) {
              return [header];
            }
            const isSelected = selected.has(lead.id);
            const tags = leadTags(lead);
            const row = (
              <TableRow
                className={cn("group/row", onOpenLead && "cursor-pointer")}
                data-glide-id={lead.id}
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
                        className="min-w-0 cursor-pointer truncate rounded-sm text-start hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:underline"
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
                    {tags.length > 0 ? (
                      <Badge
                        className="max-md:hidden"
                        title={tags.join(", ")}
                        size="sm"
                        variant="outline"
                      >
                        {tags[0]}
                        {tags.length > 1 ? ` +${tags.length - 1}` : ""}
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
            return [header, row];
          })}
        </TableBody>
      </>
    ),
    [
      rows,
      columns,
      selected,
      onOpenLead,
      onSelectedChange,
      groupField,
      counts,
      collapsed,
      toggleSection,
    ]
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  useRowGlide(
    scrollRef,
    // The rows, their folds and their height: anything that moves them.
    `${rows.map((lead) => lead.id).join()}|${[...collapsed].join()}|${size}`,
    `${glideKey}|${[...collapsed].join()}`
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
    // pinned columns and the docked footer all pin to this element. A flick
    // past its end stops here: down, it would pull the page to refresh; sideways,
    // it would swipe back a page in some browsers.
    <div
      className="min-h-0 flex-1 overflow-auto overscroll-contain"
      ref={scrollRef}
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
        {/* Leave room to scroll the last row above the floating bar. */}
        <div
          aria-hidden
          className={cn("flex-1", selectedCount > 0 && "min-h-20")}
        />

        {/* The totals: a second table sharing the column widths, sticky to
            the bottom while the rows scroll under it. On a phone the strip
            under them covers the home indicator, so the row stays tappable
            above it (the insets need `viewport-fit=cover`). */}
        <Table
          aria-label="Lead totals"
          containerClassName="sticky bottom-0 z-(--z-sticky,30) overflow-visible bg-(--ks-table-surface,var(--background)) pb-[env(safe-area-inset-bottom)] print:static"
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
      className="-mx-1.5 inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-muted-foreground transition-colors duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:bg-muted active:text-foreground"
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

/**
 * The section header before a row, if the row starts a section: grouped
 * rows arrive in section order, so a section starts where the value changes.
 */
function sectionHeader({
  collapsed,
  counts,
  field,
  index,
  onToggle,
  rows,
  span,
}: {
  collapsed: ReadonlySet<string>;
  counts: ReadonlyMap<string, number>;
  field: (typeof GROUP_FIELDS)[number] | undefined;
  index: number;
  onToggle: (value: string) => void;
  rows: Lead[];
  span: number;
}) {
  if (!field) {
    return null;
  }
  const value = field.of(rows[index]);
  if (index > 0 && field.of(rows[index - 1]) === value) {
    return null;
  }
  return (
    <GroupRow
      collapsed={collapsed.has(value)}
      field={field.key}
      key={`group:${value}`}
      onToggle={() => onToggle(value)}
      span={span}
      total={counts.get(value) ?? 0}
      value={value}
    />
  );
}

/**
 * A section header in a grouped table: a fold button with the value and its
 * count, across every column. The button sticks to the inline start, so it
 * stays in view while the table scrolls sideways. It has no fill and no
 * hover of its own, so it reads as a heading, not as one more row.
 */
function GroupRow({
  collapsed,
  field,
  onToggle,
  span,
  total,
  value,
}: {
  collapsed: boolean;
  field: GroupKey;
  onToggle: () => void;
  span: number;
  total: number;
  value: string;
}) {
  const stage = field === "stage" ? STAGE[value as Lead["stage"]] : undefined;
  return (
    <tr data-glide-id={`group:${value}`} data-slot="leads-group-row">
      <td className="h-10 border-b p-0" colSpan={span}>
        <button
          aria-expanded={!collapsed}
          className="sticky start-0 flex h-full cursor-pointer items-center gap-2 px-3 font-medium text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset print:static"
          onClick={onToggle}
          type="button"
        >
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-[rotate] duration-(--duration-fast) ease-(--ease-ks-out) rtl:-scale-x-100",
              !collapsed && "rotate-90"
            )}
          />
          {stage ? (
            <Badge variant={stage.variant}>
              <BadgeDot />
              {stage.label}
            </Badge>
          ) : (
            value
          )}
          <span className="text-muted-foreground tabular-nums">{total}</span>
        </button>
      </td>
    </tr>
  );
}

/** Past this many rows, measuring every one on each change costs more than
 * the glide is worth, and the rows swap at once. */
const GLIDE_LIMIT = 150;

/** Where each row sits in the scroll area, by its `data-glide-id`. */
function measureRows(container: HTMLElement) {
  const top = container.getBoundingClientRect().top - container.scrollTop;
  const rows = new Map<string, number>();
  for (const row of container.querySelectorAll<HTMLElement>(
    "[data-glide-id]"
  )) {
    rows.set(row.dataset.glideId ?? "", row.getBoundingClientRect().top - top);
  }
  return rows;
}

/**
 * Rows glide to their new places when a filter, the sort, the view or a
 * folded section changes them, instead of swapping in one frame: a row that
 * moved slides from where it was (FLIP), and a row that arrived fades up
 * 4px. Rows that left just go. `layoutKey` changes whenever the rows do;
 * the glide plays only when `glideKey` changed too, so a search typed
 * letter by letter re-renders at once. A change made from the keyboard
 * swaps at once as well: someone stepping through sorts and filters with
 * keys repeats the action, and a glide on every press reads as lag. It runs
 * on the motion tokens, from script, out of reach of the stylesheet's
 * reduced-motion rule, so it checks the preference itself and swaps at once
 * under reduced motion.
 */
function useRowGlide(
  ref: RefObject<HTMLElement | null>,
  layoutKey: string,
  glideKey: string
) {
  const before = useRef<Map<string, number> | null>(null);
  const lastGlide = useRef(glideKey);
  // Whether the last press came from a key rather than a pointer.
  const byKeyboard = useRef(false);
  useEffect(() => {
    const onKey = () => {
      byKeyboard.current = true;
    };
    const onPointer = () => {
      byKeyboard.current = false;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the rows change
  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) {
      return;
    }
    const after = measureRows(container);
    const previous = before.current;
    before.current = after;
    const glide =
      lastGlide.current !== glideKey &&
      !byKeyboard.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lastGlide.current = glideKey;
    if (!(previous && glide) || after.size > GLIDE_LIMIT) {
      return;
    }
    const tokens = getComputedStyle(container);
    // A row arriving eases out, like anything that enters; a row already on
    // screen that moves eases in and out, so it starts as gently as it lands.
    const easing =
      tokens.getPropertyValue("--ease-ks-out").trim() ||
      "cubic-bezier(0.23, 1, 0.32, 1)";
    const moveEasing =
      tokens.getPropertyValue("--ease-ks-in-out").trim() ||
      "cubic-bezier(0.77, 0, 0.175, 1)";
    const duration = toMs(tokens.getPropertyValue("--duration-base"), 180);
    for (const row of container.querySelectorAll<HTMLElement>(
      "[data-glide-id]"
    )) {
      const from = previous.get(row.dataset.glideId ?? "");
      const to = after.get(row.dataset.glideId ?? "") ?? 0;
      if (from === undefined) {
        row.animate(
          [
            { opacity: 0, translate: "0 4px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration, easing }
        );
      } else if (Math.abs(from - to) >= 1) {
        row.animate([{ translate: `0 ${from - to}px` }, { translate: "0 0" }], {
          duration,
          easing: moveEasing,
        });
      }
    }
  }, [layoutKey]);
}

/** A CSS time token in ms. Browsers report "200ms" as ".2s". */
function toMs(value: string, fallback: number) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return value.trim().endsWith("ms") ? number : number * 1000;
}
