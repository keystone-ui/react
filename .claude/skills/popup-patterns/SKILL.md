---
name: popup-patterns
description: Popup component conventions for DropdownMenu, Select, Combobox, and Popover. Apply when creating or editing popup/overlay components in packages/ui/.
globs: packages/ui/src/dropdown-menu.tsx,packages/ui/src/select.tsx,packages/ui/src/combobox.tsx,packages/ui/src/popover.tsx
alwaysApply: false
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(pnpm test*)
---
# Popup Component Patterns

Consolidated conventions for the four popup components: DropdownMenu, Select, Combobox, and Popover. These components share container styling, item sizing, and animations.

## Item Height Scale

All popup item components use the shared `POPUP_ITEM_HEIGHT` constant from `packages/ui/src/utils.ts`:

```ts
export const POPUP_ITEM_HEIGHT = "h-9 [[data-size=compact]_&]:h-8";
```

| Size | Class | Pixels | Use case |
|---|---|---|---|
| **default** | `h-9` | 36px | Standard menus and dropdowns — comfortable touch targets, good for most interfaces |
| **compact** | `h-8` | 32px | Every popup on a dense app screen (details panels, toolbars, tables, composers), long or short, so neighbouring menus match; also long lists anywhere. Standalone forms keep the default. |

### How it works

The content component (`DropdownMenuContent`, `SelectContent`, `ComboboxContent`) accepts a `size` prop:

```tsx
size?: "default" | "compact";
```

This sets `data-size="compact"` on the content container. The `POPUP_ITEM_HEIGHT` class uses Tailwind's descendant selector `[[data-size=compact]_&]:h-8` to detect the parent attribute and override `h-9` to `h-8` on all items inside.

### Usage

```tsx
// Default — 36px items
<DropdownMenuContent>
  <DropdownMenuItem>Profile</DropdownMenuItem>
  <DropdownMenuItem>Settings</DropdownMenuItem>
</DropdownMenuContent>

// Compact — 32px items
<DropdownMenuContent size="compact">
  <DropdownMenuItem>Profile</DropdownMenuItem>
  <DropdownMenuItem>Settings</DropdownMenuItem>
</DropdownMenuContent>

// Same pattern for Select and Combobox
<SelectContent size="compact">...</SelectContent>
<ComboboxContent size="compact">...</ComboboxContent>
```

### Rules

- **Always use `POPUP_ITEM_HEIGHT`** — never hardcode `h-9` or `h-8` on popup items directly
- **Import from `./utils`**: `import { cn, POPUP_ITEM_HEIGHT } from "./utils";`
- **Applies to all item types**: MenuItem, SubTrigger, CheckboxItem, RadioItem, SelectItem, ComboboxItem
- **Popover does not use item heights** — Popover has arbitrary content, not standardized items

## Components That Use `POPUP_ITEM_HEIGHT`

| Component | Items that consume the height |
|---|---|
| **DropdownMenu** | `DropdownMenuItem`, `DropdownMenuSubTrigger`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioItem` |
| **Select** | `SelectItem` |
| **Combobox** | `ComboboxItem` |

## Container Pattern

All popup containers share this composite recipe:

```
bg-popover text-popover-foreground ring-popup-ring ring-1 rounded-lg shadow-lg max-w-(--available-width) overflow-hidden
```

The z-index is **not** on the popup. It goes on the `Positioner` that wraps it — `z-(--z-dropdown,60)`, `z-(--z-popover,60)` or `z-(--z-tooltip,70)` — because a z-index on the Popup only orders it inside the positioner's stacking context. Never `isolate z-50` on the positioner; `popup-layering.test.ts` fails on it.

| Property | Value | Notes |
|---|---|---|
| Background | `bg-popover` | Semantic token — adapts to light/dark |
| Text | `text-popover-foreground` | Set on popup root |
| Ring | `ring-popup-ring ring-1` | Subtle border via custom token |
| Radius | `rounded-lg` | 10px for main popups — a surface, one tier above the `rounded-md` controls |
| Shadow | `shadow-lg` | Elevated appearance |
| Max width | `max-w-(--available-width)` | Never wider than the viewport space Base UI measured |
| Z-index | on the `Positioner`, from the `--z-*` scale | Not on the popup — see above |
| Overflow | `overflow-hidden` | Clips content to rounded corners |

### Exceptions

- **Sub-menus** (`DropdownMenuSubContent`): `rounded-md` and `min-w-24` instead of `rounded-lg` and `min-w-32`
- **PopoverContent**: `overflow-auto` instead of `overflow-hidden` (popover content can be arbitrarily long)

Always apply these classes together. Do NOT mix shadow or ring values across popup types.

## Animation Pattern

All four popup components share identical enter/exit animations:

```
data-open:animate-in data-closed:animate-out
data-closed:fade-out-0 data-open:fade-in-0
data-closed:zoom-out-95 data-open:zoom-in-95
data-[side=bottom]:slide-in-from-top-2
data-[side=left]:slide-in-from-right-2
data-[side=right]:slide-in-from-left-2
data-[side=top]:slide-in-from-bottom-2
data-[side=inline-start]:slide-in-from-right-2
data-[side=inline-end]:slide-in-from-left-2
duration-100
```

Copy this block exactly. Do not modify individual animation values across popup types — they must stay in sync.

## Separator Pattern

Popup separators use `bg-border-muted` (subtle, lower contrast), NOT `bg-border` (which is for standalone Separator components):

```tsx
<DropdownMenuSeparator className="-mx-1 my-1 h-px bg-border-muted" />
```

## Dismissal Pattern (`closeOnClick`)

Base UI defaults `closeOnClick` to **`false`** on both `Menu.CheckboxItem` and
`Menu.RadioItem`. That is right for one of them and wrong for the other, so
keystone re-defaults only the radio item:

| Item | `closeOnClick` default | Why |
| --- | --- | --- |
| `DropdownMenuItem` | closes (Base UI) | An action item's click is the whole interaction. |
| `DropdownMenuCheckboxItem` | `false` (Base UI's) | Multi-select. Reopening the menu per column is the wrong trade. |
| `DropdownMenuRadioItem` | **`true`** (keystone's) | Single-select. Picking one *is* the interaction. |

The failure mode when a single-select menu stays open is not merely cosmetic.
Base UI keeps a fullscreen `position: fixed` backdrop with `pointer-events: auto`
mounted while the popup is open, so `elementFromPoint` at any coordinate returns
the blocker and the user's next click anywhere on the page is swallowed. In a
filter toolbar that reads as "the second filter is broken".

Rules:

- A radio group in a menu needs no `closeOnClick` — the default is already right.
  Pass `closeOnClick={false}` only for a menu that reveals further controls once
  a choice is made.
- A checkbox group that is genuinely single-select wants an explicit
  `closeOnClick` — or should be a radio group.
- Do **not** propagate the radio default to checkbox items for symmetry. The
  asymmetry is the decision.
- `TooltipTrigger` is the mirror image: it defaults `closeOnClick` to **`true`**,
  which fights a controlled click-to-open toggle. The touch-accessible info-tip
  pattern passes `closeOnClick={false}` for that reason.

## Creating a New Popup Component

If you ever need to add a new popup-based component:

1. Import `POPUP_ITEM_HEIGHT` from `./utils` for item sizing
2. Accept `size?: "default" | "compact"` on the content component
3. Set `data-size={size}` on the content container
4. Apply the container recipe classes exactly as listed above
5. Apply the animation pattern exactly as listed above
6. Use `bg-border-muted` for separators inside the popup
7. Use `ring-popup-ring` for the container ring — not `ring-border/10`
