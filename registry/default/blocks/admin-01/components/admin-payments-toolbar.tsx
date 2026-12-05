"use client";

import { DownloadIcon, SearchIcon, XIcon } from "lucide-react";
import { ColumnsMenu } from "@/components/columns-menu";
import { downloadCsv } from "@/components/csv";
import { AddFilterMenu, usePillRow } from "@/components/filter-pills";
import { PaymentFilterPill } from "@/components/payment-filter-pills";
import {
  addableKeys,
  defaultDirection,
  directionLabel,
  filterDef,
  hasActiveFilters,
  SORT_KEYS,
  toPaymentsCsv,
  visibleKeys,
} from "@/components/payment-filters";
import { PaymentFiltersDrawer } from "@/components/payment-filters-drawer";
import {
  COMPACT_BUTTON,
  COMPACT_LABEL,
  SortMenu,
} from "@/components/sort-menu";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Reel } from "@/components/ui/reel";
import type {
  PaymentColumnId,
  PaymentsTableState,
} from "@/components/use-payments-table";

/**
 * Search, then one self-describing pill per filter, then `+ Add filter`; at the
 * far end, how the table is viewed — Columns, Export, Sort.
 *
 * Each pill names its own dimension — `Action: Deposit` rather than `Deposit`
 * — which is what lets the control double as the record of what is applied.
 * That is why there is no chip row underneath: a chip repeating a pill you can
 * already see is a second copy of the same fact, and the two can drift.
 *
 * Six pills at once would scroll before anyone had used one, so the row starts
 * with the two most common cuts and the rest are added on demand. Any pill can
 * come off again. A filter that holds a value always shows its pill
 * regardless — see `visibleKeys`.
 *
 * The right-hand group changes how the rows are shown, not which rows, so it
 * sits apart from the pills and each control names itself — `Sort:` reads as a
 * sort, not one more filter. The headers sort too, and both write the one
 * `sort` state, so a header click moves the menu's check and back.
 *
 * From `md` up it is two rows that never wrap: search and the view controls,
 * then the pills in a Reel that scrolls sideways once they outgrow the card.
 * Below `md` the pills and the right-hand group fold away and the drawer
 * carries all of it — every filter, then Sort, Columns and Export in a View
 * section of their own. A row of pills becomes a column of pills on a phone,
 * which buries the table it is filtering; and a control the desktop has and a
 * phone lacks is a capability the phone does not have.
 */
export function AdminPaymentsToolbar({
  columns,
  table,
}: {
  columns: readonly { id: PaymentColumnId; label: string }[];
  table: PaymentsTableState;
}) {
  // One export, the same rows wherever it is asked for: every filtered and
  // sorted row, not the page — and off while a request is in flight, or it
  // would write the rows the last query returned.
  const exportCsv = () =>
    downloadCsv("payments.csv", toPaymentsCsv(table.result.all));
  const exportDisabled = table.loading || table.result.total === 0;
  const { added, filters, patchFilters } = table;
  const row = usePillRow({
    onAdd: table.addFilter,
    onRemove: table.removeFilter,
  });

  return (
    // The toolbar measures itself: its view buttons turn to icons when it is
    // narrow, wherever the window is (see COMPACT_BUTTON).
    <div className="@container/toolbar">
      <div className="flex flex-col gap-2">
        {/* Row 1: search, then how the table is shown. It never wraps. */}
        <div className="flex items-center gap-2">
          <InputGroup className="min-w-0 flex-1 md:max-w-xs" size="sm">
            <InputGroupAddon align="inline-start">
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search payments by email"
              onChange={(event) => patchFilters({ email: event.target.value })}
              placeholder="Search email…"
              type="search"
              value={filters.email}
            />
          </InputGroup>

          <div className="ms-auto hidden shrink-0 items-center gap-2 md:flex">
            <ColumnsMenu
              columns={columns}
              hidden={table.hiddenColumns}
              onToggle={table.toggleColumn}
            />
            <Button
              className={COMPACT_BUTTON}
              disabled={exportDisabled}
              onClick={exportCsv}
              size="sm"
              variant="outline"
            >
              <DownloadIcon />
              <span className={COMPACT_LABEL}>Export</span>
            </Button>
            <SortMenu
              defaultDirection={defaultDirection}
              directionLabel={directionLabel}
              keys={SORT_KEYS}
              onSortChange={table.setSort}
              sort={table.sort}
            />
          </div>

          <div className="shrink-0 md:hidden">
            <PaymentFiltersDrawer
              filters={filters}
              onChange={patchFilters}
              onSortChange={table.setSort}
              sort={table.sort}
              view={{
                columns,
                exportDisabled,
                hiddenColumns: table.hiddenColumns,
                onExport: exportCsv,
                onToggleColumn: table.toggleColumn,
                rowCount: table.result.total,
              }}
            />
          </div>
        </div>

        {/* Row 2, from md up: the filters, on one line that scrolls sideways
          once there are more than fit, as Notion's filter bar does. Below md
          they fold into the drawer. */}
        <Reel className="-mx-1 hidden md:block">
          <div className="flex w-max items-center gap-2" ref={row.rowRef}>
            {visibleKeys(filters, added).map((key) => (
              <PaymentFilterPill
                autoOpen={key === row.opening}
                filters={filters}
                key={key}
                onChange={patchFilters}
                onPin={table.addFilter}
                onRemove={row.remove}
                pillKey={key}
              />
            ))}

            <AddFilterMenu
              items={addableKeys(filters, added).map((key) => ({
                key,
                label: filterDef(key).label,
              }))}
              onAdd={row.add}
            />

            {hasActiveFilters(filters) && (
              // Muted at rest: undoing everything is the least likely thing you
              // came here to do, and it sits next to the control you probably did.
              // It brightens on hover so it still answers when pointed at.
              <Button
                className="text-muted-foreground hover:text-foreground active:text-foreground"
                onClick={table.clearFilters}
                size="sm"
                variant="ghost"
              >
                <XIcon />
                Clear all
              </Button>
            )}
          </div>
        </Reel>
      </div>
    </div>
  );
}
