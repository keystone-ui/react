# Data tables

Composing a filterable table: the toolbar, applied state, sorting, the footer,
and what happens on a phone.

For a compact list with counted views, start with `leads-01`. For inline controls, see `admin-01` and `tickets-01`. Installing one is faster and
more reliable than rebuilding it — `npx shadcn@latest add
https://keystoneui.io/r/admin-01.json`.

## Contents

- Filter controls name the dimension they act on
- Choosing a filter layout
- Simple filters and operator filters
- View controls sit apart from the filters
- Loading keeps the table's shape
- One representation of applied state
- Applied emphasis must not read as focus
- Overriding a component's variant class
- Table type scale and the control ladder
- The column headers sort; a Sort menu may join them
- A sort menu is two choices, not one
- Row actions go in a trailing menu, not on hover
- The pagination footer reports the visible range
- Pinned columns use `pinned`
- The mobile fold

---

## Filter controls name the dimension they act on

A trigger reads `Status: All`, never `All Statuses`. Dimension muted, value at
full strength.

```tsx
<DropdownMenuTrigger render={<Button variant="outline" />}>
  <span className="font-normal text-muted-foreground">Status:</span>
  {statusLabel(value)}
</DropdownMenuTrigger>
```

A bare value turns ambiguous the moment it sits beside another. `Deposit` next
to `All statuses` is one control naming a value with no dimension and the next
naming a dimension with no value — you cannot tell from either what it filters.

**Exception:** a value that names its own dimension takes no label. A date range
reads `Last 24h`; `Period: Last 24h` says it twice.

**Corollary:** once the trigger says `Status:`, the option list says `All`, not
`All Statuses`.

**Not every trigger is a filter.** `Table options`, `Filters`, `Add filter` name
a menu rather than report a value, and take no label. The test is whether the
trigger's text changes with state.

## Counted and saved views

For the `leads-01` pattern (Open, My leads, Won, Lost, All), use `ViewSwitcher` from `@keystoneui/react/view-switcher` or the local `@/components/ui/view-switcher`. Use `FilterChips` for one field and `Tabs` for distinct panels. The switcher already includes a Reel, horizontal overflow arrows, small secondary and ghost buttons and accessible pressed state.

```tsx
<ViewSwitcher
  aria-label="Episode views"
  className="flex-1"
  items={views.map((view) => ({
    value: view.id,
    label: view.name,
    count: view.count,
  }))}
  value={activeView}
  onValueChange={setActiveView}
/>
```

Use a stable value across renames. Supply an optional decorative `icon` for saved views. Compute counts before pagination from each view's rules or server totals. Keep zero visible. Changing views must change the displayed records. Test a narrow row, arrows, touch scrolling and keyboard activation. Keep search and Filter beside the switcher in a single flex row.

Keep `className="flex-1"` on the switcher. Leave `view-switcher-count` width and alignment alone. A `min-w-[3ch]` count adds two blank digits beside zero. Leave the filter trigger at its intrinsic width and use `@container/filter-toolbar` on the row to collapse labels. Keep the last counts until fresh data arrives. Verify that `12` stays visible during a delayed refresh, then the button shrinks when the result becomes `1`. Check zero too.

## Choosing a filter layout

**Searchable menu.** For a reference like `leads-01`, a compact list or counted views, use `FilterMenu` from `@keystoneui/react/filter-menu` or the local `@/components/ui/filter-menu`. Keep one Filter trigger beside search. Its active count corresponds to the Applied section. Search for a field, open its page, pick a value and go Back to add another. Reopen an applied field to edit or delete it. Clear all removes the set. Below `sm` the same pages open in a Drawer. Keep focus on the list on touch screens.

Use `createFilterModel<Row>(fields)` from the same module. Keep `useState<AppliedFilter[]>([])` and filter rows with `filters.every((filter) => model.matches(row, filter))`. Keep drafts in the menu state and pass the model, controlled `filters` and `onChange` to `FilterMenu`. The app owns the counted views, row search, routing and requests. Filter before pagination, ignore incomplete drafts and reset to page one on a filter change. Verify keyboard dismissal and focus return, a long option, no matches, and a delayed response at phone width.

For other layouts, compare these options.

**Inline pills** — every filter a control on the toolbar, each naming its own
dimension. **Drawer and applied-filter chips** — all filters behind one `Filters`
button, with the applied ones as removable `Key: value` applied-filter chips
underneath.

| | drawer + applied-filter chips | inline pills |
|---|---|---|
| change a filter | 3–4 clicks | 2 |
| remove one | 1 click on its ✕ | 1, on the pill's ✕ |
| read what is applied | the applied-filter chip row is the answer | the pills are the answer |
| see what is filterable | open the drawer | already on screen |
| desktop vs mobile | one surface | two, kept in step by a shared descriptor |

**For frequent edits to visible fields, use pills.** An admin table is one someone sits in front of, flipping a
filter at a time while they work, and pills make that two clicks with nothing to
open. Start the row with the two most common filters and offer the rest from
`+ Add filter`, so six filters do not wrap before anyone has used one; a filter
that holds a value always shows its pill, so applied state is never invisible.
`admin-01` implements this on both of its tables.

Drawer and applied-filter chips remain the better fit for a table filtered once and then read,
or one with more filters than a row can hold even on demand. Its shell should
suit its width — a bottom sheet on a phone, a side panel on a desktop — and,
since `swipeDirection` is a prop rather than a class, render it twice behind a
CSS fork with one copy out of the accessibility tree rather than switching it at
runtime.

**Both are renderings of one model.** Whichever you pick, declare each filter
once as a descriptor — `{ key, label, empty, value(filters), clear }` — and
derive the pills or applied-filter chips, the drawer's rows and steps, the active count, the
URL and the predicate from that list. Switching layouts is then a change of
presentation, and a new filter is one entry rather than a control, a row, a step
index and a count that all have to agree. It is also what keeps the phone
drawer in step with the pills: `admin-01` once shipped three filters reachable
on no phone at all, before both were driven from one list.

## Simple filters and operator filters

Most filters are a dimension and a value: `Status: Failed`. Some also need a
comparison — `Currency is not: BTC`, `Amount: > 100`, `Player contains:
gmail`. Pick by the field's type, not by how powerful the filter could be:

| field | control | operators |
|---|---|---|
| one choice from a list — status, role, type | simple pill, radio menu | none; `is` is implied. Add `is not` only if excluding one value of many is a common ask |
| yes / no — two-factor, archived | simple pill, radio menu | none |
| a set of values — currencies, tags | operator chip, multi-select | `is` / `is not` (any of / none of). Never `contains`: a row holds one currency, so `contains USDT` matches exactly what `is USDT` does |
| free text — email, name | operator chip, text field | `contains` (default), `does not contain`, `is`, `is not`, `starts with`, `ends with` |
| a number — amount, seats | operator chip, number fields | `between` (default), `=`, `>`, `<` |
| a date | operator chip with a calendar | Notion's nine: `is`, `is before`, `is after`, `is on or before`, `is on or after`, `is between` (default), `is relative to today`, `is empty`, `is not empty` — plus presets (`Past 7 days`) where the data is read by recency |

- **Operators earn their place.** Each one is a menu and a click. Give a field
  operators when people genuinely ask the second question — "everything except
  BTC", "anything over 100" — not because the data type could support them.
  When search already covers a text field, it may not need a filter at all.
- **Leave out operators that cannot match.** `is empty` / `is not empty` only on
  a field that can be empty; on one that never is, both are constant.
- **The default goes unsaid.** The pill reads `Currency: BTC`, not
  `Currency is: BTC`; only a qualifier earns words — `Currency is not: BTC`. An
  operator with nothing to compare reads as nothing: `Currency: All`, never
  `Currency is not: All`.
- **The operator lives in the popover header** — `Currency [is ⌄]` above the
  values — so the pill opens straight onto what you came to set, and the
  operator is one click away rather than a step in front of it. Where there is
  a single value field, focus lands in it.
- **A relative date is stored as a rule, not as the dates it resolves to.**
  `is relative to today` — `Past [7] [days]`, `This [week]` — writes
  `?createdOp=relative&rel=past.7.day`, so a link or a reload tomorrow still
  means the past seven days; the presets are rules too. `Past N` counts today
  (seven calendar days, not eight), weeks start on Monday and the calendar
  agrees, and `Next` is left out on a creation date, which nothing has in the
  future. The calendar shows what a rule covers today; tapping a day there
  turns it into `is` that day. Links written as bare `from` / `to` read as the
  range they meant — both ends `is between`, one end `is on or after` /
  `is on or before` — so an open `between` names its operator, or it would
  read back as the other. Convert in local time — `toISOString()` and
  `new Date("2026-07-01")` are both UTC, a day off anywhere but Greenwich.
- **Switching operator drops what the new one does not read.** `between 10 –
  500` switched to `>` keeps `10` and drops `500`, or a ceiling no label shows
  keeps narrowing the table.
- **Removal is the same on both kinds** — the ✕ in the chevron's slot,
  Backspace on the focused pill, and `Delete filter` on touch (in the menu for a
  simple pill, behind the popover's `⋯` for an operator chip).

`admin-01`'s payments table has one of each kind: Action and Provider are
simple pills, Created a range, Status, Currency, Amount and Player operator
chips — see `operator-filter-chip.tsx` after installing. Status is a set for
the reason Currency is: "everything but failed" is asked as often as "only
failed", and a status the radio menu could not exclude meant picking the other
two by hand.

## View controls sit apart from the filters

`Columns`, `Export` and `Sort` change how the rows are shown, not which rows, so
put them at the far end of the toolbar, each naming itself, and turn them into
icon buttons (names kept for screen readers) when the toolbar is narrow. Lay a
pill toolbar out as two rows that never wrap: search and the view controls on
the first, the pills, `+ Add filter` and `Clear all` on the second inside a
`Reel`, so more filters than fit scroll sideways instead of stacking.

- **Columns** lists only what can go: the id or name, the selection checkbox and
  the row actions identify and act on a row, so they stay. Checkbox items with
  `closeOnClick={false}`, so hiding three columns is one visit. It is a view
  preference — keep it out of the URL.
- **Export** writes every row the filters and sort produce, not the current
  page, as raw values — the stored amount rather than `10,000.00`, whose comma a
  spreadsheet misreads; ids rather than labels; an empty cell rather than a
  dash.
- **The query belongs in the URL** — search, filters, sort, page, page size —
  written with `replaceState` (not `pushState`, or every keystroke is a Back
  step), defaults left out, and read back value by value with a fallback, since
  a URL is input anyone can edit.

## Loading keeps the table's shape

While a request is in flight, set `aria-busy` on the table and render skeleton
rows in the count the previous page had. Rows sit on the table's size rung, so
a skeleton row matches a real one as long as its content is no taller than the
real row's: keep the 32px row-actions box and two bars for a two-line cell. Keep the footer describing
the last answer rather than collapsing it to zero. Rows that change height or
number when the data lands make the page jump under the pointer.

## One representation of applied state

Do not pair a visible control with an applied-filter chip repeating it. Two
representations of one fact can disagree, and keeping them in step buys nothing.

Applied-filter chips are for state a panel has **hidden**.

Build an applied-filter chip from `Badge` — a polymorphic `<span>` — with the remove button
nested inside it, and label that button for its filter (`Remove Role filter`).
Not `TagGroup`: a `TagGroupItem` body is a toggle button (its remove control
sits beside it), so the label becomes a focusable control that toggles a
pressed state the filter does not have. If every filter is a visible,
self-describing control, there is nothing for an applied-filter chip to add.

An applied-filter chip is not `FilterChips` either. `FilterChips` is itself a
visible control: one row of values for one dimension that filters the list in
place, one value at a time, with result counts.

With the searchable `FilterMenu` component, keep the count on the trigger and the editable summaries under Applied. The following visibility rule applies only to inline pills.

When pills are added on demand, derive which controls show:

```ts
visible = PERMANENT ∪ addedByHand ∪ { key | value(key) !== null }
```

The third term is load-bearing: **a filter holding a value must always show its
control**, or the table is narrowed by something invisible. It is reachable in
practice — a mobile drawer sets filters that were never added on desktop.

Two consequences:

- **New controls append**, in the order added. Ordering by a static descriptor
  list puts each new control in its canonical slot instead of next to the
  `+ Add filter` button just clicked.
- **Any interaction pins the control.** One showing only because it holds a
  value disappears the moment it is emptied. Wrap the change handler once rather
  than enumerating paths — pinning only on an explicit `Clear` misses the
  commoner route of picking `All` from the list.

## Applied emphasis must not read as focus

`--ring` is the focus colour. A control emphasised with `ring-1 ring-ring` looks
like one holding the keyboard — and anything bright enough to scan a row of
eight for has the same problem.

Put the signal in the value: an unset control renders its `All` muted the way a
placeholder does, a set one renders at full strength.

## Overriding a component's variant class

Your `className` frequently loses to the component's own variants. `Button`'s
`outline` carries `dark:border-input` at **(0,2,0)**, which out-specifies a
plain `border-ring` at **(0,1,0)** — so a conditional `active && "border-ring"`
works in light mode and is silently dead in dark.

Stack the variants so yours wins in both:

```tsx
// (0,3,0) — beats dark:border-input
"data-[active]:border-ring data-[active]:dark:border-ring"
```

Check the computed style rather than the rendering. In the case above the
element still showed a ring, so it *looked* emphasised while the border it was
meant to change was identical to an unset control's.

## Table type scale and the control ladder

- **Table body text is 14px at every size.** Density comes from the row height,
  not from shrinking the type. Individual cells do not opt into 12px. Two
  exceptions carry it legitimately: a `font-mono text-muted-foreground text-xs`
  id cell, and `Badge`, which ships `text-xs` itself.
- **One visual row, one height tier.** A data-table toolbar uses `size="sm"`
  (32px in Default, Cozy and Compact) on every control, search field included, matching the
  `TablePagination` in the same card. If the trigger or menu search measures
  28px beside 32px rows, update the old Compact preset at the root or scoped
  theme. Check the rendered height of the search, trigger, saved views and
  portal rows together. Leave popup size unset for standard 32px rows. Mixing `sm` with `default` in one row is
  the most common visual defect in a toolbar. See [styling.md](./styling.md).
- **Header and body rows share one rung.** `size` sets both: `sm` 32px,
  `default` 40px, `lg` 48px. The rung is a minimum, so a cell that wraps still
  grows, but text, a badge or the tier's row-actions trigger never makes a row
  taller than its header. Never set a row or cell height by hand (`h-12`,
  `py-3`); pick the size instead.
- **A row-height setting changes the rows, not the frame.** When people pick
  Compact, Default or Comfortable, put the choice on `Table size` and
  `size="default"` on `TableHeader` and `TableFooter`. The header and the
  totals stay at 40px while the rows change density; columns keep the table's
  inline padding, so labels stay over their cells.

  ```tsx
  <Table size={rowHeight}>
    <TableHeader size="default">…</TableHeader>
    <TableBody>…</TableBody>
    <TableFooter size="default">…</TableFooter>
  </Table>
  ```
- **Pick the size from the tallest thing a row holds.** Text and badges fit
  every size. An `icon-xs` / `xs` control fits `sm`. An `icon-sm` trigger, a
  32px avatar fits `default`. `lg` is the comfortable size: the same content
  with more air.
- **Keep cells to one line.** Put secondary text after the primary value,
  muted and separated by a dot (`Ada Okonkwo · ada@northwind.io`), and let it
  ellipsize. A name stacked over an email makes the row taller than its size,
  so the table loses its even rhythm. When a value genuinely needs more than
  one line (a note, an address), mark its cell `wrap`: it wraps with padding
  that keeps the lines clear of the dividers, and a `wrap` cell that fits one
  line still sits on the rung.

## The column headers sort; a Sort menu may join them

The header is where someone looks to reorder a column, so sortable columns
always carry a `TableSortButton`. A toolbar `Sort` menu is an addition, not a
replacement — it can name an order a header arrow cannot (`Newest first`), and
it is the only way to sort on a phone, where the headers scroll out of reach. If
you add one, set it apart from the filters (the far end of the row, labelled
`Sort:`) so it does not read as one more filter, and have it write the same
`sort` state the headers do, so a header click moves the menu's check.

```tsx
<TableHead sortDirection={active ? direction : null}>
  <TableSortButton direction={active ? direction : null} onClick={…}>
    Amount
  </TableSortButton>
</TableHead>
```

`aria-sort` goes only on columns that actually sort. `null` renders
`aria-sort="none"`, which is correct for a sortable column that is not the
active one — **omit `sortDirection` entirely** on columns that do not sort, or
they claim to sort and merely be inactive.

Sort an inactive column in its natural direction on first click — dates and
amounts descending, where the interesting end is the large one; names A–Z — and
use the same default when the column is picked from a Sort menu, so the two
handles agree on what choosing a column means.

## A sort menu is two choices, not one

Column, separator, direction — not a flat list of every pairing. Five columns
times two directions is ten entries that grow multiplicatively; split, it is
five plus two, and changing direction no longer means finding your column again
in a list that has grown to hold both.

Every state the column headers can reach is then expressible by construction,
rather than by remembering to add the pairing to a list.

Label the directions for the column they apply to. "Ascending" is accurate and
says nothing; `A–Z`, `Newest first` and `Most first` say what you will see.
Choosing a column takes that column's natural direction — names read forwards,
counts and dates from the large end — and the direction group only appears once
a column is chosen, since two directions with nothing to order cannot act.

## Row actions go in a trailing menu, not on hover

A hover-revealed button is unreachable on touch — `focus-visible` rescues a
keyboard, not a finger — and a wide table is the likeliest to be read on a
phone. Per-row actions also accumulate; a menu absorbs a fourth and fifth where
a row of inline buttons cannot.

```tsx
<TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
…
<DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" />}>
  <MoreHorizontalIcon />
  <span className="sr-only">Actions for payment {truncateId(id)}</span>
</DropdownMenuTrigger>
```

**Name the row in the trigger's accessible label.** Ten identical "Actions"
buttons leave a screen reader to work out which row it is on from context it
does not have.

Duplicating an action that also exists inline is fine and often right: an icon
button is the fast path, the menu item is the labelled one.

## Bulk actions go in a SelectionBar

Pass `onClear` so Escape and `SelectionBarClose` clear the selection; don't add
your own Escape listener or an `onClick` on the close button. Write the count
straight into `SelectionBarLabel`: the bar keeps its last contents while it
slides out, so it never shows "0 selected". Beside a sidebar, render it last
in the content column with `position="sticky"` so it centres on the table, not
the window.

A reversible bulk action that needs a pause takes `confirmLabel` ("Delete 3?");
one you cannot undo opens an `AlertDialog`. Give a disabled action a
`disabledReason` instead of leaving people to guess. In a bulk menu, mark the
value every selected row shares and nothing when they differ.

## The pagination footer reports the visible range

`Showing 1–10 of 20 tickets`, in `TablePaginationInfo`.

That is not what the page status says — `Page 2 of 2` reads the same whether
that page holds ten rows or the three left over. Nor is it the selection count,
which `SelectionBar` already reports.

The slot shows at every width: below `lg` it takes its own row above the
controls, and an empty slot takes no room.

The props API only ever renders a selection count into that slot, so compose the
parts:

```tsx
<TablePagination pageCount={pageCount} pageIndex={pageIndex}>
  <TablePaginationInfo>Showing 1–10 of 20 tickets</TablePaginationInfo>
  <div className="flex w-full items-center gap-6 lg:w-fit lg:gap-8">
    <TablePaginationPageSize onValueChange={setPageSize} value={pageSize} />
    <TablePaginationStatus pageCount={pageCount} pageIndex={pageIndex} />
    <TablePaginationButtons
      onPageIndexChange={setPageIndex}
      pageCount={pageCount}
      pageIndex={pageIndex}
    />
  </div>
</TablePagination>
```

Render nothing at zero results — the empty row already says nothing matched.

## Pinned columns use `pinned`

A wide table that keeps its identifying column in view (a name, a record number, the selection checkbox) marks that column's head and cells `pinned`. Never hand-build it with `sticky`, `start-*` and a background: a sticky cell must paint its row's hover and selected fills itself, and `pinned` does that through the row's `--ks-row-bg`. Each pinned column after the first starts at `--ks-pin-offset`, the combined width of the pinned columns before it. Pin only what identifies the row. Three pinned columns can fill a 375px screen, but a phone row that scrolls away from its name can't be read either, so below `md` keep the name pinned and narrow: hide extra pinned columns such as a row number (`max-md:hidden` on its `col`, head and cells), move the name's offset up, and cap its width at `40vw`. Unpin a column with `max-md:static` only when it doesn't name the row.

```tsx
<TableHead className="w-11" pinned><Checkbox aria-label="Select all" /></TableHead>
<TableHead className="w-40 max-md:w-[min(10rem,40vw)] [--ks-pin-offset:2.75rem]" pinned>Company</TableHead>
```

## The mobile fold

The `leads-01` filter menu already switches to its own drawer below `sm`. Keep its search, field pages, Back and Clear all filters actions. Do not wrap it in another drawer. The following Stepper recipe applies to a toolbar of inline pills.

Below `md` (phones and portrait tablets, where a row of pills does not fit),
collapse the toolbar to search plus a `Filters` button opening a
**bottom-sheet `Drawer` whose body is a `Stepper`**: a menu drilling into one
screen per filter, with a back arrow and an Apply footer. Filters apply live;
Apply only dismisses. No `Clear all` in the sheet: each applied row's ✕
clears its filter, and a wipe-everything button one slip of the thumb from
Apply is the worst neighbour it could have.

A row of controls becomes a column of controls on a phone, burying the table it
filters. A scrolling column of selects is the same mistake with extra steps — a
desktop panel moved sideways.

**The drawer must hold every filter.** At that width it is the only way in, so
anything missing from it is unreachable, not merely inconvenient. Drive each row
from the same descriptor the desktop control reads, so a row and its control
cannot disagree.

**The menu is what is applied, then everything there is.** An `Applied filters`
section lists each filter holding a value as a sentence you can edit in place —
`Currency [is not] [BTC, ETH] ✕`: the value opens the filter's step, the
operator badge its operator sheet, the ✕ clears it. Below it, `All filters`
names every filter and nothing more; repeating each value there would be the
same fact in two places. A filter without operators gets no operator badge — a
badge that looks tappable and does nothing is the one dead control on the
screen. Rows that are not filters, like Sort, keep their value.

**The operator is a badge beside the step's title**, `Player [contains ⌄]`, and
tapping it stacks a sheet of operators — one radio row each, closing on the
pick — on the filter drawer. The same badge, and the same sheet, in the applied
row. Not a segmented control above the values (it costs the values a row of
height, and stops fitting at five operators), not a segmented strip that
scrolls (it hides whichever operators are past the edge), and not a menu (a
popup sized for a pointer, inside a sheet). A drawer rendered inside another
drawer's content nests, and the one behind steps back.

**A step that takes more than one tap to undo gets a `Clear` in its header**,
shown only while the filter holds a value. A radio step does not need one: its
`All` row is the way back.

**A date step is presets, the relative pickers when the operator is a rule,
and a boxed calendar**, its operator the badge, every tap applied like the rest
of the drawer — no Apply button inside the step. Under `is between` one tap is
a day, a second makes a range, a third starts again; never a range left open at
one end between taps, since the table behind the sheet is already showing the
result. Presets are one scrolling row whose edges fade (`ks-scroll-fade-x`),
clipped on the gutter rather than the sheet's edge. The desktop pill opens the
same body under a `Created [is ⌄]` header, so the two surfaces cannot offer
different operators.

**Set the keyboard for the field.** An email filter wants `inputMode="email"`,
no autocapitalise and no autocorrect; a decimal keypad on a text field leaves
it untypeable.

Both blocks implement this — see `admin-01`'s `payment-filters-drawer.tsx`,
`admin-filters-drawer.tsx`, `drawer-parts.tsx` and `date-filter-step.tsx`, or
`tickets-01`'s `tickets-filters-drawer.tsx`, after installing.

---

## Incorrect / Correct

Every rule in this file was a defect before it was a rule. These are the four
that shipped more than once.

### The footer of a data table

`Pagination` renders page *links*, each with its own URL. A data table paginates
a client-side slice, so those links go nowhere.

**Incorrect:**

```tsx
<Pagination>
  <PaginationPrevious href="#" />
  <PaginationItem href="#">1</PaginationItem>
  <PaginationNext href="#" />
</Pagination>
```

**Correct** — `TablePagination` reports the visible range and owns rows-per-page:

```tsx
<TablePagination
  onPageChange={setPage}
  onPageSizeChange={setPageSize}
  page={page}
  pageSize={pageSize}
  total={rows.length}
/>
```

### Filter triggers name their dimension

A bare value is ambiguous the moment a second filter sits beside it — "All"
next to "All" tells the reader nothing.

**Incorrect:**

```tsx
<SelectTrigger>All Statuses</SelectTrigger>
<SelectTrigger>All Priorities</SelectTrigger>
```

**Correct:**

```tsx
<SelectTrigger>Status: All</SelectTrigger>
<SelectTrigger>Priority: All</SelectTrigger>
```

A filter whose value names its own dimension — a date range — takes no label.

### One representation of applied state

**Incorrect** — the control and an applied-filter chip both report the same filter, so clearing
one leaves the other stale:

```tsx
<Select value={status}>…</Select>
{status !== "all" && <Tag onRemove={clearStatus}>Status: {status}</Tag>}
```

**Correct** — the control *is* the state; it always shows its own value:

```tsx
<Select value={status}>…</Select>
```

Reach for applied-filter chips only when the controls are hidden behind a
drawer, and then those chips are the only representation, not a second one.

### `aria-sort` belongs only on sortable columns

**Incorrect** — announcing every column as sortable, including the ones that
are not:

```tsx
{columns.map((col) => (
  <TableHead aria-sort={sort.key === col.key ? sort.dir : "none"} key={col.key}>
    {col.label}
  </TableHead>
))}
```

**Correct:**

```tsx
{columns.map((col) => (
  <TableHead
    aria-sort={
      col.sortable ? (sort.key === col.key ? sort.dir : "none") : undefined
    }
    key={col.key}
  >
    {col.sortable ? (
      <TableSortButton onClick={() => toggleSort(col.key)}>
        {col.label}
      </TableSortButton>
    ) : (
      col.label
    )}
  </TableHead>
))}
```
