"use client";

import { Skeleton } from "@keystoneui/react/skeleton";
import { TableCell, TableRow } from "@keystoneui/react/table";

/**
 * Placeholder rows while the table's request is in flight.
 *
 * Built to the real rows' height so nothing moves when the data lands: the
 * actions cell holds a 32px box — the `icon-sm` trigger the real row has — and
 * a two-line column (a name over an email) gets two bars at the real lines'
 * heights. The count is the previous page's, so a refetch does not
 * collapse the table to a single row and spring back.
 *
 * The bars fill their cell up to a cap instead of having a width of their
 * own: a fixed-width bar sized the column, so every column jumped when the
 * data replaced it. The headers' widths decide the columns, loading or not.
 *
 * Hidden from assistive tech: the table's `aria-busy` is what says "loading".
 * Grey bars announced cell by cell would be noise.
 */
export function SkeletonRows({
  cellClassName,
  checkbox = false,
  columns,
  count,
  twoLine,
}: {
  /** A data column's classes, so a column hidden on a phone hides here too. */
  cellClassName?: (column: number) => string | undefined;
  checkbox?: boolean;
  /** Data columns between the checkbox and the actions. */
  columns: number;
  count: number;
  /** The data column, by index, that holds two lines of text. */
  twoLine?: number;
}) {
  // Placeholders have no identity of their own; position is the only key.
  return Array.from({ length: count }, (_row, row) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: placeholders, keyed by slot
    <TableRow aria-hidden data-skeleton-row="" key={row}>
      {checkbox ? (
        <TableCell>
          <Skeleton className="size-4" />
        </TableCell>
      ) : null}
      {Array.from({ length: columns }, (_column, column) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: placeholders, keyed by slot
        <TableCell className={cellClassName?.(column)} key={column}>
          {column === twoLine ? (
            <div className="flex flex-col">
              <div className="flex h-5 items-center">
                <Skeleton className="h-3.5 w-full max-w-28" />
              </div>
              <div className="flex h-4 items-center">
                <Skeleton className="h-3 w-full max-w-40" />
              </div>
            </div>
          ) : (
            <div className="flex h-5 items-center">
              {/* Varied widths so the column does not read as a grid of
                  identical bricks. */}
              <Skeleton className={WIDTHS[(row + column) % WIDTHS.length]} />
            </div>
          )}
        </TableCell>
      ))}
      <TableCell>
        <div className="size-8" />
      </TableCell>
    </TableRow>
  ));
}

const WIDTHS = [
  "h-3.5 w-full max-w-24",
  "h-3.5 w-full max-w-16",
  "h-3.5 w-full max-w-20",
  "h-3.5 w-full max-w-12",
];

/**
 * Blank space after a short last page, as tall as the rows it is missing.
 *
 * Without it the pager rose by those rows when Next reached the last page,
 * so a second click landed below Previous instead of on it. A table that
 * fits on one page gets none: it is as tall as its rows. While a page loads,
 * the skeleton stands in for the rows on show (see `SkeletonRows`' `count`)
 * and this makes up the rest, so the height holds both ways.
 */
export function ShortPageFill({
  colSpan,
  loading,
  pageSize,
  result,
}: {
  /** Every column, checkbox and actions included. */
  colSpan: number;
  loading: boolean;
  pageSize: number;
  result: { page: readonly unknown[]; pageCount: number };
}) {
  const shown = loading ? result.page.length || pageSize : result.page.length;
  const missing = result.pageCount > 1 ? Math.max(0, pageSize - shown) : 0;
  if (missing === 0) {
    return null;
  }
  return (
    <tbody aria-hidden="true" data-short-page-fill="">
      <tr>
        <td
          colSpan={colSpan}
          style={{
            height: `calc(var(--ks-table-row-height, 2.5rem) * ${missing})`,
          }}
        />
      </tr>
    </tbody>
  );
}
