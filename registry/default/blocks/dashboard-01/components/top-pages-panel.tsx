"use client";

import { formatValue } from "@/components/chart-formatters";
import type { PageRow } from "@/components/mock-analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
} from "@/components/ui/table";
import { TablePagination } from "@/components/ui/table-pagination";

export type PageSortKey = "bounce" | "conversion" | "path" | "views";
export type SortDirection = "asc" | "desc";

const columns = [
  { key: "path", label: "Page", numeric: false },
  { key: "views", label: "Views", numeric: true },
  { key: "bounce", label: "Bounce", numeric: true },
  { key: "conversion", label: "Conversion", numeric: true },
] as const;

interface TopPagesPanelProps {
  onPageIndexChange: (index: number) => void;
  onPageSizeChange: (size: number) => void;
  onSort: (key: PageSortKey) => void;
  pageCount: number;
  pageIndex: number;
  pageSize: number;
  rows: readonly PageRow[];
  sort: { direction: SortDirection; key: PageSortKey } | null;
  totalCount: number;
}

export function TopPagesPanel({
  onPageIndexChange,
  onPageSizeChange,
  onSort,
  pageCount,
  pageIndex,
  pageSize,
  rows,
  sort,
  totalCount,
}: TopPagesPanelProps) {
  return (
    // The table goes in CardContent, so the title, the row separators and the
    // cell text all share the card's horizontal padding. Zeroing the spacing
    // is for a card that is *only* a table -- with a title above it, a flush
    // table leaves the heading indented three times further than the columns.
    <Card variant="outline">
      <CardHeader>
        <CardTitle className="font-semibold">Top pages</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <Table hoverable>
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  // On a phone the page path stays in view while the numbers
                  // scroll under it; wider screens show every column.
                  className={index === 0 ? "md:static" : undefined}
                  key={column.key}
                  numeric={column.numeric}
                  pinned={index === 0}
                  // `null`, not omitted: every column here sorts, so each one
                  // reports aria-sort="none" until it becomes the active column.
                  sortDirection={
                    sort?.key === column.key ? sort.direction : null
                  }
                >
                  <TableSortButton
                    direction={sort?.key === column.key ? sort.direction : null}
                    onClick={() => onSort(column.key)}
                  >
                    {column.label}
                  </TableSortButton>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableEmpty colSpan={columns.length}>
                <p className="py-10 text-center text-muted-foreground text-sm">
                  No pages in this period.
                </p>
              </TableEmpty>
            ) : (
              rows.map((row) => (
                <TableRow key={row.path}>
                  <TableCell className="md:static" pinned>
                    {/* Capped, or a long slug makes the pinned column wider
                        than the phone's scroller and the numbers scroll
                        under it with nowhere to come out. 40% on a phone,
                        as the users table pins its names; 28rem wider. */}
                    <span
                      className="block max-w-[40vw] truncate md:max-w-md"
                      title={row.path}
                    >
                      {row.path}
                    </span>
                  </TableCell>
                  <TableCell numeric>
                    {formatValue(row.views, "number")}
                  </TableCell>
                  <TableCell numeric>
                    {formatValue(row.bounce, "percent")}
                  </TableCell>
                  <TableCell numeric>
                    {formatValue(row.conversion, "percent")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          onPageIndexChange={onPageIndexChange}
          onPageSizeChange={onPageSizeChange}
          pageCount={pageCount}
          pageIndex={pageIndex}
          pageSize={pageSize}
          pageSizeOptions={[5, 10, 20, 50]}
          totalCount={totalCount}
        />
      </CardContent>
    </Card>
  );
}
