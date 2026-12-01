---
"@keystoneui/react": minor
---

Table rows share the header's height, and sticky headers keep their divider

**Breaking for custom row borders:** tables now use separate borders drawn on the cells, so a `border-b` or `divide-y` on a `TableRow`, `TableHeader`, `TableFooter` or `TableBody` no longer paints. Move it to the cells. See the last paragraph.

Body rows used to size to their content under a fixed-height header: 37px for text, 38px with a badge, 49px with an `icon-sm` row-actions button, all under a 40px header. Now `size` sets the header and the body together, on the control ladder:

- **`size="sm" | "default" | "lg"`**: 32, 40 or 48px rows. `lg` is new. The height is a minimum, so a cell that wraps to two lines still grows. Cells have 12px side padding (8px at `sm`) and no vertical padding except 4px at `lg`, so a 32px control or a name over an email fits a 40px row.
- **`size="sm"` keeps 14px text.** It used to switch the body, footer and caption to 12px. Add `text-xs` on the `Table` if you want the old type size.
- **`stickyHeader`**: pins the header to the top of a height-capped container: `<Table stickyHeader containerClassName="max-h-96 overflow-y-auto">`. The header paints `--ks-table-surface`, which a filled `Card` sets to `--card`, so it no longer shows as a band in dark mode. `Modal`, `Drawer`, `AlertDialog` and `Popover` set it to `--popover` for the same reason.
- **Sticky headers keep their divider.** The divider was drawn on the header row, and with collapsed borders it stayed behind when the header stuck. Tables now use `border-separate border-spacing-0` and every cell draws its own divider, which also fixes rows that measured on half pixels (36.5px). Headers made sticky with the old class recipe keep their divider too.
- **`layout="fixed"` and `truncate`**: a fixed table takes its column widths from the `TableHead`s, and a `truncate` cell cuts its text with an ellipsis instead of widening the table.
- **Quieter headers.** `TableHead` is regular weight in `text-muted-foreground`, so the data carries the emphasis. The column you sort by returns to `text-foreground`. Add `font-medium text-foreground` to a head to restore the old look.
- **`wrap`** on a `TableCell` lets a value run onto more lines, with vertical padding (4, 8 or 12px at `sm`, `default` and `lg`) so wrapped lines keep clear of the dividers. A `wrap` cell that fits one line keeps the row at its size.
- **Resizable columns.** `TableColumnResizer` goes inside a `TableHead` and resizes its column by drag, arrow keys (flipped in RTL), Home/End and double-click or Enter to reset. It is a focusable `separator` with `aria-valuenow`. `useTableColumnWidths` holds the widths, clamps them and gives the total width for the table.
- **`dividers="grid"`** adds a line between columns as well as under each row, for dense, spreadsheet-like tables. `variant="card"` ignores it.
- **Checkbox cells keep their end padding.** The shadcn `pr-0` on any head or cell holding a checkbox is gone: a squeezed selection column put the checkbox 1px from the next column's line. A selection column is now 40px (32px at `sm`).
- **`TableHead` aligns to `text-start`**, so headers follow the cells in RTL. It was `text-left`.
- **Selected rows** also highlight with `data-selected`, as well as shadcn's `data-state="selected"`. It is a presence attribute, so set it only on selected rows.

If you styled rows or sections with borders, move them to the cells: in the separate border model a `border-b` on a `TableRow`, `TableHeader` or `TableFooter` paints nothing. If you set a height or vertical padding on cells to line rows up, remove it and pick a `size` instead.
