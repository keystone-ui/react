"use client";

import { Button } from "@keystoneui/react/button";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@keystoneui/react/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import {
  ChevronDown as ChevronDownIcon,
  ChevronRight as ChevronRightIcon,
  Columns3 as ColumnsIcon,
  Download as ExportIcon,
  ListFilter as FilterIcon,
  Ellipsis as MoreIcon,
  Trash2 as RemoveIcon,
  RotateCcw as ResetIcon,
  Rows3 as RowHeightIcon,
  ArrowDownToLine as SaveIcon,
  ArrowUpDown as SortIcon,
  SlidersHorizontal as ViewIcon,
} from "lucide-react";
import { useState } from "react";
import { FilterPanel, pruneFilters } from "./lead-filter-menu";
import { type AppliedFilter, isComplete } from "./lead-filters";
import {
  ChangedDot,
  cycleTab,
  FLUSH_COMMAND,
  MenuPage,
  MenuPageHeader,
  NO_CHECK,
  useMenuPages,
} from "./lead-menu-pages";
import type { ViewChanges } from "./lead-views";
import {
  type RowSize,
  type Sort,
  type SortKey,
  TOGGLEABLE_COLUMNS,
} from "./leads-table";

/** Each sortable field, with its directions in words that fit it. */
const SORT_FIELDS: {
  asc: string;
  desc: string;
  key: SortKey;
  label: string;
}[] = [
  { asc: "A to Z", desc: "Z to A", key: "company", label: "Company" },
  { asc: "Low to high", desc: "High to low", key: "value", label: "Value" },
  {
    asc: "Low to high",
    desc: "High to low",
    key: "probability",
    label: "Probability",
  },
  {
    asc: "Soonest first",
    desc: "Latest first",
    key: "expectedClose",
    label: "Expected close",
  },
  {
    asc: "Shortest first",
    desc: "Longest first",
    key: "quietFor",
    label: "Quiet for",
  },
];

const ROW_SIZES: { label: string; value: RowSize }[] = [
  { label: "Compact", value: "sm" },
  { label: "Default", value: "default" },
  { label: "Comfortable", value: "lg" },
];

type Page = "filters" | "sort" | "columns" | "rows";

interface ViewMenuProps {
  /** Which parts differ from how the view was saved. */
  changes: ViewChanges;
  filters: AppliedFilter[];
  hidden: ReadonlySet<string>;
  /** The view's name, for the menu's title. */
  label: string;
  onFiltersChange: (next: AppliedFilter[]) => void;
  onHiddenChange: (next: ReadonlySet<string>) => void;
  /** Back to the saved view, every part of it. */
  onReset: () => void;
  /** Back to the saved filters only, from the Filter page. */
  onResetFilters: () => void;
  /** Save every part of the view for everyone. */
  onSave: () => void;
  /** Save the filters only, from the Filter page. */
  onSaveFilters: () => void;
  onSizeChange: (next: RowSize) => void;
  onSortChange: (next: Sort | null) => void;
  size: RowSize;
  sort: Sort | null;
}

/**
 * The View button and its menu: the whole saved view in one place, as
 * Notion's view settings are. Filter, sort, columns and row height are each a
 * row with its current value that opens a page; a dot marks what differs from
 * how the view was saved, with Save for everyone and Reset view below. The
 * Filter page is the same panel the Filter button opens.
 */
export function ViewMenu({
  changes,
  filters,
  hidden,
  label,
  onFiltersChange,
  onHiddenChange,
  onReset,
  onResetFilters,
  onSave,
  onSaveFilters,
  onSizeChange,
  onSortChange,
  size,
  sort,
}: ViewMenuProps) {
  const [open, setOpen] = useState(false);
  const pages = useMenuPages<Page>();
  const sortField = SORT_FIELDS.find((field) => field.key === sort?.key);
  const shown = TOGGLEABLE_COLUMNS.length - hidden.size;

  const applied = filters.filter(isComplete).length;
  const changed = Object.values(changes).some(Boolean);
  const layoutChanged = changes.sort || changes.columns || changes.rows;
  const summaries: Record<Page, string> = {
    filters: applied ? String(applied) : "None",
    columns:
      hidden.size === 0 ? "All" : `${shown} of ${TOGGLEABLE_COLUMNS.length}`,
    rows: ROW_SIZES.find((entry) => entry.value === size)?.label ?? "",
    sort:
      sort && sortField
        ? `${sortField.label}, ${sortField[sort.direction].toLowerCase()}`
        : "None",
  };

  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          pages.reset();
          pruneFilters(filters, onFiltersChange);
        }
      }}
      open={open}
    >
      <PopoverTrigger render={<Button size="sm" variant="outline" />}>
        <ViewIcon aria-hidden />
        {/* Filters have their own button and dot; this one is for the rest
            of the view. */}
        <ChangedDot changed={layoutChanged}>View</ChangedDot>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        onKeyDown={cycleTab}
        className={
          pages.page === "filters"
            ? "w-80 overflow-hidden p-1"
            : "w-72 overflow-hidden p-1"
        }
      >
        <MenuPage direction={pages.direction} pageKey={pages.page ?? "root"}>
          {pages.page === "filters" ? (
            <FilterPanel
              changed={changes.filters}
              filters={filters}
              onChange={onFiltersChange}
              onExit={pages.back}
              onReset={onResetFilters}
              onSave={onSaveFilters}
            />
          ) : null}
          {pages.page === "sort" ? (
            <SortPage
              onBack={pages.back}
              onSortChange={onSortChange}
              sort={sort}
            />
          ) : null}
          {pages.page === "columns" ? (
            <ColumnsPage
              hidden={hidden}
              onBack={pages.back}
              onHiddenChange={onHiddenChange}
            />
          ) : null}
          {pages.page === "rows" ? (
            <RowsPage
              onBack={pages.back}
              onSizeChange={onSizeChange}
              size={size}
            />
          ) : null}
          {pages.page === null ? (
            <Command className={FLUSH_COMMAND} data-size="compact" loop>
              <p className="px-2 pt-1.5 pb-1 text-muted-foreground text-sm">
                {label} view
              </p>
              <CommandList label="View settings">
                <CommandGroup>
                  {(
                    [
                      ["filters", "Filter", FilterIcon],
                      ["sort", "Sort", SortIcon],
                      ["columns", "Columns", ColumnsIcon],
                      ["rows", "Row height", RowHeightIcon],
                    ] as const
                  ).map(([page, name, Icon]) => (
                    <CommandItem
                      className={NO_CHECK}
                      key={page}
                      onSelect={() => pages.push(page)}
                      value={name}
                    >
                      <Icon aria-hidden />
                      <span className="shrink-0">{name}</span>
                      {changes[page] ? (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-warning"
                          title="Not saved"
                        >
                          <span className="sr-only">, not saved</span>
                        </span>
                      ) : null}
                      <span className="ms-auto min-w-0 truncate text-muted-foreground text-xs">
                        {summaries[page]}
                      </span>
                      <ChevronRightIcon
                        aria-hidden
                        className="text-muted-foreground"
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
                {changed ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup>
                      <CommandItem
                        className={NO_CHECK}
                        onSelect={onSave}
                        value="save-view"
                      >
                        <SaveIcon aria-hidden />
                        Save for everyone
                      </CommandItem>
                      <CommandItem
                        className={NO_CHECK}
                        onSelect={onReset}
                        value="reset-view"
                      >
                        <ResetIcon aria-hidden />
                        Reset view
                      </CommandItem>
                    </CommandGroup>
                  </>
                ) : null}
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    className={NO_CHECK}
                    onSelect={() => setOpen(false)}
                    value="Export"
                  >
                    <ExportIcon aria-hidden />
                    Export as CSV
                  </CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>
          ) : null}
        </MenuPage>
      </PopoverContent>
    </Popover>
  );
}

function SortPage({
  onBack,
  onSortChange,
  sort,
}: {
  onBack: () => void;
  onSortChange: (next: Sort | null) => void;
  sort: Sort | null;
}) {
  const field = SORT_FIELDS.find((entry) => entry.key === sort?.key);
  return (
    <>
      <MenuPageHeader onBack={onBack} title="Sort">
        {sort && field ? (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    aria-label={`${field[sort.direction]}. Change the direction`}
                    className="gap-1 px-1.5 font-normal text-muted-foreground"
                    size="xs"
                    variant="ghost"
                  />
                }
              >
                {field[sort.direction]}
                <ChevronDownIcon aria-hidden className="size-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-40"
                size="compact"
              >
                <DropdownMenuRadioGroup
                  onValueChange={(next) =>
                    onSortChange({
                      direction: next as Sort["direction"],
                      key: sort.key,
                    })
                  }
                  value={sort.direction}
                >
                  <DropdownMenuRadioItem value="asc">
                    {field.asc}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="desc">
                    {field.desc}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    aria-label="More actions for the sort"
                    className="ms-auto text-muted-foreground"
                    size="icon-xs"
                    variant="ghost"
                  />
                }
              >
                <MoreIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="min-w-44"
                size="compact"
              >
                <DropdownMenuItem
                  onClick={() => onSortChange(null)}
                  variant="destructive"
                >
                  <RemoveIcon aria-hidden />
                  Remove sort
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : null}
      </MenuPageHeader>
      <Command className={FLUSH_COMMAND} data-size="compact" loop>
        <CommandList label="Sort by">
          <CommandGroup>
            {SORT_FIELDS.map((entry) => {
              const on = sort?.key === entry.key;
              return (
                <CommandItem
                  data-checked={on}
                  key={entry.key}
                  onSelect={() =>
                    onSortChange({
                      direction: on && sort ? sort.direction : "desc",
                      key: entry.key,
                    })
                  }
                  value={entry.label}
                >
                  {entry.label}
                  {on ? <span className="sr-only">, sorted by</span> : null}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </>
  );
}

function ColumnsPage({
  hidden,
  onBack,
  onHiddenChange,
}: {
  hidden: ReadonlySet<string>;
  onBack: () => void;
  onHiddenChange: (next: ReadonlySet<string>) => void;
}) {
  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onHiddenChange(next);
  };
  return (
    <>
      <MenuPageHeader onBack={onBack} title="Columns">
        {hidden.size > 0 ? (
          <Button
            className="ms-auto font-normal text-muted-foreground"
            onClick={() => onHiddenChange(new Set())}
            size="xs"
            variant="ghost"
          >
            Show all
          </Button>
        ) : null}
      </MenuPageHeader>
      <Command className={FLUSH_COMMAND} data-size="compact" loop>
        <CommandList label="Columns">
          <CommandGroup>
            <CommandItem data-checked disabled value="Company">
              Company
              <span className="text-muted-foreground text-xs">
                Always shown
              </span>
            </CommandItem>
            {TOGGLEABLE_COLUMNS.map((column) => {
              const on = !hidden.has(column.id);
              return (
                <CommandItem
                  data-checked={on}
                  key={column.id}
                  onSelect={() => toggle(column.id)}
                  value={column.label}
                >
                  <column.icon aria-hidden />
                  {column.label}
                  <span className="sr-only">{on ? ", shown" : ", hidden"}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </>
  );
}

function RowsPage({
  onBack,
  onSizeChange,
  size,
}: {
  onBack: () => void;
  onSizeChange: (next: RowSize) => void;
  size: RowSize;
}) {
  return (
    <>
      <MenuPageHeader onBack={onBack} title="Row height" />
      <Command className={FLUSH_COMMAND} data-size="compact" loop>
        <CommandList label="Row height">
          <CommandGroup>
            {ROW_SIZES.map((entry) => (
              <CommandItem
                data-checked={entry.value === size}
                key={entry.value}
                onSelect={() => onSizeChange(entry.value)}
                value={entry.label}
              >
                {entry.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </>
  );
}
