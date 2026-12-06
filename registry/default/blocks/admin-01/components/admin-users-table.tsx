"use client";

import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  HashIcon,
  Ellipsis as MoreHorizontalIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import {
  defaultDirection,
  hasActiveFilters,
  PAGE_SIZES,
  STATUS_VARIANT,
  toUsersCsv,
  type UserSortKey,
} from "@/components/admin-filters";
import { AdminUsersToolbar } from "@/components/admin-users-toolbar";
import { downloadCsv } from "@/components/csv";
import { FilteredEmpty } from "@/components/filtered-empty";
import { statusLabels, type User } from "@/components/mock-users";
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
  UserColumnId,
  UsersTableState,
} from "@/components/use-users-table";

interface UserColumn {
  cell: (row: User, onOpenUser: (id: string) => void) => ReactNode;
  /** Classes for the body cell. */
  className?: string;
  /**
   * Classes for the header cell: the column's width. Every column but the
   * user's declares one, as both `w-*` and `min-w-*` (an overflowing table
   * shrinks a column to its content without the minimum), wide enough for
   * the widest value in the data. So the columns stay put when skeleton rows
   * give way to data, a page or a sort, and the user's column takes the rest.
   */
  headClassName?: string;
  /** Hideable from the Columns menu. The name column is not: it is the row. */
  id: UserColumnId | "name";
  label: ReactNode;
  /** The name the Columns menu shows, when `label` is not plain text. */
  menuLabel: string;
  numeric?: boolean;
  /** Keeps the column beside the checkbox on a phone. */
  pinned?: boolean;
  /** Present on the columns that sort. */
  sortKey?: UserSortKey;
  /**
   * The cells give their width up rather than size the column, which then
   * takes what the others leave, down to its header's minimum.
   */
  truncate?: boolean;
}

const COLUMNS: readonly UserColumn[] = [
  {
    cell: (row) => (
      <span className="font-mono text-muted-foreground text-xs">{row.id}</span>
    ),
    // Explicit width: the table distributes free space, and an id needs only
    // enough room for its own text — matching `tickets-01`'s ID column.
    // Hidden on a phone, where the user's name is what identifies the row.
    className: "max-md:hidden",
    headClassName: "w-[116px] min-w-[116px] max-md:hidden",
    id: "id",
    label: (
      <>
        <HashIcon className="size-3.5 shrink-0" />
        ID
      </>
    ),
    menuLabel: "ID",
    sortKey: "id",
  },
  {
    cell: (row, onOpenUser) => (
      // One line, the secondary value muted after a dot: the row stays on the
      // table's rung instead of growing to fit a name stacked over an email.
      // On a phone the column is pinned and stops at 40% of the screen, so
      // the email goes (the record page has it) and a long name ends in an
      // ellipsis. Wider, the cell stops at 28rem: the name keeps up to 15rem
      // and the email ends in an ellipsis, rather than one long address
      // widening the column and pushing Role, Status and the row menu out of
      // view.
      <div className="flex min-w-0 max-w-md items-baseline gap-1.5 max-md:max-w-[40vw]">
        <button
          className="min-w-0 shrink-0 cursor-pointer truncate rounded-sm text-start hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:underline max-md:shrink md:max-w-60"
          onClick={() => onOpenUser(row.id)}
          title={row.name}
          type="button"
        >
          {row.name}
        </button>
        <span aria-hidden className="text-muted-foreground max-md:hidden">
          ·
        </span>
        <span
          className="truncate text-muted-foreground max-md:hidden"
          title={row.email}
        >
          {row.email}
        </span>
      </div>
    ),
    className: AFTER_CHECKBOX,
    // Room for a name up to 15rem on a wider screen, so only the email gives
    // way; a phone keeps 8rem of name beside the checkbox.
    headClassName: `${AFTER_CHECKBOX} min-w-38 md:min-w-66`,
    id: "name",
    label: "User",
    menuLabel: "User",
    pinned: true,
    sortKey: "name",
    truncate: true,
  },
  {
    cell: (row) => row.role,
    className: "text-muted-foreground",
    headClassName: "w-21 min-w-21",
    id: "role",
    label: "Role",
    menuLabel: "Role",
    sortKey: "role",
  },
  {
    cell: (row) => row.seats,
    headClassName: "w-21 min-w-21",
    id: "seats",
    label: "Seats",
    menuLabel: "Seats",
    numeric: true,
    sortKey: "seats",
  },
  {
    cell: (row) => row.lastActive,
    className: "text-muted-foreground",
    headClassName: "w-31 min-w-31",
    id: "lastActive",
    label: "Last active",
    menuLabel: "Last active",
    sortKey: "lastActive",
  },
  {
    cell: (row) => (
      <Badge variant={STATUS_VARIANT[row.status]}>
        {statusLabels[row.status]}
      </Badge>
    ),
    headClassName: "w-28 min-w-28",
    id: "status",
    label: "Status",
    menuLabel: "Status",
  },
];

const USER_COLUMNS = COLUMNS.flatMap((column) =>
  column.id === "name" ? [] : [{ id: column.id, label: column.menuLabel }]
);

/**
 * The users table, on the payments table's design: the same toolbar, header,
 * skeleton, empty state, footer and selection bar, over different columns.
 * What is particular to users is the two-line name cell, and that a name opens
 * a full record page rather than a side panel — a user is a record you work
 * in, a payment one you glance at.
 */
export function AdminUsersTable({
  onOpenUser,
  table,
  users,
}: {
  onOpenUser: (id: string) => void;
  table: UsersTableState;
  /**
   * Every user the table was built from. A selection outlives filters and
   * pages, so the selection bar resolves its ids against these rather than
   * against the rows on show.
   */
  users: readonly User[];
}) {
  const { loading, result, selected } = table;
  const visible = COLUMNS.filter(
    (column) => column.id === "name" || !table.hiddenColumns.has(column.id)
  );
  const allOnPageSelected =
    result.page.length > 0 && result.page.every((row) => selected.has(row.id));

  return (
    <>
      {/* A real `h1`, above the card rather than inside it. `CardTitle` renders
          a div, so this section had no heading outline at all, and a title in
          the card made the panel announce itself rather than the page. */}
      <div className="flex w-full flex-col gap-6">
        <h1 className="font-semibold text-2xl tracking-tight">Users</h1>

        <Card variant="outline">
          <CardContent className="@container/table-card flex flex-col gap-4">
            <AdminUsersToolbar columns={USER_COLUMNS} table={table} />

            <Table aria-busy={loading} hoverable>
              <TableHeader>
                <TableRow>
                  <TableHead className={`w-10 ${PIN_ON_PHONES}`} pinned>
                    <Checkbox
                      aria-label="Select all users on this page"
                      checked={allOnPageSelected}
                      disabled={loading}
                      onCheckedChange={(checked) =>
                        table.togglePage(checked === true)
                      }
                    />
                  </TableHead>
                  {visible.map((column) =>
                    column.sortKey ? (
                      <SortableHead
                        className={
                          column.pinned
                            ? `${column.headClassName ?? ""} ${PIN_ON_PHONES}`
                            : column.headClassName
                        }
                        columnKey={column.sortKey}
                        defaultDirection={defaultDirection}
                        key={column.id}
                        numeric={column.numeric}
                        onSortChange={table.setSort}
                        pinned={column.pinned}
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
                  {/* One icon wide, so no visible label: "Actions" above it
                      would size the column from the header. The width is
                      the row menu's button plus the cell's padding, so the
                      column keeps it when an empty result leaves no button. */}
                  <TableHead className="w-14 min-w-14">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <SkeletonRows
                    cellClassName={(index) => visible[index]?.className}
                    checkbox
                    columns={visible.length}
                    count={result.page.length || table.pageSize}
                  />
                ) : null}
                {!loading && result.page.length === 0 ? (
                  <FilteredEmpty
                    colSpan={visible.length + 2}
                    filtered={hasActiveFilters(table.filters)}
                    noun="users"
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
                            aria-label={`Select ${row.name}`}
                            checked={selected.has(row.id)}
                            onCheckedChange={() => table.toggleRow(row.id)}
                          />
                        </TableCell>
                        {visible.map((column) => (
                          <TableCell
                            className={
                              column.pinned
                                ? `${column.className ?? ""} ${PIN_ON_PHONES}`
                                : column.className
                            }
                            data-column={column.id}
                            key={column.id}
                            numeric={column.numeric}
                            pinned={column.pinned}
                            truncate={column.truncate}
                          >
                            {column.cell(row, onOpenUser)}
                          </TableCell>
                        ))}
                        <TableCell>
                          <UserRowActions
                            name={row.name}
                            onOpen={() => onOpenUser(row.id)}
                            userId={row.id}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
              <ShortPageFill
                colSpan={visible.length + 2}
                loading={loading}
                pageSize={table.pageSize}
                result={result}
              />
            </Table>

            {/* Composed: the info slot's only props-driven content is a
                selection count, which the `SelectionBar` already states. */}
            <TablePagination
              className={FOOTER_ONE_LINE.root}
              pageCount={result.pageCount}
              pageIndex={table.pageIndex}
            >
              <TablePaginationInfo className={FOOTER_ONE_LINE.info}>
                <ResultSummary
                  loading={loading}
                  noun={["user", "users"]}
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

      <UserSelectionBar
        onClear={table.clearSelection}
        selected={selected}
        users={users}
      />
    </>
  );
}

/**
 * The same two actions as the payments bar, for the same reason: this block
 * can perform them. Role changes, invites and suspensions need a backend, and
 * buttons that do nothing were what this bar used to carry.
 */
function UserSelectionBar({
  onClear,
  selected,
  users,
}: {
  onClear: () => void;
  selected: ReadonlySet<string>;
  users: readonly User[];
}) {
  const rows = users.filter((user) => selected.has(user.id));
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
            {selected.size === 1 ? "user" : "users"} selected
          </SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton
          onClick={() => downloadCsv("users-selected.csv", toUsersCsv(rows))}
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
 * The button it replaces was unreachable on touch — `focus-visible` rescues a
 * keyboard, not a finger. The name stays clickable, so opening a record keeps
 * its one-click path.
 */
function UserRowActions({
  name,
  onOpen,
  userId,
}: {
  name: string;
  onOpen: () => void;
  userId: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" />}>
        <MoreHorizontalIcon />
        <span className="sr-only">Actions for {name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onOpen}>
            <EyeIcon />
            View details
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(userId);
              } catch {
                // Insecure context or permission denied; nothing to undo.
              }
            }}
          >
            <CopyIcon />
            Copy user ID
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
