"use client";

import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  Ellipsis as MoreHorizontalIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { AdminPaymentsToolbar } from "@/components/admin-payments-toolbar";
import { downloadCsv } from "@/components/csv";
import { FilteredEmpty } from "@/components/filtered-empty";
import {
  formatAmount,
  PAYMENT_STATUS_VARIANT,
  type Payment,
  paymentStatusLabels,
  payments,
  paymentTypeLabels,
  truncateId,
} from "@/components/mock-payments";
import {
  defaultDirection,
  hasActiveFilters,
  PAGE_SIZES,
  type PaymentSortKey,
  toPaymentsCsv,
} from "@/components/payment-filters";
import { formatCount, ResultSummary } from "@/components/result-summary";
import { ShortPageFill, SkeletonRows } from "@/components/skeleton-rows";
import {
  AFTER_CHECKBOX,
  FOOTER_ONE_LINE,
  PIN_ON_PHONES,
  SortableHead,
} from "@/components/sort-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { CopyButton } from "@/components/ui/copy-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
} from "@/components/ui/selection-bar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TablePagination,
  TablePaginationButtons,
  TablePaginationControls,
  TablePaginationInfo,
  TablePaginationPageSize,
  TablePaginationStatus,
} from "@/components/ui/table-pagination";
import type {
  PaymentColumnId,
  PaymentsTableState,
} from "@/components/use-payments-table";

interface PaymentColumn {
  cell: (row: Payment) => ReactNode;
  /** Classes for the body cell. */
  className?: string;
  /**
   * Classes for the header cell: the column's width. Every column but the
   * player's declares one, as both `w-*` and `min-w-*` (an overflowing table
   * shrinks a column to its content without the minimum), wide enough for
   * the widest value in the data. So the columns stay put when skeleton rows
   * give way to data, a page or a sort, and the player's column takes the
   * rest.
   */
  headClassName: string;
  id: PaymentColumnId;
  label: string;
  numeric?: boolean;
  /** Present on the columns that sort. */
  sortKey?: PaymentSortKey;
  /**
   * The cells give their width up rather than size the column, which then
   * takes what the others leave, down to its header's minimum.
   */
  truncate?: boolean;
}

/**
 * The columns a person can show or hide, in order. The payment id, the
 * selection checkbox and the actions are not here: they identify and act on a
 * row, so they are always on.
 */
const COLUMNS: readonly PaymentColumn[] = [
  {
    cell: (row) => <span className="truncate">{row.playerEmail}</span>,
    headClassName: "min-w-46",
    id: "playerEmail",
    label: "Player",
    sortKey: "playerEmail",
    truncate: true,
  },
  {
    // The raw string rides along, so a test can read the value the sort used
    // rather than parsing the formatted one back.
    cell: (row) => (
      <span data-amount={row.amount}>
        {formatAmount(row.amount, row.currency)}
      </span>
    ),
    headClassName: "w-24 min-w-24",
    id: "amount",
    label: "Amount",
    numeric: true,
    sortKey: "amount",
  },
  {
    cell: (row) => <Badge variant="outline">{row.currency}</Badge>,
    headClassName: "w-22 min-w-22",
    id: "currency",
    label: "Currency",
  },
  {
    cell: (row) => (
      <Badge variant="outline">{paymentTypeLabels[row.type]}</Badge>
    ),
    headClassName: "w-23 min-w-23",
    id: "type",
    label: "Type",
  },
  {
    cell: (row) => (
      <Badge variant={PAYMENT_STATUS_VARIANT[row.status]}>
        {paymentStatusLabels[row.status]}
      </Badge>
    ),
    headClassName: "w-27 min-w-27",
    id: "status",
    label: "Status",
    sortKey: "status",
  },
  // Tabular figures keep the dates close to one width, whatever their
  // digits: on macOS every date sets the same, while Chrome on Linux still
  // sets them up to 2px apart, and about 9px wider than macOS. The column
  // leaves room for both. With proportional figures the widest date changed
  // from page to page, and on Linux it outgrew the column, which then moved
  // everything after it.
  {
    cell: (row) => row.createdAt,
    className: "text-muted-foreground tabular-nums",
    headClassName: "w-45 min-w-45",
    id: "createdAt",
    label: "Created",
    sortKey: "createdAt",
  },
  {
    cell: (row) => row.finishedAt ?? "-",
    className: "text-muted-foreground tabular-nums",
    headClassName: "w-45 min-w-45",
    id: "finishedAt",
    label: "Finished",
    sortKey: "finishedAt",
  },
];

const PAYMENT_COLUMNS = COLUMNS.map(({ id, label }) => ({ id, label }));

export function AdminPaymentsTable({
  onOpenPayment,
  table,
}: {
  onOpenPayment: (id: string) => void;
  table: PaymentsTableState;
}) {
  const { loading, result, selected } = table;
  const visible = COLUMNS.filter(
    (column) => !table.hiddenColumns.has(column.id)
  );
  const allOnPageSelected =
    result.page.length > 0 && result.page.every((row) => selected.has(row.id));

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        {/* A real `h1`, and the page's only heading. `CardTitle` renders a div,
            so the section had no heading outline at all — a screen reader
            moving by headings found nothing here. It also sat inside the card,
            which made the panel announce itself rather than the page. */}
        <h1 className="font-semibold text-2xl tracking-tight">Payments</h1>

        <Card variant="outline">
          <CardContent className="@container/table-card flex flex-col gap-4">
            <AdminPaymentsToolbar columns={PAYMENT_COLUMNS} table={table} />

            {/* `aria-busy` is the loading announcement; the skeleton rows
                underneath are hidden from assistive tech. */}
            <Table aria-busy={loading} hoverable>
              <TableHeader>
                <TableRow>
                  {/* On a phone the payment ID stays beside the checkbox while
                      the rest scrolls under it. */}
                  <TableHead className={`w-10 ${PIN_ON_PHONES}`} pinned>
                    <Checkbox
                      aria-label="Select all payments on this page"
                      checked={allOnPageSelected}
                      disabled={loading}
                      onCheckedChange={(checked) =>
                        table.togglePage(checked === true)
                      }
                    />
                  </TableHead>
                  <TableHead
                    className={`w-[136px] min-w-[136px] ${PIN_ON_PHONES} ${AFTER_CHECKBOX}`}
                    pinned
                  >
                    Payment ID
                  </TableHead>
                  {visible.map((column) =>
                    column.sortKey ? (
                      <SortableHead
                        className={column.headClassName}
                        columnKey={column.sortKey}
                        defaultDirection={defaultDirection}
                        key={column.id}
                        numeric={column.numeric}
                        onSortChange={table.setSort}
                        sort={table.sort}
                      >
                        {column.label}
                      </SortableHead>
                    ) : (
                      // Not sortable, so no `sortDirection` at all — see
                      // `SortableHead`.
                      <TableHead
                        className={column.headClassName}
                        key={column.id}
                        numeric={column.numeric}
                      >
                        {column.label}
                      </TableHead>
                    )
                  )}
                  {/* No visible label: the column is one icon wide, and
                      "Actions" above it would size the column from the header
                      rather than from the control. The width is the row
                      menu's button plus the cell's padding, so the column
                      keeps it when an empty result leaves no button. */}
                  <TableHead className="w-14 min-w-14">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <SkeletonRows
                    checkbox
                    columns={visible.length + 1}
                    count={result.page.length || table.pageSize}
                  />
                ) : null}
                {!loading && result.page.length === 0 ? (
                  <FilteredEmpty
                    colSpan={visible.length + 3}
                    filtered={hasActiveFilters(table.filters)}
                    noun="payments"
                    onClear={table.clearFilters}
                  />
                ) : null}
                {loading
                  ? null
                  : result.page.map((row) => (
                      <TableRow
                        className="group/row"
                        data-state={
                          selected.has(row.id) ? "selected" : undefined
                        }
                        key={row.id}
                      >
                        <TableCell className={PIN_ON_PHONES} pinned>
                          <Checkbox
                            aria-label={`Select payment ${truncateId(row.id)}`}
                            checked={selected.has(row.id)}
                            onCheckedChange={() => table.toggleRow(row.id)}
                          />
                        </TableCell>
                        <TableCell
                          className={`${PIN_ON_PHONES} ${AFTER_CHECKBOX}`}
                          pinned
                        >
                          <div className="flex items-center gap-1">
                            {/* Middle-truncated: the head and tail are what
                                someone eyeballs against another system, and
                                the full value is one click away on the
                                clipboard or the record. */}
                            <button
                              className="cursor-pointer rounded-sm font-mono text-muted-foreground text-xs hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:underline"
                              onClick={() => onOpenPayment(row.id)}
                              type="button"
                            >
                              {truncateId(row.id)}
                            </button>
                            <CopyButton size="icon-xs" value={row.id} />
                          </div>
                        </TableCell>
                        {visible.map((column) => (
                          <TableCell
                            className={column.className}
                            data-column={column.id}
                            key={column.id}
                            numeric={column.numeric}
                            truncate={column.truncate}
                          >
                            {column.cell(row)}
                          </TableCell>
                        ))}
                        <TableCell>
                          <RowActions
                            onOpen={() => onOpenPayment(row.id)}
                            paymentId={row.id}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
              <ShortPageFill
                colSpan={visible.length + 3}
                loading={loading}
                pageSize={table.pageSize}
                result={result}
              />
            </Table>

            {/* Composed rather than props-driven: the info slot's only
                props-driven content is a selection count, which the
                `SelectionBar` already states. */}
            <TablePagination
              className={FOOTER_ONE_LINE.root}
              pageCount={result.pageCount}
              pageIndex={table.pageIndex}
            >
              <TablePaginationInfo className={FOOTER_ONE_LINE.info}>
                <ResultSummary
                  loading={loading}
                  noun={["payment", "payments"]}
                  pageIndex={table.pageIndex}
                  pageSize={table.pageSize}
                  rowCount={result.page.length}
                  totalCount={result.total}
                />
              </TablePaginationInfo>
              <TablePaginationControls className={FOOTER_ONE_LINE.controls}>
                <TablePaginationPageSize
                  className={FOOTER_ONE_LINE.pageSize}
                  onValueChange={table.setPageSize}
                  options={PAGE_SIZES}
                  value={table.pageSize}
                />
                <TablePaginationStatus
                  pageCount={result.pageCount}
                  pageIndex={table.pageIndex}
                />
                <TablePaginationButtons
                  className={FOOTER_ONE_LINE.buttons}
                  onPageIndexChange={table.setPageIndex}
                  pageCount={result.pageCount}
                  pageIndex={table.pageIndex}
                />
              </TablePaginationControls>
            </TablePagination>
          </CardContent>
        </Card>
      </div>

      <PaymentSelectionBar onClear={table.clearSelection} selected={selected} />
    </>
  );
}

/**
 * What to do with the rows you ticked. Only actions this block can actually
 * perform: a ledger's real bulk actions — refund, retry, mark reviewed — need a
 * backend, and a button that does nothing is worse than none.
 *
 * It reads from every payment, not the current result, because a selection
 * outlives the filter that was on when you made it.
 */
function PaymentSelectionBar({
  onClear,
  selected,
}: {
  onClear: () => void;
  selected: ReadonlySet<string>;
}) {
  const rows = payments.filter((payment) => selected.has(payment.id));
  const [copyFailed, setCopyFailed] = useState(false);

  return (
    <>
      {/* Sticky, last in the page column: it centres on the table beside the
          sidebar, where a fixed bar would centre on the window. The column's
          gap-6 would otherwise put 24px under the table while the bar
          shows. */}
      <SelectionBar
        className="-mt-6"
        onClear={onClear}
        open={selected.size > 0}
        position="sticky"
      >
        <SelectionBarClose />
        <SelectionBarGroup>
          <SelectionBarLabel>
            {formatCount(selected.size)}{" "}
            {selected.size === 1 ? "payment" : "payments"} selected
          </SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton
          onClick={() =>
            downloadCsv("payments-selected.csv", toPaymentsCsv(rows))
          }
        >
          <DownloadIcon />
          Export
        </SelectionBarButton>
        {/* `doneLabel` stacks "Copied" with "Copy IDs" in one cell, so the
            button, and the bar centred around it, keep their width while the
            label comes and goes on its timer. */}
        <SelectionBarButton
          doneLabel="Copied"
          onClick={(event) => {
            // No clipboard outside a secure context: skip "Copied".
            if (!window.isSecureContext) {
              event.preventDefault();
              return;
            }
            setCopyFailed(false);
            const write = navigator.clipboard
              .writeText(rows.map((row) => row.id).join("\n"))
              .catch((error: unknown) => {
                setCopyFailed(true);
                throw error;
              });
            // An older @keystoneui/react drops the returned promise; marked
            // handled, the refusal still never surfaces as an error.
            write.catch(() => undefined);
            // Returned, so "Copied" waits for the write, and a refused one
            // (no permission, a page without focus) never shows it.
            return write;
          }}
        >
          <CopyIcon />
          Copy IDs
        </SelectionBarButton>
      </SelectionBar>
      {/* A refused copy is said, not shown: text in the bar would change its
          width under the pointer. Mounted before any message, so a screen
          reader hears the message arrive. */}
      <span className="sr-only" role="status">
        {copyFailed
          ? "Couldn't copy the IDs. The browser blocked the clipboard."
          : ""}
      </span>
    </>
  );
}

/**
 * Row actions, in a trailing menu rather than a hover-revealed button.
 *
 * The button it replaces was unreachable on touch: there is no hover, and
 * `focus-visible:opacity-100` only rescues a keyboard. A ledger is also where
 * per-row actions accumulate — refund, export receipt, open the player — and a
 * menu absorbs those where a row of inline buttons cannot.
 *
 * "Copy payment ID" duplicates the icon button beside the id deliberately:
 * that one is the fast path for a value the table shows cut down, this one is
 * the labelled path for anyone who would not read an unlabelled icon.
 */
function RowActions({
  onOpen,
  paymentId,
}: {
  onOpen: () => void;
  paymentId: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" />}>
        <MoreHorizontalIcon />
        <span className="sr-only">
          Actions for payment {truncateId(paymentId)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onOpen}>
            <EyeIcon />
            View details
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={async () => {
              // No "Copied" state to hold — the menu closes on click — so this
              // needs none of what `CopyButton` manages beyond awaiting the
              // write and not throwing where the clipboard is unavailable.
              try {
                await navigator.clipboard.writeText(paymentId);
              } catch {
                // Insecure context or permission denied; nothing to undo.
              }
            }}
          >
            <CopyIcon />
            Copy payment ID
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
