"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import {
  ArrowDown as ArrowDownIcon,
  ArrowUpDown as ArrowUpDownIcon,
  ArrowUp as ArrowUpIcon,
} from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "./utils";

// =============================================================================
// Table
// =============================================================================

export interface TableProps extends React.ComponentProps<"table"> {
  /**
   * Classes for the scroll container that wraps the table.
   *
   * The container is otherwise unreachable, which matters for more than
   * styling: capping its height is what gives `stickyHeader` something to
   * stick within. `overflow-y` is pinned to `hidden` by default on purpose
   * (an implicit promotion to `auto` renders a permanent vertical gutter
   * inside every table on macOS with "Show scrollbars: Always"), so a
   * scrolling viewport is opt-in:
   *
   * ```tsx
   * <Table stickyHeader containerClassName="max-h-96 overflow-y-auto">
   * ```
   */
  containerClassName?: string;
  /** Escape hatch for the scroll container element. */
  containerProps?: React.ComponentProps<"div">;
  /**
   * Which lines separate the cells.
   *
   * - `rows`: a line under each row.
   * - `grid`: also a line between columns, for a dense, spreadsheet-like
   *   table where the eye has to follow a column down. The table's outer
   *   edge gets no line; that belongs to its container.
   *
   * Ignored by `variant="card"`, which separates rows with space instead.
   *
   * @default "rows"
   */
  dividers?: "rows" | "grid";
  /**
   * Whether rows show a hover highlight
   * @default false
   */
  hoverable?: boolean;
  /**
   * Column sizing algorithm.
   *
   * - `auto`: columns size to their content (the browser default).
   * - `fixed`: columns take the widths you give the `TableHead`s and ignore
   *   content, so a `truncate` cell ellipsises instead of widening the table.
   *
   * @default "auto"
   */
  layout?: "auto" | "fixed";
  /**
   * The row-height tier. Every row takes it, header and footer included,
   * unless `TableHeader` or `TableFooter` sets a `size` of its own. Each tier
   * is a rung of the control ladder: `sm` 32px, `default` 40px, `lg` 48px.
   * The rung is a minimum, so a cell that wraps to two lines still grows.
   *
   * For a row-height setting (Compact, Default, Comfortable), put the setting
   * here and `size="default"` on the header and footer: the rows change and
   * the frame around them holds still.
   *
   * Pick the tier from the tallest thing a row holds: text and badges fit
   * every tier, an `icon-xs` control fits `sm`, and an `icon-sm` control, a
   * 32px avatar or a name over an email fits `default`. `lg` is the
   * comfortable tier: the same content with more air.
   *
   * Text stays `text-sm` at every tier; density comes from the row, not from
   * shrinking the type.
   *
   * @default "default"
   */
  size?: "sm" | "default" | "lg";
  /**
   * Pin the header to the top of the scroll container.
   *
   * Sticky resolves against the nearest scrollport, so this needs a height
   * cap on the container to do anything:
   *
   * ```tsx
   * <Table stickyHeader containerClassName="max-h-96 overflow-y-auto">
   * ```
   *
   * The header paints `--ks-table-surface` so rows don't show through it.
   * A filled `Card` sets that to `--card`; elsewhere it falls back to
   * `--background`. Set it yourself on any other surface.
   *
   * @default false
   */
  stickyHeader?: boolean;
  /**
   * The visual variant of the table
   * - `default`: Standard bordered rows
   * - `card`: Spaced rows with rounded corners and background fill
   * @default "default"
   */
  variant?: "default" | "card";
}

const Table = ({
  className,
  containerClassName,
  containerProps,
  size = "default",
  variant = "default",
  hoverable = false,
  dividers = "rows",
  layout = "auto",
  stickyHeader = false,
  ref,
  ...props
}: TableProps & React.RefAttributes<HTMLTableElement>) => (
  <div
    {...containerProps}
    className={cn(
      // min-w-0 so the container can shrink below the table's intrinsic
      // width. As a grid or flex item its min-width would otherwise resolve to
      // min-content -- the full table width -- pushing its track open and
      // handing the document a horizontal scrollbar. It already scrolls
      // internally, so it never needs to be wider than its track.
      "group/table-container relative w-full min-w-0 overflow-x-auto overflow-y-hidden",
      containerClassName,
      containerProps?.className
    )}
    data-slot="table-container"
    // Marks the container once it has scrolled sideways (negative in RTL),
    // for the pinned columns' edge. An attribute rather than state, so a
    // scroll never re-renders the table.
    onScroll={(event) => {
      const scroller = event.currentTarget;
      scroller.toggleAttribute("data-scrolled", scroller.scrollLeft !== 0);
      containerProps?.onScroll?.(event);
    }}
  >
    <table
      className={cn(
        // Separate borders, drawn on the cells. In the collapsed model a
        // row's border is shared half-and-half with its neighbours, so rows
        // land on half pixels (36.5px), and a divider on a sticky header's
        // `tr` stays behind when the header sticks. A cell's own border
        // travels with the cell.
        "group/table w-full caption-bottom border-separate border-spacing-0 text-sm data-[layout=fixed]:table-fixed",
        "data-[variant=card]:border-spacing-y-1",
        // Declared for every size here, never left to the cells' fallback, so
        // a table nested in another's cell does not inherit the outer rung.
        RUNGS,
        className
      )}
      // Card rows are separated by space, so they never take column lines.
      data-dividers={
        dividers === "grid" && variant !== "card" ? "grid" : undefined
      }
      data-hoverable={hoverable || undefined}
      data-layout={layout === "fixed" ? "fixed" : undefined}
      data-size={size}
      data-sticky-header={stickyHeader || undefined}
      data-slot="table"
      data-variant={variant}
      ref={ref}
      {...props}
    />
  </div>
);

Table.displayName = "Table";

// =============================================================================
// TableHeader
// =============================================================================

/** Shared by `TableHeader` and `TableFooter`. */
interface SectionSizeProp {
  /**
   * This section's rows take this rung instead of the `Table`'s `size`:
   * their height and their vertical padding. Horizontal padding stays with
   * the `Table`, so labels and totals keep lining up with the cells below.
   *
   * Set `size="default"` on the header and footer when the table's `size` is
   * a row-height setting, so only the rows change.
   *
   * @default the Table's size
   */
  size?: "sm" | "default" | "lg";
}

export interface TableHeaderProps
  extends React.ComponentProps<"thead">,
    SectionSizeProp {}

const TableHeader = ({
  className,
  size,
  ref,
  ...props
}: TableHeaderProps & React.RefAttributes<HTMLTableSectionElement>) => (
  <thead
    className={cn(
      "group-data-[sticky-header]/table:sticky group-data-[sticky-header]/table:top-0 group-data-[sticky-header]/table:z-(--z-sticky,30) group-data-[sticky-header]/table:bg-(--ks-table-surface,var(--background)) group-data-[sticky-header]/table:print:static",
      RUNGS,
      className
    )}
    data-size={size}
    data-slot="table-header"
    ref={ref}
    {...props}
  />
);

TableHeader.displayName = "TableHeader";

// =============================================================================
// TableBody
// =============================================================================

export interface TableBodyProps extends React.ComponentProps<"tbody"> {}

const TableBody = ({
  className,
  ref,
  ...props
}: TableBodyProps & React.RefAttributes<HTMLTableSectionElement>) => (
  <tbody
    className={cn(
      // The last row's divider would double the table's bottom edge (or the
      // footer's top border), so it goes.
      "[&>tr:last-child>*]:border-b-0",
      "group-data-[variant=card]/table:[&_tr]:bg-muted/50 group-data-[hoverable]/table:group-data-[variant=card]/table:[&_tr]:hover:bg-muted/70",
      // The same fills as opaque --ks-row-bg, which pinned cells paint.
      "group-data-[variant=card]/table:[&_tr]:[--ks-row-bg:color-mix(in_oklab,var(--muted)_50%,var(--ks-table-surface,var(--background)))] group-data-[hoverable]/table:group-data-[variant=card]/table:[&_tr]:hover:[--ks-row-bg:color-mix(in_oklab,var(--muted)_70%,var(--ks-table-surface,var(--background)))]",
      "group-data-[variant=card]/table:[&_td:first-child]:rounded-s-lg group-data-[variant=card]/table:[&_td:last-child]:rounded-e-lg",
      className
    )}
    data-slot="table-body"
    ref={ref}
    {...props}
  />
);

TableBody.displayName = "TableBody";

// =============================================================================
// TableFooter
// =============================================================================

export interface TableFooterProps
  extends React.ComponentProps<"tfoot">,
    SectionSizeProp {}

const TableFooter = ({
  className,
  size,
  ref,
  ...props
}: TableFooterProps & React.RefAttributes<HTMLTableSectionElement>) => (
  <tfoot
    className={cn(
      "bg-muted/50 font-medium group-data-[variant=card]/table:bg-transparent [&>tr:first-child>*]:border-t [&>tr:last-child>*]:border-b-0 group-data-[variant=card]/table:[&>tr>*]:border-0",
      // A pinned cell paints its row's --ks-row-bg, opaque, so it has to be
      // the color the footer band shows: muted at 50% over the surface.
      // Set it again with the footer's background when you change that.
      "[&>tr]:[--ks-row-bg:color-mix(in_oklab,var(--muted)_50%,var(--ks-table-surface,var(--background)))]",
      RUNGS,
      className
    )}
    data-size={size}
    data-slot="table-footer"
    ref={ref}
    {...props}
  />
);

TableFooter.displayName = "TableFooter";

// =============================================================================
// TableRow
// =============================================================================

export interface TableRowProps extends React.ComponentProps<"tr"> {}

/**
 * A selected row is marked with `data-selected` (Base UI's vocabulary) or
 * shadcn's `data-state="selected"`, so rows ported from either keep their
 * highlight. `data-selected` is a presence attribute: set it only on selected
 * rows (`data-selected={selected || undefined}`), since `"false"` still
 * counts as present.
 *
 * Keep comments out of the `cn()` call below: apps/docs/tests/
 * badge-soft-contrast.test.ts reads its first string to measure badge text on
 * every row surface.
 */
const TableRow = ({
  className,
  ref,
  ...props
}: TableRowProps & React.RefAttributes<HTMLTableRowElement>) => (
  <tr
    className={cn(
      "data-[state=selected]:bg-muted data-selected:bg-muted group-data-[hoverable]/table:[[data-slot=table-body]_&]:hover:bg-muted/50",
      // The same background as an opaque variable, for pinned cells, which
      // must cover the cells scrolling under them. Keep the two in step.
      "[--ks-row-bg:var(--ks-table-surface,var(--background))] data-[state=selected]:[--ks-row-bg:var(--muted)] data-selected:[--ks-row-bg:var(--muted)] group-data-[hoverable]/table:[[data-slot=table-body]_&]:hover:[--ks-row-bg:color-mix(in_oklab,var(--muted)_50%,var(--ks-table-surface,var(--background)))]",
      className
    )}
    data-slot="table-row"
    ref={ref}
    {...props}
  />
);

TableRow.displayName = "TableRow";

// =============================================================================
// TableHead
// =============================================================================

export interface TableHeadProps extends React.ComponentProps<"th">, PinnedProp {
  /**
   * Right-align and use tabular figures.
   *
   * `text-end` rather than `text-right` so the column flips with the writing
   * direction. `tabular-nums` matters as much as the alignment: with
   * proportional digits a column of numbers reads ragged even when flush.
   * Hinted text (common on Linux) can still start a tabular digit a pixel off.
   *
   * @default false
   */
  numeric?: boolean;
  /**
   * This column's sort state, which sets `aria-sort`.
   *
   * The three-way distinction is the point, and it is what hand-rolled sort
   * headers usually get wrong:
   *
   * - omitted -> no `aria-sort` attribute. The column is not sortable.
   * - `null` -> `aria-sort="none"`. Sortable, but not the active column.
   * - `"asc"` / `"desc"` -> the active column and its direction.
   *
   * Emitting `aria-sort="none"` on a column that cannot be sorted tells a
   * screen-reader user it can be.
   */
  sortDirection?: "asc" | "desc" | null;
}

/**
 * The rungs, as inherited custom properties: the row height, the cells'
 * block padding and a wrapping cell's block padding. The `Table` declares
 * them for its `size`, and a `TableHeader` or `TableFooter` with a `size` of
 * its own declares them again for its rows. Inheritance makes the nearest
 * declaration win whatever the selectors, which two competing `group-data`
 * variants could not promise.
 *
 * Written out in full: Tailwind only emits classes it finds as literals.
 */
const RUNGS =
  "data-[size=sm]:[--ks-table-row-height:var(--ks-control-sm,2rem)] data-[size=sm]:[--ks-table-cell-py:0px] data-[size=sm]:[--ks-table-wrap-py:0.25rem] data-[size=default]:[--ks-table-row-height:var(--ks-control-md,2.5rem)] data-[size=default]:[--ks-table-cell-py:0px] data-[size=default]:[--ks-table-wrap-py:0.5rem] data-[size=lg]:[--ks-table-row-height:var(--ks-control-lg,3rem)] data-[size=lg]:[--ks-table-cell-py:0.25rem] data-[size=lg]:[--ks-table-wrap-py:0.75rem]";

/**
 * Row height, shared by `TableHead` and `TableCell` so a header and its rows
 * are the same rung of the control ladder unless a section says otherwise.
 * On a table cell `height` is a minimum: a row never drops below its rung,
 * and still grows for a cell that wraps. One plain `h-` utility, so a
 * consumer's `h-14` replaces it.
 */
const ROW_HEIGHT = "h-(--ks-table-row-height,var(--ks-control-md,2.5rem))";

/**
 * Cell padding. The row height does the vertical spacing, so cells carry no
 * vertical padding at `sm` and `default`: anything up to the rung minus the
 * 1px divider fits without growing the row. That is a 32px `icon-sm` button
 * or a name over an email (20 + 16px) in a 40px row, and a 24px `icon-xs` in
 * a 32px row. `lg` adds 4px so a cell that does wrap keeps some air.
 *
 * Block padding follows the row's rung; inline padding follows the `Table`
 * only, so every section's cells line up in their columns.
 */
const CELL_PADDING =
  "px-3 py-(--ks-table-cell-py,0px) group-data-[size=sm]/table:px-2";

/**
 * Every head and cell draws its own divider; see `Table`. `dividers="grid"`
 * adds a column line on every cell but the row's last, so the table's outer
 * edge stays to its container. The card variant has no lines at all.
 */
const CELL_DIVIDER =
  "border-b group-data-[dividers=grid]/table:not-last:border-e group-data-[variant=card]/table:border-0";

/**
 * A pinned head or cell: sticky at the inline start, at `--ks-pin-offset`
 * (0 for the first pinned column; the widths of the pinned columns before
 * it for the next). It paints its row's background, `--ks-row-bg`, so it
 * stays opaque over the cells scrolling under it, through hover and
 * selection. The last pinned column keeps a transparent inline-end border
 * that turns into a line once the table scrolls, so nothing shifts by a
 * pixel. Paper does not scroll, so print drops the sticking.
 */
const PINNED_CELL = [
  "sticky start-(--ks-pin-offset,0px) z-10 bg-(--ks-row-bg,var(--ks-table-surface,var(--background))) print:static",
  "[&:not(:has(~[data-pinned]))]:border-e [&:not(:has(~[data-pinned]))]:border-e-transparent",
  "group-data-[scrolled]/table-container:[&:not(:has(~[data-pinned]))]:border-e-border group-data-[dividers=grid]/table:[&:not(:has(~[data-pinned]))]:border-e-border",
].join(" ");

const ARIA_SORT = {
  asc: "ascending",
  desc: "descending",
} as const;

const TableHead = ({
  className,
  numeric = false,
  pinned = false,
  sortDirection,
  ref,
  ...props
}: TableHeadProps & React.RefAttributes<HTMLTableCellElement>) => (
  <th
    aria-sort={
      sortDirection === undefined
        ? undefined
        : (ARIA_SORT[sortDirection as "asc" | "desc"] ?? "none")
    }
    className={cn(
      "group/table-head whitespace-nowrap text-start align-middle font-normal text-muted-foreground aria-[sort=ascending]:text-foreground aria-[sort=descending]:text-foreground data-numeric:text-end data-numeric:tabular-nums",
      // Anchors a TableColumnResizer. Zero specificity (:where), so a head a
      // consumer pins with `sticky` keeps it: sticky anchors absolute
      // children too.
      "[:where(&:has([data-slot=table-column-resizer]))]:relative",
      // A fixed-layout column keeps its width, so a label longer than the
      // column (dragged narrow, translated) is cut with an ellipsis instead
      // of painting over the next head. Auto layout widens the column.
      "group-data-[layout=fixed]/table:overflow-hidden group-data-[layout=fixed]/table:text-ellipsis",
      ROW_HEIGHT,
      CELL_PADDING,
      CELL_DIVIDER,
      pinned && PINNED_CELL,
      className
    )}
    data-numeric={numeric || undefined}
    data-pinned={pinned || undefined}
    data-slot="table-head"
    ref={ref}
    {...props}
  />
);

TableHead.displayName = "TableHead";

// =============================================================================
// TableCell
// =============================================================================

/** Shared by `TableHead` and `TableCell`. */
interface PinnedProp {
  /**
   * Keep this column in view while the table scrolls sideways: it sticks at
   * the inline start. Pin the same column's head and cells. A second pinned
   * column sits after the first: set `--ks-pin-offset` to the widths of the
   * pinned columns before it, for example
   * `style={{ "--ks-pin-offset": "160px" }}`. To pin only from a breakpoint
   * up, leave `pinned` on and unpin below it with `max-md:static`.
   * @default false
   */
  pinned?: boolean;
}

export interface TableCellProps extends React.ComponentProps<"td">, PinnedProp {
  /**
   * Right-align and use tabular figures. Pair with `numeric` on the matching
   * `TableHead`.
   * @default false
   */
  numeric?: boolean;
  /**
   * Cut overflowing text with an ellipsis instead of widening the column.
   *
   * With `layout="fixed"` on the `Table` the column keeps the width its
   * `TableHead` declares. With the default auto layout a truncating column
   * gives up its width first: it takes whatever the other columns leave.
   * Pass a `title` (or a Tooltip) when the full value matters, since the cut
   * text is otherwise unreachable.
   *
   * The ellipsis applies to the cell's own text. When the text sits inside a
   * flex row (an avatar beside a name), the cell still clips, but put the
   * `truncate` utility on the text's own element to get the ellipsis.
   *
   * @default false
   */
  truncate?: boolean;
  /**
   * Let the text wrap onto more lines, with vertical padding so wrapped lines
   * don't touch the dividers.
   *
   * Cells are one line by default, and that is the better choice for most
   * data: put secondary text after the primary value, muted. Reach for `wrap`
   * when a value genuinely needs two lines (a note, an address).
   *
   * The padding is the most each size allows while one line of 20px text
   * still lands exactly on the rung (rung - 1px divider - 20px, halved): 4px
   * at `sm`, 8px at `default`, 12px at `lg`. So a wrapping cell that happens
   * to fit one line keeps the row on its rung, and one that wraps grows the
   * row with air above and below.
   *
   * A link or an ID breaks anywhere rather than widening the table, and the
   * column is at least `--ks-table-wrap-min-width` (8rem) wide so a squeezed
   * table keeps ordinary words whole.
   *
   * @default false
   */
  wrap?: boolean;
}

const TableCell = ({
  className,
  numeric = false,
  pinned = false,
  truncate = false,
  wrap = false,
  ref,
  ...props
}: TableCellProps & React.RefAttributes<HTMLTableCellElement>) => (
  <td
    className={cn(
      "whitespace-nowrap align-middle data-truncate:max-w-0 data-truncate:overflow-hidden data-truncate:text-ellipsis data-numeric:text-end data-numeric:tabular-nums",
      ROW_HEIGHT,
      CELL_PADDING,
      CELL_DIVIDER,
      // `wrap-anywhere`, not `wrap-break-word`: only `anywhere` lowers the
      // cell's min-content, so a pasted link breaks inside the column instead
      // of setting its width and making the table scroll. It would also let a
      // squeezed column break ordinary words, so the floor keeps one at least
      // 8rem wide, a long word's width (`--ks-table-wrap-min-width`).
      "data-wrap:wrap-anywhere data-wrap:min-w-(--ks-table-wrap-min-width,8rem) data-wrap:whitespace-normal data-wrap:py-(--ks-table-wrap-py,0.5rem)",
      pinned && PINNED_CELL,
      className
    )}
    data-numeric={numeric || undefined}
    data-pinned={pinned || undefined}
    data-truncate={truncate || undefined}
    data-wrap={wrap || undefined}
    data-slot="table-cell"
    ref={ref}
    {...props}
  />
);

TableCell.displayName = "TableCell";

// =============================================================================
// TableSortButton
// =============================================================================

export interface TableSortButtonProps
  extends useRender.ComponentProps<"button"> {
  /**
   * This column's sort direction, mirroring the `sortDirection` you pass to
   * the enclosing `TableHead`. `null` means sortable but inactive.
   */
  direction?: "asc" | "desc" | null;
  /**
   * Hide the affordance icon until the header is hovered or focused.
   *
   * Off by default, deliberately. A permanently visible arrow is what makes
   * three sortable columns distinguishable from the twelve that are not, and a
   * hover-only affordance is invisible to touch entirely. Turn it on for a
   * dense table where every column sorts, so the icons stop being noise.
   *
   * @default false
   */
  revealOnHover?: boolean;
}

const SORT_ICON = {
  asc: ArrowUpIcon,
  desc: ArrowDownIcon,
} as const;

/**
 * An active marker is full strength. An inactive one sits at 40%: full
 * strength competes with the label, and invisible-until-hover is worse still
 * -- it is what makes sortable columns indistinguishable from the rest, and it
 * offers nothing at all to touch.
 */
function sortIconOpacity(
  direction: "asc" | "desc" | null,
  revealOnHover: boolean
): string {
  if (direction) {
    return "opacity-100";
  }
  if (revealOnHover) {
    return "opacity-0 group-hover/table-head:opacity-40 group-focus-visible/table-head:opacity-40";
  }
  return "opacity-40";
}

/**
 * The control inside a sortable `TableHead`.
 *
 * `aria-sort` belongs on the `th` per ARIA, so it stays on `TableHead` and
 * this is only the affordance. Polymorphic via `render`, which is what lets
 * one component serve both models: `render={<Link href={...} />}` for a
 * server-rendered table whose sort state lives in the URL, or `onClick` for
 * client-held state.
 */
function TableSortButton({
  children,
  className,
  direction = null,
  render,
  revealOnHover = false,
  ...props
}: TableSortButtonProps) {
  const Icon = direction ? SORT_ICON[direction] : ArrowUpDownIcon;

  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        children: (
          <>
            {children}
            <Icon
              aria-hidden="true"
              className={cn(
                "size-3 shrink-0",
                sortIconOpacity(direction, revealOnHover)
              )}
            />
          </>
        ),
        className: cn(
          // The press lifts the label as hover does: the feedback on a
          // phone, in place of the browser's tap flash.
          "inline-flex cursor-pointer touch-manipulation select-none items-center gap-1 rounded-sm text-inherit transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) [-webkit-tap-highlight-color:transparent] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:text-foreground group-data-numeric/table-head:flex-row-reverse [&_svg]:pointer-events-none",
          className
        ),
        type: "button",
      },
      props
    ),
    state: { slot: "table-sort-button" },
  });
}

TableSortButton.displayName = "TableSortButton";

// =============================================================================
// TableColumnResizer
// =============================================================================

function clampWidth(value: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, value)));
}

export interface TableColumnResizerProps
  extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  /** Names the column, e.g. "Resize Company column". */
  "aria-label": string;
  /** @default 960 */
  maxWidth?: number;
  /** @default 48 */
  minWidth?: number;
  /**
   * Called on double-click and on Enter, to put the column back to its
   * default width. Omit it and those gestures do nothing.
   */
  onReset?: () => void;
  /** Called with the new, clamped width while dragging or on arrow keys. */
  onWidthChange: (width: number) => void;
  /**
   * Pixels per arrow-key press.
   * @default 16
   */
  step?: number;
  /** The column's current width in px. */
  width: number;
}

/**
 * A drag handle on a `TableHead`'s end edge that resizes the column.
 *
 * Put it inside the `TableHead` it resizes and hold the widths yourself
 * (`useTableColumnWidths` does that): pass each head its width as
 * `style={{ width }}`, set `layout="fixed"` on the `Table` so the browser
 * honours them, and give the table the columns' total width so a wider
 * column scrolls the table instead of squeezing its neighbours.
 *
 * Pointer: drag the edge; double-click resets. Keyboard: the handle is a
 * focusable `separator`, so Tab reaches it, Left/Right resize by `step`
 * (flipped in a right-to-left table), Home/End jump to the limits and
 * Enter resets.
 */
function TableColumnResizer({
  className,
  width,
  onWidthChange,
  onReset,
  minWidth = 48,
  maxWidth = 960,
  step = 16,
  onPointerDown,
  onKeyDown,
  ...props
}: TableColumnResizerProps) {
  const [resizing, setResizing] = useState(false);
  // The pointer that started the drag owns it: a second finger on the
  // handle neither restarts the drag nor moves the edge.
  const drag = useRef<{
    pointerId: number;
    sign: number;
    startWidth: number;
    startX: number;
  }>(null);

  const commit = (next: number) =>
    onWidthChange(clampWidth(next, minWidth, maxWidth));

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0) {
      return;
    }
    // No text selection and no click reaching the header's sort button.
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    // Another pointer is dragging, and still holds the handle.
    if (
      drag.current &&
      handle.hasPointerCapture?.(drag.current.pointerId) !== false
    ) {
      return;
    }
    try {
      // Keeps the moves coming when the pointer leaves the handle.
      handle.setPointerCapture(event.pointerId);
    } catch {
      // A synthetic or already-ended pointer can't be captured; the drag
      // still works while the pointer stays over the handle.
    }
    drag.current = {
      pointerId: event.pointerId,
      // Dragging toward the end edge widens the column, so in RTL a drag to
      // the left does.
      sign: getComputedStyle(handle).direction === "rtl" ? -1 : 1,
      startWidth: width,
      startX: event.clientX,
    };
    setResizing(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || event.pointerId !== start.pointerId) {
      return;
    }
    commit(start.startWidth + (event.clientX - start.startX) * start.sign);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) {
      return;
    }
    drag.current = null;
    setResizing(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const sign =
      getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => commit(width - step * sign),
      ArrowRight: () => commit(width + step * sign),
      End: () => commit(maxWidth),
      Enter: () => onReset?.(),
      Home: () => commit(minWidth),
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      move();
    }
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: an <hr> cannot take focus or a value; a focusable separator is the ARIA pattern for a resize handle
    <div
      aria-orientation="vertical"
      aria-valuemax={maxWidth}
      aria-valuemin={minWidth}
      aria-valuenow={width}
      className={cn(
        // 8px hit area on the end edge; the visible line is the ::after. A
        // finger gets 24px, reaching into the head (a fixed-layout head
        // clips anything past its edge), but never more than a third of it,
        // so a narrow column's own label or sort button keeps the rest.
        "absolute inset-y-0 end-0 z-1 pointer-coarse:w-[min(1.5rem,33%)] w-2 cursor-col-resize touch-none select-none outline-none",
        "after:absolute after:inset-y-2 after:end-0 after:w-0.5 after:rounded-full after:bg-foreground after:opacity-0 after:transition-opacity after:duration-(--duration-fast,125ms)",
        "hover:after:opacity-35 focus-visible:after:opacity-60 data-resizing:after:inset-y-0 data-resizing:after:opacity-50",
        className
      )}
      data-resizing={resizing || undefined}
      data-slot="table-column-resizer"
      onDoubleClick={() => onReset?.()}
      onKeyDown={handleKeyDown}
      onLostPointerCapture={endDrag}
      onPointerCancel={endDrag}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      role="separator"
      tabIndex={0}
      {...props}
    />
  );
}

TableColumnResizer.displayName = "TableColumnResizer";

export interface UseTableColumnWidthsOptions {
  /** @default 960 */
  maxWidth?: number;
  /** @default 48 */
  minWidth?: number;
  /**
   * Keeps the widths in `localStorage` under this key, so they survive a
   * reload. Saved widths are read after the first render, so a server render
   * and hydration use the defaults and agree.
   */
  storageKey?: string;
}

/** How long a resize settles before its widths are saved. */
const SAVE_DELAY = 300;

/** The saved widths for known columns, clamped; nothing if unreadable. */
function readSavedWidths<Id extends string>(
  key: string,
  ids: readonly Id[],
  minWidth: number,
  maxWidth: number
): Partial<Record<Id, number>> {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as unknown;
    if (!saved || typeof saved !== "object") {
      return {};
    }
    const widths: Partial<Record<Id, number>> = {};
    for (const id of ids) {
      const width = (saved as Record<string, unknown>)[id];
      if (typeof width === "number" && Number.isFinite(width)) {
        widths[id] = clampWidth(width, minWidth, maxWidth);
      }
    }
    return widths;
  } catch {
    // Storage blocked, or a value that isn't JSON: use the defaults.
    return {};
  }
}

/**
 * Column widths for a resizable table: the state, a clamped setter, a reset
 * and the total, which is the width to give the `Table`.
 *
 * Pass `storageKey` to keep them across visits in `localStorage`, or save
 * `widths` where you keep other preferences and pass them back as `initial`.
 */
function useTableColumnWidths<Id extends string>(
  defaults: Record<Id, number>,
  {
    minWidth = 48,
    maxWidth = 960,
    initial,
    storageKey,
  }: UseTableColumnWidthsOptions & {
    initial?: Partial<Record<Id, number>>;
  } = {}
) {
  const [widths, setWidths] = useState<Record<Id, number>>(() => ({
    ...defaults,
    ...initial,
  }));

  const setWidth = useCallback(
    (id: Id, width: number) =>
      setWidths((current) => ({
        ...current,
        [id]: clampWidth(width, minWidth, maxWidth),
      })),
    [minWidth, maxWidth]
  );

  // `defaults` is usually a literal re-created on every render. Reading it
  // through a ref keeps `reset` stable for memoised children while always
  // resetting to the latest defaults.
  const defaultsRef = useRef(defaults);
  defaultsRef.current = defaults;
  const reset = useCallback(
    (id?: Id) =>
      setWidths((current) =>
        id === undefined
          ? { ...defaultsRef.current }
          : { ...current, [id]: defaultsRef.current[id] }
      ),
    []
  );

  // Saved widths arrive after the first render; until then nothing is
  // written back, so the defaults never overwrite them.
  const restored = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per key; the columns are read as they are now
  useEffect(() => {
    restored.current = false;
    if (!storageKey) {
      return;
    }
    const saved = readSavedWidths(
      storageKey,
      Object.keys(defaultsRef.current) as Id[],
      minWidth,
      maxWidth
    );
    if (Object.keys(saved).length > 0) {
      setWidths((current) => ({ ...current, ...saved }));
    }
    restored.current = true;
  }, [storageKey]);

  useEffect(() => {
    if (!(storageKey && restored.current)) {
      return;
    }
    const timer = setTimeout(() => {
      try {
        const ids = Object.keys(defaultsRef.current) as Id[];
        const changed = ids.some(
          (id) => widths[id] !== defaultsRef.current[id]
        );
        if (changed) {
          localStorage.setItem(storageKey, JSON.stringify(widths));
        } else {
          localStorage.removeItem(storageKey);
        }
      } catch {
        // Storage full or blocked: the widths still apply for this visit.
      }
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [storageKey, widths]);

  let total = 0;
  for (const id of Object.keys(widths) as Id[]) {
    total += widths[id];
  }

  return { reset, setWidth, total, widths };
}

// =============================================================================
// TableEmpty
// =============================================================================

export interface TableEmptyProps extends React.ComponentProps<"td"> {
  /**
   * How many columns to span. Required, not defaulted.
   *
   * It cannot be derived: counting `TableHead` children of a sibling `thead`
   * would need a context the header does not populate, and would be wrong the
   * moment columns are conditionally hidden -- which is exactly what a table
   * with a column-visibility menu does.
   */
  colSpan: number;
}

/**
 * A "no rows" row. Provides the `tr`/`td` plumbing and suppresses the row
 * hover, so it is not mistaken for a selectable row; compose `Empty` inside it
 * for the message itself rather than having a second empty-state vocabulary.
 */
const TableEmpty = ({
  className,
  colSpan,
  ref,
  ...props
}: TableEmptyProps & React.RefAttributes<HTMLTableCellElement>) => (
  <tr
    className="hover:bg-transparent data-[state=selected]:bg-transparent"
    data-slot="table-empty-row"
  >
    <td
      className={cn("p-0 align-middle", className)}
      colSpan={colSpan}
      data-slot="table-empty"
      ref={ref}
      {...props}
    />
  </tr>
);

TableEmpty.displayName = "TableEmpty";

// =============================================================================
// TableCaption
// =============================================================================

export interface TableCaptionProps extends React.ComponentProps<"caption"> {}

const TableCaption = ({
  className,
  ref,
  ...props
}: TableCaptionProps & React.RefAttributes<HTMLTableCaptionElement>) => (
  <caption
    className={cn(
      "mt-4 text-muted-foreground text-sm group-data-[size=sm]/table:mt-3",
      className
    )}
    data-slot="table-caption"
    ref={ref}
    {...props}
  />
);

TableCaption.displayName = "TableCaption";

// =============================================================================
// Exports
// =============================================================================

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableColumnResizer,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useTableColumnWidths,
};
