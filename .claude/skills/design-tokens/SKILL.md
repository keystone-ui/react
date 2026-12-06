---
name: design-tokens
description: Design token conventions for the @keystoneui/react component library. Apply when creating or editing UI components in packages/ui/.
globs: packages/ui/src/**/*
alwaysApply: false
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(pnpm test*)
---
# Design Token Conventions

These are the established conventions for the `@keystoneui/react` component library. Follow them when creating or modifying components.

## Theme Tokens

Component runtime CSS (animations, transitions, hover gating) is in `packages/ui/src/base.css`. Theme tokens are consumer-owned -- defined in the consumer's CSS, not in a package file. The default token values are in `packages/ui/registry/default.json`. Key custom tokens beyond the standard shadcn set:

- `--input-bg` — form control background (transparent in light, `input` at 30% in dark). Use `bg-input-bg`.
- `--popup-ring` — subtle ring for popup containers (`border` at 10% opacity). Use `ring-popup-ring`.
- `--border-muted` — `border` at 50% alpha. Use `ring-border-muted` (Card's filled surface) or `bg-border-muted` (popup separators).
- `--success` / `--success-foreground`, `--warning` / `--warning-foreground` — status tones. Theme-independent, exactly as `--destructive` is, so the theme items do not carry them; the style item does.
- `--chart-1` … `--chart-5` — categorical chart ramp. Use `bg-chart-1`, `fill-chart-3`, or `var(--chart-N)` in a chart config. Five slots, not twelve: crowding more hues into the same space measurably worsens colour-blind separation, and a dashboard stacks four or five channels plus an "Other".
- `--sidebar`, `--sidebar-foreground`, `--sidebar-primary(-foreground)`, `--sidebar-accent(-foreground)`, `--sidebar-border`, `--sidebar-ring` — read by an *imported shadcn sidebar*; keystone ships none. Declared as **aliases** of the theme tokens, so the sidebar follows the active keystone theme rather than shadcn's neutral palette.

### Status tones

Use `text-success-text` / `bg-success` and `text-warning-text` / `bg-warning` rather than raw palette colors (`--success-text` / `--warning-text` are the text and icon colour; the fills are under AA as text on white), and never add a `dark:` override — both tokens re-step for a dark surface already.

`--success-foreground` and `--warning-foreground` are both **dark**, unlike the near-white foregrounds of the neutral and primary surfaces. Near-white measures 3.10:1 on the success green and 1.97:1 on the warning amber — both WCAG failures. Dark text gives 4.60 and 6.97. Do not "fix" these for symmetry; `apps/docs/tests/palette.test.ts` measures them.

`--destructive-foreground` on `--destructive` clears AA as painted: 4.85:1 light (near-white on `oklch(0.54 0.245 27.325)`) and 5.58:1 dark, where the foreground is a **dark** red (`oklch(0.258 0.092 26.042)`) like success, warning and info, because no lightness of the dark-mode red takes near-white to 4.5:1 while `text-destructive` stays 4.5:1 on the dark page. The light red lies outside sRGB, so `palette.test.ts` measures it clipped as a browser paints it (`renderedContrast`), and checks the `hover:bg-destructive/90` label and `text-destructive` on every surface too. Do not lighten the light red back to Tailwind `red-600` (0.577): it paints at 4.36:1.

Reserve `--warning` for caution and threshold states (approaching a limit, a stale sync). A metric that simply got worse is `--destructive`, not `--warning` — one channel, one meaning.

### Categorical chart colours

Separation between slots comes from **lightness**, not hue, because every form
of colour-vision deficiency preserves lightness while collapsing hue. The ramp
therefore staggers lightness deliberately rather than pairing each hue with the
lightness that looks natural for it.

This is not theoretical. A straight port of a twelve-slot palette measured
**0.9 ΔE** between two slots under simulated tritanopia — below a
just-noticeable difference, meaning a tritanope could not tell those two series
apart at all. Pairing each hue with its natural lightness got that to 6-7. The
staggered ramp reaches 11.1 in both modes.

If you add or re-tune a slot, run `pnpm test --filter=@keystoneui/docs` — the
palette test measures every pair under all three CVD types and will tell you.

### Why success/warning/sidebar live only in the style item

`apps/docs/tests/registry-themes.test.ts` classifies every token as either `THEME_TOKENS` (what a theme *is*; every theme item must declare it) or `STYLE_ONLY_TOKENS` (theme-independent; only the style item carries it). Adding a token to the canonical CSS without classifying it fails that test on purpose — the classification is a decision, not a side effect. Both classes are still held to cross-file agreement between `apps/docs/app/global.css`, `apps/storybook/.storybook/preview.css` and `packages/ui/registry/default.json`.

## Borders

- `border-input` — form controls (Input, Textarea, Select, NativeSelect, Checkbox, Radio, Switch, ComboboxChips, InputGroup)
- `border-border` — structural borders (AccordionItem, Button outline, Badge default, Avatar)

These resolve to the same color, but the semantic distinction matters for maintainability.

## Backgrounds

- `bg-background` — the page, and only the page. Never a surface that floats above it.
- `bg-popover text-popover-foreground` — every floating surface: DropdownMenu, Select, Combobox, Popover, Command, Modal, AlertDialog, Drawer. Every shipped theme puts `--popover` one step above `--background` in dark mode; in light mode both are white. Modal, AlertDialog and Drawer used `bg-background` until 2026-10, which in dark mode left a modal the page's own colour over a page dimmed to nearly the same black. Pinned by `packages/ui/src/overlay-surface.test.tsx`.
- `bg-input-bg` — form control background. Handles light (transparent) and dark (input/30) automatically. Do NOT use `bg-transparent dark:bg-input/30`.
- `bg-input/80` — Switch unchecked track only. Intentionally more opaque than form controls.

## Rings

- `ring-popup-ring` — floating surface rings (DropdownMenu, Select, Combobox, Popover popups, Modal, AlertDialog). Do NOT use `ring-border/10` or `ring-foreground/10`. Drawer takes the surface without the ring: an edge sheet already draws its inner-edge border.
- `ring-border-muted` — Card's `filled` surface.
- `ring-border` — Card's `outline` surface. Full strength rather than muted because with no fill the edge is the only thing defining the card.

Card uses **rings, not borders**, for all its variants. A ring is a box-shadow with no layout impact; a border insets the content box by 1px, so flipping a row of cards between `filled` and `outline` would shift every child. (This section and "Borders" both used to list Card, contradicting each other, and neither matched the code.)

## Separators

- `bg-border` — standalone Separator component (structural, full-contrast)
- `bg-border-muted` — popup separators inside DropdownMenu, Select, Combobox, Popover (subtle, lower contrast)

## Focus Styles

Two patterns exist, each for a different control type:

### Outline-based (buttons, checkboxes, radios, switches, accordion triggers, tab triggers)
```
focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring/50
```

### Ring-based (text inputs, textareas, selects, native selects — inset ring within bordered controls)
```
focus:ring-1 focus:ring-inset focus:ring-ring focus:border-ring
```

Do NOT mix these patterns. Do NOT use hybrid approaches (e.g., combining ring and outline).

## Rounded Corners

A single `--radius` CSS variable (default `0.625rem` / 10px) drives the entire radius scale. It is a consumer-owned theme token defined in `:root`, just like colors. The derived scale is registered in `base.css` via `@theme inline`:

```
--radius-sm:  calc(var(--radius) * 0.6)   → rounded-sm  (6px at default)
--radius-md:  calc(var(--radius) * 0.8)   → rounded-md  (8px at default)
--radius-lg:  var(--radius)               → rounded-lg  (10px at default)
--radius-xl:  calc(var(--radius) * 1.4)   → rounded-xl  (14px at default)
--radius-2xl: calc(var(--radius) * 1.8)   → rounded-2xl (18px at default)
--radius-3xl: calc(var(--radius) * 2.2)   → rounded-3xl (22px at default)
--radius-4xl: calc(var(--radius) * 2.6)   → rounded-4xl (26px at default)
```

The steps are **ratios, not pixel offsets**, so the scale stays proportional at any base. `--radius: 0` gives genuinely square corners; offsets left `--radius-4xl` at 16px and drove `--radius-sm` negative. At the 0.625rem default both spellings give the same seven values, which is where the multipliers come from.

Changing `--radius` shifts the entire scale uniformly. Components use Tailwind utilities (`rounded-sm`, `rounded-md`, etc.) and never hardcode pixel values.

### Semantic usage

- `rounded-sm` — the 24px rung and smaller: Button `xs`/`icon-xs`, InputGroupButton `xs`/`icon-xs`, Checkbox, Kbd, ComboboxChip
- `rounded-md` — **every control**: Button, Toggle, ToggleGroup, ButtonGroup, Input, InputGroup, SelectTrigger, NativeSelect, Textarea, TabsTrigger, InputOTPSlot, ComboboxChips, DropdownMenuSubContent, popup items
- `rounded-lg` — surfaces and padded containers: popups, Modal, Toast, Alert, Item, AccordionItem box, TabsList
- `rounded-xl` — large surfaces: Card, Command, Drawer, AlertDialog
- `rounded-2xl` — SelectionBar's floating bar
- `rounded-full` — pills/circles: Badge, Tag, Avatar, Switch, pill tabs

Three rules decide which tier a thing takes, and they were conflated for a
long time:

1. **Neighbour** — controls that sit *beside* each other share a radius. This
   is why every control is `rounded-md` and why `Button` is no longer
   `rounded-lg`: it spent months at 10px beside an 8px `Input` in every
   toolbar in the library.
2. **Flush** — a container whose children sit edge-to-edge with no padding
   carries *exactly* their radius. `ButtonGroup` and a joined `ToggleGroup`
   are flush, so they are `rounded-md` too, and their `first:`/`last:` end
   caps must move whenever the child radius does.
3. **Nesting** — a container whose children are *inset* by padding carries a
   **larger** radius, roughly inner + inset. `TabsList` (`rounded-lg p-1`
   around `rounded-md` triggers) and `SelectionBar` (`rounded-2xl` with 6px
   padding) are correct as they are. Do not "unify" these down to
   `rounded-md`; it makes the inner corners bulge past the container.

Radius does **not** scale with the height ladder. A 32px control and a 40px
control still want the same corner, because they still sit in the same row.
The one exception is the 24px rung, where the geometry breaks down rather than
the consistency: `rounded-md` on a 24px box leaves 4px of straight edge per
side and the corner arcs nearly meet.

### Direct `var(--radius)` usage

Some components use `calc(var(--radius)*N)` for bespoke offsets that don't match a named tier. Always go through `calc(var(--radius) * ratio)`, never `var(--radius-md)`:

- Calendar: `[--cell-radius:calc(var(--radius)*0.8)]` for cell radius in range selections
- InputGroupAddon: `[&>kbd]:rounded-[calc(var(--radius)*0.5)]` for nested kbd elements

Use a ratio rather than a pixel offset for the same reason the scale does: an offset silently stops being proportional the moment a consumer changes `--radius`.

The reason is not that `--radius-md` is unresolvable — it resolves fine.
`min(var(--radius-md),10px)`, which `ToggleGroup` carried until the control
radius was unified, measured 8px in the browser rather than being invalid.
(An earlier version of this rule said it "resolves to nothing." That was wrong,
and it is why nobody re-examined that line for years. The library now
references no radius tier this way at all.)

The reason is that **Tailwind only emits a `@theme` variable when some utility
references that tier.** `--radius-md` exists at runtime only because
`rounded-md` is used somewhere; `--radius-2xl` and `--radius-3xl` are not
emitted at all, because nothing uses them. So `var(--radius-md)` in an
arbitrary value works by borrowing a dependency it never declares — delete the
last `rounded-md` in the library and it silently becomes invalid. Going through
`var(--radius)` has no such coupling: it is a real `:root` token that every
theme declares.

## Component-scoped spacing

`--card-spacing` drives every bit of Card's padding and gap, including its
sub-parts, which read it by inheritance. Consumers reach any spacing from
`className`:

```tsx
<Card variant="outline" className="[--card-spacing:0px]">
  <Table />
</Card>
```

That is for a card that is *only* a table. A table under a padded
`CardHeader` belongs in `CardContent`, which shares the card's horizontal
padding so the heading and the rows line up — zeroing it there leaves the
title indented three times further than the columns.

`size` resolves the variable **through CVA**, not through
`data-[size=sm]:[--card-spacing:…]` on the base class. Those look equivalent
and are not: a variant modifier is part of tailwind-merge's group key, so an
unmodified consumer override does not replace the size-scoped declarations, and
the survivors out-specify it (class+attribute beats class). The override
silently lost at `sm` and `xs`. If you add a variable-driven spacing scale to
another component, emit exactly **one unmodified** declaration per render, and
test the override at every size — a default-size-only test passes on the bug.

### `--ks-table-surface`

A sticky table header (`<Table stickyHeader>`) has to be opaque, so it paints
`bg-(--ks-table-surface,var(--background))`. A filled `Card` sets
`--ks-table-surface: var(--card)`, so a table inside one picks up the card's
fill; in dark mode `--card` and `--background` differ, and the page colour
showed as a band. `Modal`, `Drawer`, `AlertDialog` and `Popover` set it to
`var(--popover)`, their own fill. On any other painted surface, set the
variable on that surface. `pinned` table cells paint the same variable (through
the row's `--ks-row-bg`), for the same reason.

## Disabled States

- `disabled:` — native HTML disabled (Input, Textarea, Button, Checkbox, Radio, Select, NativeSelect, Tabs)
- `data-disabled:` — Base UI data attribute (DropdownMenuItem, ComboboxItem, SelectItem)
- Both patterns must always include `cursor-not-allowed` and `opacity-50`

## SVG Boilerplate

Every interactive component applies three SVG utilities together:
```
[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4
```

- `pointer-events-none` — prevents SVGs from intercepting clicks
- `shrink-0` — prevents SVGs from shrinking in flex layouts
- `size-4` with escape hatch — default size that consumers can override via `size-*` classes

Do NOT use `[&_svg]:size-4` which forces size on all SVGs with no override. Always include all three utilities together.

## Shared Constants

Import from `packages/ui/src/utils.ts`:

- `POPUP_ITEM_HEIGHT` — shared height class for popup list items in DropdownMenu, Select, and Combobox

### Popup Item Height Scale

All popup item components (DropdownMenuItem, SelectItem, ComboboxItem, and their variants) use the `POPUP_ITEM_HEIGHT` constant to ensure consistent sizing:

```
h-8 [[data-size=compact]_&]:h-7
```

| Size | Height | Pixels | When to use |
|---|---|---|---|
| `default` | `h-8` | 32px | Every menu, select, combobox and command list: the `sm` rung, so it matches a dense toolbar |
| `compact` | `h-7` | 28px | A long list inside a dense popup (a filter's values) — set `size="compact"` on the Content component |

The `size` prop is available on `DropdownMenuContent`, `SelectContent`, and `ComboboxContent`:

```tsx
// Default (32px items)
<DropdownMenuContent>...</DropdownMenuContent>

// Compact (28px items)
<DropdownMenuContent size="compact">...</DropdownMenuContent>
```

The compact size activates via `data-size="compact"` on the content container, which the `POPUP_ITEM_HEIGHT` class detects using Tailwind's `[[data-size=compact]_&]:` descendant selector. Always use the shared constant — never hardcode `h-8` or `h-7` on popup items directly.

## Popup Patterns

For popup container styling, animations, item heights, and separator conventions, see `.cursor/rules/popup-patterns.mdc`.

The Accordion and Collapsible panels are not popups: they transition `height` from Base UI's measured panel height (`--accordion-panel-height`, `--collapsible-panel-height`) over `--duration-base`, and go instant (`data-instant`) when Enter or Space toggled them.

## Transition Properties

Different transition properties for different control types. Every one reads a duration token (`duration-(--duration-fast,125ms)`), never a literal or Tailwind's 150ms default:

- `transition-[color]` / `transition-[color,background-color]` — form controls (Input, SelectTrigger)
- `transition-colors` — TabsTrigger, ComboboxChips
- `transition-[background-color,border-color]` — Switch track (bg and border change on checked/invalid)
- `transition-transform` or a named list such as `transition-[rotate,color]` — icon rotations (Select chevron, Accordion chevron), with `ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))`
- `transition-none` — applied on `aria-invalid` states for Checkbox, Radio, Switch to prevent flash on validation

Never `transition-all` — `no-transition-all.test.ts` fails on it. Always specify the exact properties that transition. Tailwind v4's `scale-*` / `translate-*` / `rotate-*` set the standalone `scale` / `translate` / `rotate` properties, so name those (or use `transition-transform`, which expands to all four); `transform` inside a `transition-[…]` list leaves them snapping, and `motion-props.test.ts` fails on it.

Button is the template for a pressable control: `transition-[scale,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))`.

Under `prefers-reduced-motion: reduce`, `base.css` gives every element `transition-duration: 0s` and sets the motion `--duration-*` tokens to `0.01ms`, so hover and press colours change at once; only the surfaces that appear and leave keep an opacity fade over `--duration-fade`. See the Motion section of `component-architecture.mdc`.

## Shadows

Three shadow tiers:

- `shadow-xs` — form controls (Input, Textarea, Select, NativeSelect, ComboboxChips, InputGroup, InputOTP)
- `shadow-lg` — popup containers (SelectContent, ComboboxContent, DropdownMenuContent, PopoverContent)
- `shadow-sm` — TabsTrigger active state (default variant only)

## Error/Invalid States

Two `aria-invalid` patterns, matching the focus style of the control:

### Ring-based controls (Input, Textarea, Select, NativeSelect, InputOTP)
```
aria-invalid:ring-destructive dark:aria-invalid:ring-destructive aria-invalid:border-destructive
```

### Outline-based controls (Checkbox, Radio, Switch)
```
aria-invalid:border-destructive dark:aria-invalid:border-destructive/50
aria-invalid:transition-none
aria-invalid:focus-visible:outline-destructive/50
```

### Buttons
Buttons use a ring-based invalid pattern (from shadcn) for form error indication:
```
aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive
```

### Checked + invalid
When checked and invalid, both Checkbox and Radio switch to destructive styling:
```
aria-invalid:data-checked:bg-destructive aria-invalid:data-checked:border-destructive aria-invalid:data-checked:text-destructive-foreground
```

## Control Height Ladder

**One tier per row.** Every interactive control that can sit beside another
resolves its sizes to these four numbers. Mixing *tiers* between neighbours —
a `size="sm"` button next to a default-height input — is the most common
visual bug in this library's history; it has shipped five times.

| tier | px | class | radius | families |
| --- | --- | --- | --- | --- |
| `xs` | 24 | `h-6` | `rounded-sm` | Button, InputGroupButton |
| `sm` | 32 | `h-8` | `rounded-md` | Button, Input, InputGroup, SelectTrigger, NativeSelect, Toggle/ToggleGroup, Table rows, TabsTrigger (all sizes), Pagination, TablePagination, CommandInput (`size="sm"`), EmojiPicker and IconPicker search |
| `default` | 40 | `h-10` | `rounded-md` | Button, Input, InputGroup, SelectTrigger, NativeSelect, Toggle/ToggleGroup, Table rows, InputOTPSlot, CommandInput, ComboboxChips (`min-h-10`) |
| `lg` | 48 | `h-12` | `rounded-md` | Button, Toggle/ToggleGroup |

"Table rows" means every `TableHead` and `TableCell` row: `Table size` sets the
rung for all of them, and `TableHeader` / `TableFooter` take their own `size`
so a row-height setting leaves the header and totals at 40px. A table's `lg`
rows are 48px too, but hold text, not controls.

The radius column is flat on purpose — see "Rounded Corners" above for why, and
for the two container rules that are **not** on this ladder.
`control-ladder.test.tsx` pins the declarations and
`apps/docs/e2e/control-ladder.spec.ts` measures the rendered corner, since
jsdom resolves no CSS and a class-string assertion cannot see a mismatch that
only exists between two components.

**32 and 40 are the only tiers with broad coverage.** `lg` (48px) exists on
Button and Toggle only — no input-family control has one, so do not try to
build a 48px row containing an input. `xs` is Button-only.

Filter chips sit one rung below by design: FilterChips `sm` / `default` / `lg` read the `xs` / `sm` / `default` rungs (24 / 32 / 40px), because a chip row is a secondary row of its own under a toolbar or tabs list, not a neighbour of a button or an input.

Use `size-*` (not `h-*`) for square controls: Checkbox (`size-4`), Radio
(`size-4`), Button icon-xs (`size-6`), icon-sm (`size-8`), icon (`size-10`),
icon-lg (`size-12`).

### Popup rows sit on the `sm` rung

`h-8` (32px) is the popup item height, shared via `POPUP_ITEM_HEIGHT` and
dropping to `h-7` (28px, off the ladder) under `data-size="compact"`. It used
to be `h-9` (36px); nothing in the library may declare a bare `h-9` now, and
`packages/ui/src/control-ladder.test.tsx` fails if anything does.

### Why 40px

Three reasons, recorded so the question is not re-derived:

1. **The input sets the floor.** `Input` is `text-base md:text-sm` — a
   deliberate 16px on mobile so iOS does not zoom on focus — and 16px text
   needs 24px of line-height. 40px carries that comfortably; 36px leaves a
   pixel of slack per side.
2. **It is a real industry cohort**, if not the largest one. Chakra (v2 and
   v3), Material Design 3's button, and Carbon's text input all sit at 40px.
   The denser enterprise systems (Ant, Fluent, Primer, Atlassian, Radix
   Themes) sit at 32px. Both are defensible; keystone chose the roomier one.
3. **Accessibility does not decide it.** WCAG 2.2 SC 2.5.8 (AA) asks for
   24×24 CSS px, which every tier clears. SC 2.5.5 (AAA) and Apple's HIG want
   44px, which no mainstream default reaches. 40px clears AA with margin and
   misses AAA, exactly as 32px does.

Note keystone's 40px differs from shadcn's current 36px (`new-york-v4`) and
its newer 32px preset. Since both registries install to the same paths, a
shadcn component composed alongside keystone's inherits keystone's Button —
see `apps/docs/content/docs/(getting-started)/concepts/keystone-and-shadcn.mdx`.

### Dense screens use `sm`, not a smaller default

40px suits auth pages and standalone forms; it reads oversized in an app
shell, whose chrome (sidebar items, `icon-sm` topbar actions,
`TablePagination`) is already 32px. Shipped products split the same way: login
buttons are 40px or more at 11 of 13 measured, while in-app defaults sit at
26–37px. So dense screens put toolbars, filter rows and page-header actions on
`size="sm"`, and the default stays 40. A 36px default was considered and
rejected: it undercuts auth pages and still leaves a 36px toolbar above 32px
pagination. Density as a whole is a job for a future dense theme that remaps
the tiers, which is why blocks write `size="sm"` and never a literal `h-8`.

## `data-slot` Pattern

### Why `data-slot`

Every exported component part gets a `data-slot` attribute. These are stable, semantic identifiers that act as a public "parts API" for compound components. Unlike Tailwind classes (which change with styling decisions) or DOM structure (which is an implementation detail), `data-slot` values are intentional API that won't break when internals are refactored.

### Naming convention

Follow `[component]-[part]` kebab-case naming:
```
data-slot="select-trigger"
data-slot="dropdown-menu-item"
data-slot="combobox-chips-input"
```

Root-level components use the component name alone (e.g., `data-slot="card"`, `data-slot="button"`).

### Use cases

**Parent-aware layout** via `has-data-[slot=...]` — a parent adjusts its own styles based on which children are present:
```
// Card removes bottom padding when a footer exists
has-data-[slot=card-footer]:pb-0

// CardHeader switches to a two-column grid when an action is present
has-data-[slot=card-action]:grid-cols-[1fr_auto]
```

**Parent-to-child styling** via `*:data-[slot=...]` — a parent styles a child part without the child needing to know:
```
// SelectTrigger truncates and lays out the value text
*:data-[slot=select-value]:line-clamp-1
*:data-[slot=select-value]:flex
*:data-[slot=select-value]:items-center

// AvatarGroup adds ring spacing to each avatar
*:data-[slot=avatar]:ring-2
*:data-[slot=avatar]:ring-background
```

**Consumer customization** — consumers can target specific parts for overrides without depending on class names or DOM nesting:
```css
[data-slot="card-title"] { font-size: 1.25rem; }
```

### Mandate

Always assign a `data-slot` to every exported component part.

## `data-size` and Group Naming

### Size variants
Size variants are communicated via `data-size` attributes rather than separate class props:
- Values: `default`, `sm`, `lg`, `compact`
- Styled via `data-[size=sm]:` selectors on the element itself

### Group naming
Parent-child styling relationships use Tailwind's named group pattern:
- Parent: `group/card`, `group/input-group`, `group/tabs-list`, etc.
- Child selectors: `group-data-[size=sm]/card:`, `group-has-disabled/field:`, `group-data-[variant=line]/tabs-list:`

The group name always matches the component's `data-slot` value (e.g., `group/card` pairs with `data-slot="card"`).

## Text Colors

- `text-foreground` — primary text (headings, labels, active states)
- `text-muted-foreground` — secondary text (descriptions, helper text, inactive icons, popup labels)
- `text-muted-foreground/70` — placeholder text convention
- `text-destructive` — error messages and destructive variant text
- `text-popover-foreground` — popup container text (set on the popup root)
- `text-card-foreground` — card container text (set on the card root)

Do NOT use raw color values (e.g., `text-gray-500`) in component base styles. Always use semantic tokens.

Exception: Badge color variants intentionally use raw Tailwind colors (`bg-red-500/15`, `text-red-700`) because each variant maps to a distinct hue that cannot be represented by a single semantic token.

## Press Feedback

Buttons apply a micro-scale press animation:
```
active:scale-[0.98] disabled:active:scale-100
```

- `active:scale-[0.98]` gives subtle tactile feedback on click
- `disabled:active:scale-100` and `data-loading:active:scale-100` cancel it when the button can't act; the `link` variant has no scale
- Toggle shares the scale press. Popup items have no press scale and no `active:` fill (iOS paints `:active` on touchstart, so rows would flash while a finger scrolls the list)
- Every `hover:` tone has an `active:` twin on the same line, because a phone never hovers (`touch-press.test.ts`)

`scale` is named in Button's transition list (see Transition Properties above), so the press eases over `--duration-fast`.

## Cursor Handling

Tailwind v4 changed `cursor: pointer` to `cursor: default` for buttons. We handle this with **explicit `cursor-pointer`** on each interactive component rather than a global CSS base rule.

Components that need `cursor-pointer`:
- Button (`cursor-pointer` in CVA base)
- TabsTrigger, popup items, scroll buttons

Components that need `cursor-not-allowed`:
- Disabled variants (`disabled:cursor-not-allowed`)
- Data-disabled variants (`data-disabled:cursor-not-allowed`)

Do NOT rely on browser defaults for cursor behavior. Always set it explicitly.

## Button `shrink-0`

Buttons include `shrink-0` on the root element to prevent them from shrinking in flex containers. This is a defensive CSS practice — without it, a button inside `flex` could collapse when sibling content is larger.

```
inline-flex shrink-0 items-center justify-center ...
```

Note: SVGs inside buttons also have `shrink-0` via the SVG Boilerplate rule. The root-level `shrink-0` is separate and applies to the button element itself.

## Adding New Theme Tokens

When adding a new semantic token to the library:

1. **Define the CSS variable** in both `:root` and `.dark` in the consumer's theme CSS (and in `packages/ui/registry/default.json` for the default registry style):
```css
:root {
  --my-token: oklch(0.5 0.1 200);
}
.dark {
  --my-token: oklch(0.3 0.1 200);
}
```

2. **Register it with Tailwind** in the `@theme inline` block:
```css
@theme inline {
  --color-my-token: var(--my-token);
}
```

3. **Use it in components** via Tailwind utilities:
```
bg-my-token text-my-token border-my-token
```

Follow the `background` / `foreground` naming convention described below.

## Color Naming Convention

We use a simple `background` and `foreground` convention for colors. The `background` variable is used for the background color of the component and the `foreground` variable is used for the text color.

The `background` suffix is **omitted** when the variable is used for the background color. Given the following CSS variables:

```css
--primary: oklch(0.205 0 0);
--primary-foreground: oklch(0.985 0 0);
```

The background color of the following component will be `var(--primary)` and the foreground color will be `var(--primary-foreground)`:

```tsx
<div className="bg-primary text-primary-foreground">Hello</div>
```

This pattern applies to every color pair in the theme:

| Token | Background class | Text class |
|---|---|---|
| `--primary` | `bg-primary` | `text-primary-foreground` |
| `--secondary` | `bg-secondary` | `text-secondary-foreground` |
| `--destructive` | `bg-destructive` | `text-destructive-foreground` |
| `--muted` | `bg-muted` | `text-muted-foreground` |
| `--accent` | `bg-accent` | `text-accent-foreground` |
| `--card` | `bg-card` | `text-card-foreground` |
| `--popover` | `bg-popover` | `text-popover-foreground` |

When adding new color pairs, always follow this convention: `--name` for background, `--name-foreground` for text.
