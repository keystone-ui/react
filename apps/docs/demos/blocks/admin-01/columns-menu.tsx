"use client";

import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { SlidersHorizontal as SlidersHorizontalIcon } from "lucide-react";
import { COMPACT_BUTTON, COMPACT_LABEL } from "./sort-menu";

/**
 * Which columns the table shows.
 *
 * Checkbox items that keep the menu open: hiding three columns is three
 * clicks, not three trips through a trigger. The columns that identify a row —
 * the id or name, the selection checkbox, the row's actions — are not listed,
 * because a table without them is a table you cannot act on.
 *
 * A view preference, not part of the query: it stays out of the URL, since a
 * link you send someone should show them the same rows, not your layout.
 */
export function ColumnsMenu<C extends string>({
  columns,
  hidden,
  onToggle,
}: {
  columns: readonly { id: C; label: string }[];
  hidden: ReadonlySet<C>;
  onToggle: (id: C) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button className={COMPACT_BUTTON} size="sm" variant="outline" />
        }
      >
        <SlidersHorizontalIcon />
        <span className={COMPACT_LABEL}>Columns</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Show columns</DropdownMenuLabel>
          {columns.map((column) => (
            <DropdownMenuCheckboxItem
              checked={!hidden.has(column.id)}
              closeOnClick={false}
              key={column.id}
              onCheckedChange={() => onToggle(column.id)}
            >
              {column.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
