import { Skeleton } from "@keystoneui/react/skeleton";

const COUNT = new Intl.NumberFormat("en-US");

/** A count grouped the way the rest of the block prints numbers: 1,284. */
export function formatCount(value: number): string {
  return COUNT.format(value);
}

/**
 * How much of the result set is on screen.
 *
 * Shared between this block's two tables, which asked the same question with
 * the same arithmetic and differed only in the noun.
 *
 * It is not what the pagination status says: `Page 2 of 2` reads the same
 * whether that page holds ten rows or the three left over. Nor is it the
 * selection count — `SelectionBar` already states that.
 *
 * Deliberately a block file rather than a library prop. `TablePaginationInfo`
 * already accepts `children`, which is the composition answer, and the whole
 * of the rest is two lines of arithmetic and a plural.
 */
export function ResultSummary({
  loading = false,
  noun,
  pageIndex,
  pageSize,
  rowCount,
  totalCount,
}: {
  /** The table's request is in flight. */
  loading?: boolean;
  /** Singular and plural, because English will not derive one from the other. */
  noun: [string, string];
  pageIndex: number;
  pageSize: number;
  rowCount: number;
  totalCount: number;
}) {
  if (totalCount === 0) {
    // Before the first answer there is no count yet. A narrow footer hides an
    // empty summary and lifts the pager into its line, so the count landing
    // pushed the pager down; a bar one text line tall holds its place.
    // Hidden from assistive tech: the table's `aria-busy` says "loading".
    return loading ? (
      <div aria-hidden className="flex h-5 items-center">
        <Skeleton className="h-3.5 w-40" />
      </div>
    ) : null;
  }

  const first = pageIndex * pageSize + 1;
  const last = pageIndex * pageSize + rowCount;

  return (
    <>
      Showing {formatCount(first)}–{formatCount(last)} of{" "}
      {formatCount(totalCount)} {totalCount === 1 ? noun[0] : noun[1]}
    </>
  );
}
