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
  FilterMenuIndicator,
  FilterMenuPage,
  FilterMenuPageHeader,
  FilterMenuPanel,
  FilterMenuSurface,
  pruneFilters,
  useFilterMenuPages,
} from "@keystoneui/react/filter-menu";
import {
  IconPicker,
  type IconPickerChangeReason,
  IconPickerValue,
} from "@keystoneui/react/icon-picker";
import { Input } from "@keystoneui/react/input";
import {
  SmilePlus as AddIconIcon,
  ChevronDown as ChevronDownIcon,
  ChevronRight as ChevronRightIcon,
  Columns3 as ColumnsIcon,
  Copy as DuplicateIcon,
  Download as ExportIcon,
  ListFilter as FilterIcon,
  Group as GroupIcon,
  Ellipsis as MoreIcon,
  Trash2 as RemoveIcon,
  RotateCcw as ResetIcon,
  Rows3 as RowHeightIcon,
  CopyPlus as SaveAsNewIcon,
  ArrowDownToLine as SaveIcon,
  ArrowUpDown as SortIcon,
  SlidersHorizontal as ViewIcon,
} from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { type AppliedFilter, isComplete, leadFilters } from "./lead-filters";
import {
  GROUP_FIELDS,
  type GroupKey,
  NEW_VIEW_ICON,
  type SavedView,
  type ViewChanges,
} from "./lead-views";
import {
  type RowSize,
  type Sort,
  type SortKey,
  TOGGLEABLE_COLUMNS,
} from "./leads-table";

const FLUSH_COMMAND = "rounded-none bg-transparent p-0";
const NO_CHECK = "[&>svg:last-child]:hidden";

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

type Page =
  | "filters"
  | "sort"
  | "columns"
  | "group"
  | "rows"
  | "new-view"
  | "icon"
  | "new-view-icon";

/** The view a Duplicate or Save as new view page is making. */
interface NewViewDraft {
  icon: string | null;
  label: string;
}

interface ViewMenuProps {
  /** Which parts differ from how the view was saved. */
  changes: ViewChanges;
  filters: AppliedFilter[];
  /** What the rows are grouped by, or null for one list. */
  group: GroupKey | null;
  hidden: ReadonlySet<string>;
  /** Deletes a saved view. Built-in views can't be deleted. */
  onDeleteView: () => void;
  onExport: () => void;
  onFiltersChange: (next: AppliedFilter[]) => void;
  onGroupChange: (next: GroupKey | null) => void;
  onHiddenChange: (next: ReadonlySet<string>) => void;
  /** Back to the saved view, every part of it. */
  onReset: () => void;
  /** Back to the saved filters only, from the Filter page. */
  onResetFilters: () => void;
  /** Save every part of the view for everyone. */
  onSave: () => void;
  /** Keep the changes as a view of their own, with a name and an icon. */
  onSaveAsNew: (label: string, icon: string | null) => void;
  /** Save the filters only, from the Filter page. */
  onSaveFilters: () => void;
  onSizeChange: (next: RowSize) => void;
  onSortChange: (next: Sort | null) => void;
  /** Renames a saved view or changes its icon. */
  onViewChange: (patch: { icon?: string | null; label?: string }) => void;
  size: RowSize;
  sort: Sort | null;
  /** The view the menu edits. */
  view: SavedView;
}

/** What each row of the root page shows at its end: the current value. */
function summariesOf({
  applied,
  group,
  hidden,
  size,
  sort,
}: {
  applied: number;
  group: GroupKey | null;
  hidden: ReadonlySet<string>;
  size: RowSize;
  sort: Sort | null;
}): Record<Page, string> {
  const sortField = SORT_FIELDS.find((field) => field.key === sort?.key);
  const shown = TOGGLEABLE_COLUMNS.length - hidden.size;
  return {
    filters: applied ? String(applied) : "None",
    icon: "",
    "new-view": "",
    "new-view-icon": "",
    columns:
      hidden.size === 0 ? "All" : `${shown} of ${TOGGLEABLE_COLUMNS.length}`,
    group: GROUP_FIELDS.find((field) => field.key === group)?.label ?? "None",
    rows: ROW_SIZES.find((entry) => entry.value === size)?.label ?? "",
    sort:
      sort && sortField
        ? `${sortField.label}, ${sortField[sort.direction].toLowerCase()}`
        : "None",
  };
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
  group,
  hidden,
  onDeleteView,
  onExport,
  onFiltersChange,
  onGroupChange,
  onHiddenChange,
  onReset,
  onResetFilters,
  onSave,
  onSaveAsNew,
  onSaveFilters,
  onSizeChange,
  onSortChange,
  onViewChange,
  size,
  sort,
  view,
}: ViewMenuProps) {
  const [open, setOpen] = useState(false);
  const pages = useFilterMenuPages<Page>();
  // A close is settled once the menu has faded out, not while: settling
  // earlier jumped it back to its first page and dropped unfinished filter
  // rows mid-fade. A reopen during the fade cancels the close, and Base UI
  // then never reports it complete, so the menu settles it as it opens
  // instead of coming back on the page it closed on.
  const closing = useRef(false);
  const settleClose = () => {
    closing.current = false;
    pages.reset();
    pruneFilters(leadFilters, filters, onFiltersChange);
  };
  const changeOpen = (next: boolean) => {
    if (next && closing.current) {
      settleClose();
    }
    if (!next && open) {
      closing.current = true;
    }
    setOpen(next);
  };
  // Closing from an action (save, delete, export) skips onOpenChange.
  const close = () => changeOpen(false);
  // The new view's name and icon live here, not in its page, so they survive
  // a trip to the icon page and back.
  const [draft, setDraft] = useState<NewViewDraft>({ icon: null, label: "" });
  const startNewView = () => {
    setDraft({
      icon: view.icon ?? NEW_VIEW_ICON,
      label: changed ? "" : `${view.label} copy`,
    });
    pages.push("new-view");
  };
  // A pick goes back to the page the picker came from; a colour or Shuffle
  // changes the icon in place, so the picker stays.
  const pickIcon =
    (apply: (icon: string | null) => void) =>
    (icon: string | null, reason: IconPickerChangeReason) => {
      apply(icon);
      if (reason !== "color" && reason !== "shuffle") {
        pages.back();
      }
    };
  const applied = filters.filter(isComplete).length;
  const changed = Object.values(changes).some(Boolean);
  const layoutChanged =
    changes.sort || changes.columns || changes.group || changes.rows;
  const summaries = summariesOf({ applied, group, hidden, size, sort });

  return (
    <FilterMenuSurface
      label="View settings"
      onOpenChange={changeOpen}
      onOpenChangeComplete={(next) => {
        if (!next) {
          settleClose();
        }
      }}
      open={open}
      trigger={
        <Button
          // In a narrow view, the icon alone: the toolbar shares the views row. No
          // gap, or the dot's empty wrapper would push the icon off center.
          className="relative @max-2xl/filter-toolbar:w-8 @max-2xl/filter-toolbar:gap-0 @max-2xl/filter-toolbar:px-0"
          size="sm"
          variant="outline"
        />
      }
      triggerContent={
        <>
          <ViewIcon aria-hidden />
          {/* Filters have their own button and dot; this one is for the
              rest of the view. */}
          <FilterMenuIndicator changed={layoutChanged}>
            <span className="@max-2xl/filter-toolbar:sr-only">View</span>
          </FilterMenuIndicator>
        </>
      }
      className={
        // The filter panel and the icon picker are 320px wide.
        pages.page === "filters" ||
        pages.page === "icon" ||
        pages.page === "new-view-icon"
          ? "w-80 overflow-hidden p-1"
          : "w-72 overflow-hidden p-1"
      }
    >
      <FilterMenuPage
        direction={pages.direction}
        pageKey={pages.page ?? "root"}
      >
        {pages.page === "filters" ? (
          <FilterMenuPanel
            model={leadFilters}
            changed={changes.filters}
            filters={filters}
            onChange={onFiltersChange}
            onExit={pages.back}
            onReset={onResetFilters}
            onSave={onSaveFilters}
          />
        ) : null}
        {pages.page === "new-view" ? (
          <NewViewPage
            draft={draft}
            duplicate={!changed}
            onBack={pages.back}
            onDraftChange={setDraft}
            onPickIcon={() => pages.push("new-view-icon")}
            onSave={(label, icon) => {
              onSaveAsNew(label, icon);
              close();
            }}
          />
        ) : null}
        {pages.page === "icon" ? (
          <IconPage
            onBack={pages.back}
            onValueChange={pickIcon((icon) => onViewChange({ icon }))}
            value={view.icon ?? null}
          />
        ) : null}
        {pages.page === "new-view-icon" ? (
          <IconPage
            onBack={pages.back}
            onValueChange={pickIcon((icon) =>
              setDraft((current) => ({ ...current, icon }))
            )}
            value={draft.icon}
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
        {pages.page === "group" ? (
          <GroupPage
            group={group}
            onBack={pages.back}
            onGroupChange={onGroupChange}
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
          <>
            {/* Outside the Command: its keys (Enter picks the highlighted
                  row) must not reach the name field. */}
            {/* Every view, built-in or saved, leads with its icon and
                  name, as Notion's view settings do. */}
            <ViewIdentity
              icon={view.icon ?? null}
              label={view.label}
              onLabelChange={(label) => onViewChange({ label })}
              onPickIcon={() => pages.push("icon")}
            />
            <Command className={FLUSH_COMMAND} loop>
              <CommandList label="View settings">
                <CommandGroup>
                  {(
                    [
                      ["filters", "Filter", FilterIcon],
                      ["sort", "Sort", SortIcon],
                      ["columns", "Columns", ColumnsIcon],
                      ["group", "Group", GroupIcon],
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
                <ViewActions
                  changed={changed}
                  custom={Boolean(view.custom)}
                  onDelete={() => {
                    onDeleteView();
                    close();
                  }}
                  onExport={() => {
                    onExport();
                    close();
                  }}
                  onReset={onReset}
                  onSave={onSave}
                  onSaveAsNew={startNewView}
                />
              </CommandList>
            </Command>
          </>
        ) : null}
      </FilterMenuPage>
    </FilterMenuSurface>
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
      <FilterMenuPageHeader onBack={onBack} title="Sort">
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
              <DropdownMenuContent align="start" className="w-40">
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
              <DropdownMenuContent align="end" className="min-w-44">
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
      </FilterMenuPageHeader>
      <Command className={FLUSH_COMMAND} loop>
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
      <FilterMenuPageHeader onBack={onBack} title="Columns">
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
      </FilterMenuPageHeader>
      <Command className={FLUSH_COMMAND} loop>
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

/** None, or one of the fields a view can split its rows by. */
function GroupPage({
  group,
  onBack,
  onGroupChange,
}: {
  group: GroupKey | null;
  onBack: () => void;
  onGroupChange: (next: GroupKey | null) => void;
}) {
  const options = [
    { key: null, label: "None" },
    ...GROUP_FIELDS.map(({ key, label }) => ({ key, label })),
  ];
  return (
    <>
      <FilterMenuPageHeader onBack={onBack} title="Group" />
      <Command className={FLUSH_COMMAND} loop>
        <CommandList label="Group">
          <CommandGroup>
            {options.map((option) => (
              <CommandItem
                data-checked={option.key === group}
                key={option.label}
                onSelect={() => onGroupChange(option.key)}
                value={option.label}
              >
                {option.label}
              </CommandItem>
            ))}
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
      <FilterMenuPageHeader onBack={onBack} title="Row height" />
      <Command className={FLUSH_COMMAND} loop>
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

/** A red row, as DropdownMenuItem's destructive variant paints one. */
const DESTRUCTIVE_ITEM = `${NO_CHECK} text-destructive data-[selected=true]:bg-destructive/10 data-[selected=true]:text-destructive dark:data-[selected=true]:bg-destructive/20 [&_svg]:text-destructive`;

/**
 * A view's icon and name, as Notion's Edit view leads with: the icon button
 * opens the icon page, the name edits in place. ArrowDown from the name moves
 * on to the settings below.
 */
function ViewIdentity({
  autoFocus,
  icon,
  label,
  onLabelChange,
  onPickIcon,
  onSubmit,
}: {
  autoFocus?: boolean;
  icon: string | null;
  label: string;
  onLabelChange: (label: string) => void;
  onPickIcon: () => void;
  onSubmit?: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5 p-1">
      <Button
        aria-label={icon ? "Change the view's icon" : "Add an icon"}
        className="shrink-0"
        onClick={onPickIcon}
        size="icon-sm"
        variant="outline"
      >
        <IconPickerValue
          fallback={
            <AddIconIcon aria-hidden className="text-muted-foreground" />
          }
          value={icon}
        />
      </Button>
      <Input
        aria-label="View name"
        autoFocus={autoFocus}
        onChange={(event) => onLabelChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && onSubmit) {
            event.preventDefault();
            onSubmit();
          }
          if (event.key === "ArrowDown") {
            const list = event.currentTarget
              .closest("[data-slot=popover-content]")
              ?.querySelector<HTMLElement>("[cmdk-list]");
            if (list) {
              event.preventDefault();
              list.focus();
            }
          }
        }}
        placeholder="View name"
        size="sm"
        value={label}
      />
    </div>
  );
}

/**
 * The icon picker as a page of the View menu, like Filter and Sort: one panel
 * at a time, Back to return, rather than a popover over the menu.
 */
function IconPage({
  onBack,
  onValueChange,
  value,
}: {
  onBack: () => void;
  onValueChange: (value: string | null, reason: IconPickerChangeReason) => void;
  value: string | null;
}) {
  return (
    <>
      <FilterMenuPageHeader onBack={onBack} title="Icon" />
      <IconPicker
        className="bg-transparent"
        onValueChange={onValueChange}
        value={value}
      />
    </>
  );
}

/**
 * Save as new view, or Duplicate view when nothing has changed: an icon and
 * a name, then Save.
 */
function NewViewPage({
  draft,
  duplicate,
  onBack,
  onDraftChange,
  onPickIcon,
  onSave,
}: {
  draft: NewViewDraft;
  duplicate: boolean;
  onBack: () => void;
  onDraftChange: (draft: NewViewDraft) => void;
  onPickIcon: () => void;
  onSave: (label: string, icon: string | null) => void;
}) {
  const { icon, label } = draft;
  const name = label.trim();
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (name) {
      onSave(name, icon);
    }
  };
  return (
    <>
      <FilterMenuPageHeader
        onBack={onBack}
        title={duplicate ? "Duplicate view" : "New view"}
      />
      <form className="flex flex-col gap-1 pb-1" onSubmit={submit}>
        <ViewIdentity
          autoFocus
          icon={icon}
          label={label}
          onLabelChange={(next) => onDraftChange({ icon, label: next })}
          onPickIcon={onPickIcon}
          onSubmit={submit}
        />
        <p className="px-2 text-muted-foreground text-xs">
          {duplicate
            ? "Copies this view's filters, sort, columns and row height into a view of its own."
            : "Keeps this view's filters, sort, columns and row height as a view of its own. The view you started from goes back to how it was saved."}
        </p>
        <div className="flex justify-end px-1 pt-1">
          <Button disabled={!name} size="sm" type="submit">
            Save view
          </Button>
        </div>
      </form>
    </>
  );
}

/**
 * The root page's actions: keeping or dropping the changes, duplicating the
 * view, export, and for a saved view, deleting it.
 */
function ViewActions({
  changed,
  custom,
  onDelete,
  onExport,
  onReset,
  onSave,
  onSaveAsNew,
}: {
  changed: boolean;
  custom: boolean;
  onDelete: () => void;
  onExport: () => void;
  onReset: () => void;
  onSave: () => void;
  onSaveAsNew: () => void;
}) {
  return (
    <>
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
              onSelect={onSaveAsNew}
              value="save-as-new-view"
            >
              <SaveAsNewIcon aria-hidden />
              Save as new view…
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
        {/* With changes, Save as new view above does this job. */}
        {changed ? null : (
          <CommandItem
            className={NO_CHECK}
            onSelect={onSaveAsNew}
            value="duplicate-view"
          >
            <DuplicateIcon aria-hidden />
            Duplicate view
          </CommandItem>
        )}
        <CommandItem className={NO_CHECK} onSelect={onExport} value="Export">
          <ExportIcon aria-hidden />
          Export as CSV
        </CommandItem>
      </CommandGroup>
      {custom ? (
        <>
          <CommandSeparator />
          <CommandGroup>
            <CommandItem
              className={DESTRUCTIVE_ITEM}
              data-variant="destructive"
              onSelect={onDelete}
              value="delete-view"
            >
              <RemoveIcon aria-hidden />
              Delete view
            </CommandItem>
          </CommandGroup>
        </>
      ) : null}
    </>
  );
}
