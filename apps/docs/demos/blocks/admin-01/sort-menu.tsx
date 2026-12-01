"use client";

import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { TableHead, TableSortButton } from "@keystoneui/react/table";
import {
  ArrowDown as ArrowDownIcon,
  ArrowUpDown as ArrowUpDownIcon,
  ArrowUp as ArrowUpIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { directionsFor, type SortDirection, type SortState } from "./sort";

const DIRECTION_ICON = { asc: ArrowUpIcon, desc: ArrowDownIcon } as const;

/**
 * The toolbar's view buttons (Columns, Export, Sort) as icons while the
 * toolbar is narrower than 48rem, so search, the pills and the buttons stay
 * on one row. It measures the toolbar (`@container/toolbar`), not the
 * window: beside a sidebar the toolbar is narrow on a wide screen. The label
 * stays for screen readers.
 */
export const COMPACT_BUTTON =
  "@max-3xl/toolbar:w-8 @max-3xl/toolbar:gap-0 @max-3xl/toolbar:px-0";
export const COMPACT_LABEL = "@max-3xl/toolbar:sr-only";

/**
 * Pinned below `md` only: on a phone the column that names the row stays
 * beside the checkbox while the rest scrolls under it. Wider screens show
 * every column, so nothing needs pinning there.
 */
export const PIN_ON_PHONES = "md:static";
/**
 * The footer on one line once the card is 36rem wide. TablePagination wraps
 * by the window's width (below `lg`), and beside a sidebar the card is narrow
 * on a wide screen and wide on a tablet, so the block measures the card
 * (`@container/table-card` on its content) and passes these to the parts.
 */
export const FOOTER_ONE_LINE = {
  buttons: "@xl/table-card:ml-0",
  controls: "@xl/table-card:w-fit",
  info: "@xl/table-card:w-auto @xl/table-card:flex-1",
  // Rows per page waits for a 48rem card, or beside a sidebar it squeezed
  // the count onto two lines.
  pageSize: "@max-3xl/table-card:hidden",
  root: "@xl/table-card:flex-nowrap",
} as const;

/** The checkbox column is 40px, so the next pinned column starts there. */
export const AFTER_CHECKBOX = "max-md:[--ks-pin-offset:2.5rem]";

/**
 * The toolbar's Sort menu: which column, then which way.
 *
 * Two radio groups rather than every column × direction pair, so flipping the
 * direction does not mean finding the column again. A new column takes its
 * natural direction, and the direction list leads with it, so the common pick
 * is always the first one. The directions are named for the column —
 * `Newest first`, `A–Z` — because "ascending" says nothing about what you will
 * see.
 *
 * It writes the same `sort` the column headers do, so a header click moves this
 * menu's check and the other way round, with no syncing code.
 */
export function SortMenu<K extends string>({
  defaultDirection,
  directionLabel,
  keys,
  onSortChange,
  sort,
}: {
  defaultDirection: (key: K) => SortDirection;
  directionLabel: (key: K, direction: SortDirection) => string;
  keys: readonly { id: K; label: string }[];
  onSortChange: (sort: SortState<K>) => void;
  sort: SortState<K>;
}) {
  const label = keys.find((option) => option.id === sort.key)?.label ?? "Sort";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button className={COMPACT_BUTTON} size="sm" variant="outline" />
        }
      >
        <ArrowUpDownIcon />
        <span className={`flex items-center gap-1.5 ${COMPACT_LABEL}`}>
          <span className="font-normal text-muted-foreground">Sort:</span>
          {label}
          <span className="font-normal text-muted-foreground">
            ({directionLabel(sort.key, sort.direction)})
          </span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onValueChange={(value) => {
              const key = value as K;
              onSortChange({ direction: defaultDirection(key), key });
            }}
            value={sort.key}
          >
            {keys.map((option) => (
              <DropdownMenuRadioItem key={option.id} value={option.id}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuRadioGroup
            onValueChange={(value) =>
              onSortChange({ direction: value as SortDirection, key: sort.key })
            }
            value={sort.direction}
          >
            {directionsFor(defaultDirection(sort.key)).map((direction) => {
              const Icon = DIRECTION_ICON[direction];
              return (
                <DropdownMenuRadioItem key={direction} value={direction}>
                  <Icon />
                  {directionLabel(sort.key, direction)}
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * A sortable column header.
 *
 * Clicking an inactive column sorts it in its natural direction — the same
 * `defaultDirection` the Sort menu uses, so a header and the menu agree on
 * what picking a column means. Clicking the active one flips it. There is no
 * third, unsorted click: these tables always have an order.
 *
 * Only on columns that sort. A column that does not passes no `sortDirection`
 * to its `TableHead` at all — `null` would claim it sorts and is merely
 * inactive, and put `aria-sort` on a header that does nothing.
 */
export function SortableHead<K extends string>({
  children,
  className,
  columnKey,
  defaultDirection,
  numeric,
  onSortChange,
  pinned,
  sort,
}: {
  children: ReactNode;
  className?: string;
  columnKey: K;
  defaultDirection: (key: K) => SortDirection;
  numeric?: boolean;
  /** Keep the column in view while the table scrolls sideways. */
  pinned?: boolean;
  onSortChange: (sort: SortState<K>) => void;
  sort: SortState<K>;
}) {
  const active = sort.key === columnKey;
  const direction = active ? sort.direction : null;
  const flipped: SortDirection = sort.direction === "asc" ? "desc" : "asc";

  return (
    <TableHead
      className={className}
      numeric={numeric}
      pinned={pinned}
      sortDirection={direction}
    >
      <TableSortButton
        direction={direction}
        onClick={() =>
          onSortChange({
            direction: active ? flipped : defaultDirection(columnKey),
            key: columnKey,
          })
        }
      >
        {children}
      </TableSortButton>
    </TableHead>
  );
}
