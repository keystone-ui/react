# Styling

These are the always-enforced styling rules for `@keystoneui/react`. See [../customization.md](../customization.md) for theming and CSS variables.

## Contents

- Semantic colors only — never raw Tailwind colors
- Built-in variants before custom styles
- `className` for layout, not styling
- No `space-x-*` / `space-y-*` — use `gap-*`
- `size-*` when width and height are equal
- Control heights — one tier per row
- No manual `dark:` color overrides
- Use `cn()` for conditional classes
- Hover gating — never embed `:hover` in arbitrary selectors
- Two focus patterns — outline vs ring, never mix
- Transitions — never `transition-all`
- Motion and layering tokens — `--duration-*`, `--ease-ks-*`, `--z-*`
- Disabled states — both `disabled:` and `data-disabled:`
- Cursor — explicit `cursor-pointer` / `cursor-not-allowed`

---

## Semantic colors only

Use semantic tokens. Never raw Tailwind colors in component or app code.

**Incorrect:**

```tsx
<div className="bg-blue-500 text-white">
  <p className="text-gray-600">Secondary text</p>
</div>
```

**Correct:**

```tsx
<div className="bg-primary text-primary-foreground">
  <p className="text-muted-foreground">Secondary text</p>
</div>
```

For status indicators, prefer `Badge` variants or semantic tokens. Badge's status tones are `success`, `warning`, `info` and `error`, soft by default (a borderless tint); `appearance="solid"` is for a count or an alert that has to stand out, never a column of table statuses. For a status pill, put a `<BadgeDot />` before the label; it is an icon like any other child. A neutral status (draft, paused) is `variant="secondary"`, whose text is already quiet; don't add `text-muted-foreground`. A bare `<Badge>` is the solid primary `default`, for a count or emphasis, not a status. On a card or a tinted surface use `variant="outline"` instead: a border, no fill. `variant="destructive"` is a deprecated alias: use `variant="error"`. For status indicators styled outside Badge, use the semantic utilities: `text-success-text` / `bg-success`, `text-warning-text` / `bg-warning`, `text-info` / `bg-info`, `text-destructive`, and `text-muted-foreground` for neutral. Never reach for `text-emerald-600` or `text-amber-500` — and never pair a status token with a `dark:` override, since the tokens already re-step for a dark surface.

Note `--success-foreground` and `--warning-foreground` are deliberately **dark** rather than near-white: near-white measures 3.10:1 on the success green and 1.97:1 on the warning amber, both WCAG failures. Use `text-success-foreground` / `text-warning-foreground` on a filled chip, never `text-white`. For status text on the page, a card or a popover, use `text-success-text` / `text-warning-text`: `text-success` and `text-warning` measure 3.22:1 and 2.15:1 on white.

For charts, use `--chart-1` … `--chart-5` (`bg-chart-1`, `fill-chart-3`). Five slots is a decision, not a starting point — the ramp separates by lightness so it survives colour blindness, and adding hues erodes that. Resolve a series' colour through one shared helper so the legend swatch and the mark cannot disagree.

For a data table: `TableHead sortDirection` sets `aria-sort` (omit it for a non-sortable column — `null` means sortable but inactive), `TableSortButton` is the affordance and is polymorphic via `render` for URL-driven sorting, `numeric` right-aligns with `text-end tabular-nums`, and `TableEmpty` provides the spanning "no rows" row. A sticky header is `<Table stickyHeader containerClassName="max-h-96 overflow-y-auto">`; it cannot stick to the page scroll, only within a bounded container, and it paints `--ks-table-surface` (a filled `Card` sets it to `--card`; Modal, AlertDialog, Drawer and Popover to `--popover`). `size` (`sm` 32 / `default` 40 / `lg` 48px) sets header, body and footer row height together; for a row-height setting, put `size="default"` on `TableHeader` and `TableFooter` so only the rows change. For long text, `layout="fixed"` on the table plus `truncate` on the cell. `dividers="grid"` adds column lines for a dense, spreadsheet-like table. Headers are regular weight and muted by default, and body cells are regular weight too: don't bold the first column. Keep cells to one line, with secondary text muted after a dot; mark a cell `wrap` only when a value genuinely needs more lines. For resizable columns, put a `TableColumnResizer` in each `TableHead`, hold the widths with `useTableColumnWidths`, pass each head `style={{ width }}`, and give the `layout="fixed"` table the hook's `total` as its width. Don't hand-roll resize handles.

There are no layout primitives (no `Grid`/`Stack`/`Flex`/`Container`) and there should not be — layout goes in `className`. Two utilities are load-bearing rather than cosmetic, though: `min-w-0 flex-1` on the text column of a header row (a flex item will not shrink below its content's intrinsic width, so a long title pushes the actions off-screen), and `[&>*]:min-w-0` on any grid holding a table or a wide value (grid children resolve to `min-content`, so one long value pushes its track open and gives the document a horizontal scrollbar). `items-end` rather than `items-center` on such a header row, too, so the actions align to the bottom of the text block when a description is present.

Pair every `sticky` with `print:static`. A sticky element resolves against a scrollport that does not exist on paper, so it lands over the content it was pinned above. Keystone's sticky affordances are opt-in through `className`, so there is no library class to bake this into. The `dark` variant is scoped to `@media screen` so paper always gets the light tokens; no print rules ship in `base.css`, since hiding chrome is consumer policy and `!important` in library CSS cannot be undone by a consumer's class.

**One tier per row.** At Default density controls share a height ladder — `xs` 24px, `sm` 32px, `default` 40px, `lg` 48px — and Button, Input, InputGroup, SelectTrigger, NativeSelect, Toggle/ToggleGroup, SegmentedControl and Table rows all resolve to it, so a toolbar left at defaults lines up. The failure is mixing *tiers* between neighbours: a `size="sm"` button beside a default-height `InputGroup` is an 8px gap. 32 and 40 are the only tiers with broad coverage — `lg` is available on Button, Toggle, ToggleGroup, SegmentedControl and Table rows, so a 48px row cannot contain an input. Standard popup items are 32px. A popup’s own `size="compact"` explicitly selects 28px rows for a long list. Filter chips sit one rung below by design: FilterChips `sm` / `default` / `lg` read the `xs` / `sm` / `default` rungs (24 / 32 / 40px), because a chip row is a secondary row of its own under a toolbar or tabs list, not a neighbour of a button or an input.

**Density presets.** Small controls stay at 32px in every preset. Compact uses 24 / 32 / 32 / 40px for `xs` / `sm` / `default` / `lg`. Reserve `xs` for explicitly miniature actions. Cozy uses 24 / 32 / 36 / 44px. In older Compact installs or shared `k2_` and `k3_` themes, replace the seven-unit `--ks-control-sm` with `calc(var(--spacing) * 8)` or reinstall `density/compact`. New Compact codes use `k4_`. Keep touch target minimums.

**Pick a consistent tier.** Auth pages, settings and other standalone forms use `default` (40px at Default density). Dense app screens — toolbars, filter rows, table pagination, page-header actions in an app shell — use `sm` (32px), and so does everything else in the same card, so a toolbar matches the pagination beneath it. Forms inside a drawer or modal on such a screen go back to `default`. Write the tier as `size="sm"`, never a literal `h-8`: a future dense theme remaps tiers, and a hard-coded height would drift off it.

Radius is on the same ladder but flatter: every control is `rounded-md` (8px at the default `--radius`), and only the 24px rung steps down to `rounded-sm`. It does not scale with height — a 32px and a 40px control still sit in the same row and want the same corner. `rounded-lg` belongs to surfaces (popups, Modal, Toast, Alert, Item) and to containers whose children are inset by padding (`TabsList` around its triggers); a container whose children are flush, like `ButtonGroup` or a joined `ToggleGroup`, takes exactly the child radius instead.

Prefer logical properties for anything new: `text-end` over `text-right`, `start-0` over `left-0`, `ms-*`/`me-*` over `ml-*`/`mr-*`. Most of the library still uses physical utilities, so this is a beachhead rather than a settled convention — but do not add to the pile.

`Card` has two surface tiers: `filled` (default, paints `bg-card`) and `outline` (no fill, for chart and table panels). A table goes in `CardContent`, which shares the card's horizontal padding with the title so the heading, the row separators and the cell text line up. All spacing resolves from `--card-spacing`, and `<Card className="[--card-spacing:0px]">` is for the narrower case of a card that is *only* a table — never under a padded `CardHeader`, which leaves the heading indented three times further than the columns.

**Exception:** Badge color variants (`bg-red-500/15`, `text-red-700`) intentionally use raw Tailwind colors because each variant maps to a distinct hue. Badge's own status tones are palette steps for the same reason, so use the `variant` and `appearance` props rather than copying their classes.

---

## Built-in variants before custom styles

**Incorrect:**

```tsx
<Button className="border border-input bg-transparent hover:bg-accent">
  Click me
</Button>
```

**Correct:**

```tsx
<Button variant="outline">Click me</Button>
```

---

## `className` for layout, not styling

Use `className` for `max-w-md`, `mx-auto`, `mt-4`. Do not override component colors or typography. To customize appearance, in order of preference: built-in variants → semantic tokens → CSS variables in your global stylesheet.

---

## No `space-x-*` / `space-y-*`

Use `gap-*` with flex/grid. `space-y-4` → `flex flex-col gap-4`.

```tsx
<div className="flex flex-col gap-4">
  <Input />
  <Button>Submit</Button>
</div>
```

---

## `size-*` when width and height are equal

`size-10` not `w-10 h-10`. Applies to icons, avatars, skeletons, square buttons.

---

## No manual `dark:` color overrides

Semantic tokens already adapt. Use `bg-background text-foreground`, not `bg-white dark:bg-gray-950`.

---

## Use `cn()` for conditional classes

```tsx
import { cn } from "@/lib/utils";

<div className={cn("flex items-center", isActive && "bg-primary text-primary-foreground")}>
```

Don't write template-literal ternaries inside `className`.

---

## Hover gating — never embed `:hover` in arbitrary selectors

Keystone UI's `base.css` overrides Tailwind's `hover` variant with `@media ((hover: hover) and (pointer: fine))` so hover styles only fire under a mouse or trackpad. Touch taps don't trigger sticky `:hover` state. The override covers your app's own `hover:` classes too.

On a phone the press is the only feedback, so pair a hover tone with an `active:` twin (`hover:bg-accent active:bg-accent`), as Keystone's own controls do.

This works automatically for `hover:bg-primary/90`, `[a]:hover:bg-muted`, `[&>div]:hover:bg-accent`. It does **not** work if you bake `:hover` into the arbitrary selector.

**Incorrect — bypasses gating:**

```tsx
"[&>a:hover]:text-primary"
"[&>div:hover]:bg-muted"
```

**Correct — composes hover variant:**

```tsx
"[&>a]:hover:text-primary"
"[&>div]:hover:bg-muted"
```

---

## Two focus patterns — never mix

Pick the one that matches the control type and never combine them.

**Outline-based** — buttons, checkboxes, radios, switches, accordion triggers, tab triggers:

```
focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring/50
```

**Ring-based** — text inputs, textareas, selects, native selects (inset ring inside a bordered control):

```
focus:ring-1 focus:ring-inset focus:ring-ring focus:border-ring
```

`aria-invalid` mirrors the chosen pattern: ring-based controls get `aria-invalid:ring-destructive`; outline-based controls get `aria-invalid:border-destructive` + `aria-invalid:focus-visible:outline-destructive/50`.

---

## Transitions — never `transition-all`

Always specify the exact properties. `transition-all` causes unrelated transitions (e.g. shadows fading on hover when only color should).

```
transition-[color] duration-(--duration-fast)                              /* form controls */
transition-colors duration-(--duration-fast)                               /* TabsTrigger, ComboboxChips */
transition-[background-color,border-color] duration-(--duration-fast)      /* Switch */
transition-transform duration-(--duration-base) ease-(--ease-ks-out)       /* icon rotations */
```

No exceptions: `Button` names its list, `transition-[scale,background-color,color,border-color,box-shadow,outline-color]`, so its `active:scale-[0.98]` press eases with the colours. Tailwind v4's `scale-*` / `translate-*` / `rotate-*` utilities set the standalone `scale` / `translate` / `rotate` properties, so name those in a list (or use `transition-transform`); `transform` in a list leaves them snapping.

`aria-invalid` validation states use `transition-none` on Checkbox / Radio / Switch to prevent flash on error.

---

## Motion and layering tokens

Defined in `@keystoneui/react/base.css`, which your global CSS imports. Use these instead of hard-coded durations or z-index.

**Duration tokens** — `--duration-fast` (125ms), `--duration-base` (180ms), `--duration-slow` (250ms), `--duration-drawer` (400ms). Every transition in `base.css` derives from one of these, and the reduced-motion rule sets them to `0.01ms` (and every element's own transitions to `0s`). `--duration-fade` (125ms) is the exception the rule keeps: the opacity fade popups, dialogs, drawers and toasts fall back to under reduced motion. Give every transition a duration token; a bare `transition-colors` runs at Tailwind's 150ms default.

**Easing tokens** — `--ease-ks-out`, `--ease-ks-in-out`, `--ease-drawer`. Use them as `ease-(--ease-ks-out)`; the `ks` prefix exists so the library never shadows Tailwind's own `ease-out` / `ease-in-out` utilities, which keep their default curves in your app.

**Z-index scale** — `--z-sticky`, `--z-drawer` (40), `--z-modal` (50), `--z-dropdown`, `--z-popover` (60), `--z-tooltip` (70), `--z-toast` (80).

**Layering rule:** popups (Dropdown, Select, Combobox, Popover) sit at `z=60` — above modal (`50`) and drawer (`40`), below tooltip (`70`) and toast (`80`). Don't add `z-50` or `z-[999]` manually to overlay components — they already manage their own stacking.

---

## Disabled states — both `disabled:` and `data-disabled:`

- `disabled:` — native HTML disabled (Input, Textarea, Button, Checkbox, Radio, Select, NativeSelect, Tabs)
- `data-disabled:` — Base UI data attribute (DropdownMenuItem, ComboboxItem, SelectItem)

Both must include `cursor-not-allowed` and `opacity-50`.

```
disabled:cursor-not-allowed disabled:opacity-50
data-disabled:cursor-not-allowed data-disabled:opacity-50
```

For `Field` validation/disabled states, see [forms.md](./forms.md).

---

## Cursor — explicit `cursor-pointer` / `cursor-not-allowed`

Tailwind v4 changed the default cursor. Always set it explicitly on interactive elements (`Button`, `TabsTrigger`, popup items). Library components handle this internally; only relevant when you build custom interactive markup.

---

## Quick reference

```tsx
// Layout: gap, not space-y
<div className="flex flex-col gap-4">...</div>

// Square: size-, not w-/h-
<Avatar className="size-10" />

// Status: Badge or semantic tokens, not raw colors (the status paragraph above)
<Badge variant="secondary">+20.1%</Badge>
<Badge variant="success">Paid</Badge>
<Badge variant="error"><BadgeDot />Failed</Badge>
<span className="text-success-text">+20.1%</span>
<span className="text-destructive">-3.2%</span>

// Conditional: cn(), not template literal
<div className={cn("flex", isActive && "bg-primary")} />

// Overlay z-index: never manual
<DropdownMenuContent>...</DropdownMenuContent>  // handles its own stacking
```

---

## Rendered markdown: `ks-typeset`, not per-element classes

For content you do not author element by element — markdown output, CMS HTML,
a chat reply — put `ks-typeset` on the container instead of mapping each element
to utility classes. It ships in `base.css`; tune it with `--ks-typeset-size`,
`--ks-typeset-leading` and `--ks-typeset-flow` on the container.

```tsx
// Incorrect — re-implements typeset, and misses tables, code and quotes
<ReactMarkdown components={{ h1: (p) => <h1 className="text-4xl font-extrabold" {...p} /> }} />

// Correct
<div className="ks-typeset [--ks-typeset-size:0.875rem]">
  <ReactMarkdown>{reply}</ReactMarkdown>
</div>
```

