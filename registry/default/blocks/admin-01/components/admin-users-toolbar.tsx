"use client";

import { DownloadIcon, SearchIcon, XIcon } from "lucide-react";
import {
  addableKeys,
  defaultDirection,
  directionLabel,
  filterDef,
  hasActiveFilters,
  SORT_KEYS,
  toUsersCsv,
  visibleKeys,
} from "@/components/admin-filters";
import { AdminFiltersDrawer } from "@/components/admin-filters-drawer";
import { ColumnsMenu } from "@/components/columns-menu";
import { downloadCsv } from "@/components/csv";
import { AddFilterMenu, usePillRow } from "@/components/filter-pills";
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
import type {
  UserColumnId,
  UsersTableState,
} from "@/components/use-users-table";
import { UserFilterPill } from "@/components/user-filter-pills";

/**
 * The users toolbar: the payments toolbar's layout over the users vocabulary.
 *
 * Search, one self-describing pill per filter, `+ Add filter`, Clear all; at
 * the far end Columns, Export and Sort. Below `sm`, search and a Filters
 * drawer. See `AdminPaymentsToolbar` for the reasoning — the point of this
 * file is that there is none of its own to give.
 */
export function AdminUsersToolbar({
  columns,
  table,
}: {
  columns: readonly { id: UserColumnId; label: string }[];
  table: UsersTableState;
}) {
  // One export, the same rows wherever it is asked for: every filtered and
  // sorted row, not the page — and off while a request is in flight, or it
  // would write the rows the last query returned.
  const exportCsv = () =>
    downloadCsv("users.csv", toUsersCsv(table.result.all));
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
      <div className="flex flex-wrap items-center gap-2">
        {/* A floor on the field's width, so a full row wraps its right-hand
          group onto a second line rather than crushing search to a stub. */}
        <InputGroup
          className="min-w-0 flex-1 sm:min-w-40 sm:max-w-xs"
          size="sm"
        >
          <InputGroupAddon align="inline-start">
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search users"
            onChange={(event) => patchFilters({ search: event.target.value })}
            placeholder="Search name or email…"
            type="search"
            value={filters.search}
          />
        </InputGroup>

        <div
          className="hidden flex-wrap items-center gap-2 sm:flex"
          ref={row.rowRef}
        >
          {visibleKeys(filters, added).map((key) => (
            <UserFilterPill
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
            <Button
              className="text-muted-foreground hover:text-foreground"
              onClick={table.clearFilters}
              size="sm"
              variant="ghost"
            >
              <XIcon />
              Clear all
            </Button>
          )}
        </div>

        <div className="hidden shrink-0 items-center gap-2 sm:ml-auto sm:flex">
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

        <div className="shrink-0 sm:hidden">
          <AdminFiltersDrawer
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
    </div>
  );
}
