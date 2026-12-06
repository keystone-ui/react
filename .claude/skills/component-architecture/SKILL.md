---
name: component-architecture
description: Component architecture conventions for the @keystoneui/react package. Apply when creating, editing, or reviewing UI components in packages/ui/.
globs: packages/ui/src/**/*
alwaysApply: false
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(pnpm test*), Bash(pnpm build*)
---
# Component Architecture

These are the structural conventions for the `@keystoneui/react` component library. Follow them when creating or modifying components.

## Flat Directory Structure

The `packages/ui/src/` directory is completely flat. Every component is a single `.tsx` file at the root of `src/`:

```
packages/ui/src/
  accordion.tsx
  alert.tsx
  alert-dialog.tsx
  ...
  utils.ts
  _registry.ts
  styles.css
  test/
    setup.ts
```

The `test/` subdirectory is the only exception to the flat structure — it contains shared test infrastructure (e.g., `setup.ts`).

## Single-File Components

Every compound component, no matter how large, lives in a single `.tsx` file. Types, contexts, sub-components, and variants are all co-located in the same file.

### File Organization Within a Component

```tsx
"use client";

// 1. External imports
import * as React from "react";
import { SomePrimitive } from "@base-ui/react/some-primitive";
import { cva, type VariantProps } from "class-variance-authority";

// 2. Internal imports (sibling files only, no barrel)
import { cn } from "./utils";

// 3. Types
type MyComponentProps = { ... };

// 4. Variants (if using CVA)
const myComponentVariants = cva(...);

// 5. Contexts (if compound component)
const MyComponentContext = React.createContext<...>(...);

// 6. Sub-components (private, not exported)
// ... or exported if they are part of the public API

// 7. Main component (React 19 — refs pass through props automatically, no forwardRef needed)
function MyComponent({ ref, className, ...props }: MyComponentProps) { ... }

// 8. Exports (named, at the bottom)
export { MyComponent, MySubComponent };
export type { MyComponentProps };
```

**Note on `forwardRef`**: This project targets React 19+, where `forwardRef` is deprecated. Refs are forwarded automatically through props. Do NOT use `React.forwardRef` — accept `ref` as a regular prop instead. Setting `displayName` is optional since function declarations already provide a name for DevTools.

## No Barrel Files

There is no `index.ts` barrel file. Each component file is its own entry point.

## Import Pattern

### Internal (within packages/ui/src)

Always use relative sibling imports:

```tsx
// Good
import { cn } from "./utils";
import { Button } from "./button";
import { Label } from "./label";

// Bad - no barrel imports
import { cn } from ".";
import { Button } from "@keystoneui/react";
```

### External (consumers of the package)

Always use subpath imports:

```tsx
// Good
import { Button } from "@keystoneui/react/button";
import { Accordion, AccordionItem } from "@keystoneui/react/accordion";

// Bad - no barrel import
import { Button } from "@keystoneui/react";
```

## Package Exports

Every component has a corresponding subpath export in `package.json`:

```json
{
  "exports": {
    "./button": "./src/button.tsx",
    "./accordion": "./src/accordion.tsx"
  }
}
```

When adding a new component, you must also add its export entry.

## Registry

The `_registry.ts` file declares metadata for each component following the shadcn schema:
- `dependencies`: NPM packages the component requires
- `registryDependencies`: Other components in this registry the component depends on
- `files`: The file path for the component

Update `_registry.ts` when adding or modifying components.

## Hover Gating (`@media ((hover: hover) and (pointer: fine))`)

The base CSS overrides Tailwind's built-in `hover` variant in `packages/ui/src/base.css`:

```css
@custom-variant hover {
  @media ((hover: hover) and (pointer: fine)) {
    &:hover {
      @slot;
    }
  }
}
```

This ensures hover styles only apply under a mouse or trackpad, preventing "sticky hover" on touch devices where a tap triggers `:hover` and it stays active. `(pointer: fine)` catches Android phones that report `hover: hover` with a coarse pointer. Keep the outer parentheses: Tailwind builds `not-hover:` by prefixing `not`, and `not (a) and (b)` is invalid CSS.

### Every hover tone has an `active:` twin

A phone never hovers, so the press is its only feedback. Give each `hover:X` an `active:X` on the same line (`touch-press.test.ts` enforces it), add `touch-manipulation` to tap controls (`select-none` too unless the text is content), and turn the browser's tap flash off with `[-webkit-tap-highlight-color:transparent]` only where the element now draws its own press. A part that renders `Button` and replaces its `hover:` colours must replace its `active:` colours too, or the press flashes Button's page accent (SelectionBar did). Popup items get no `active:` fill and leave the browser's tap flash alone: iOS paints `:active` on touchstart, so rows would flash as a finger scrolls the list. A vertical scroller takes `overscroll-*-contain` unless it is inline and usually short, since `contain` traps the swipe even on a box that does not overflow.

### What this means in practice

- All `hover:` prefixed utilities (e.g., `hover:bg-primary/90`, `hover:text-foreground`) are automatically gated. No manual wrapping needed.
- Compound variants like `dark:hover:bg-input/50` work correctly — the media query wraps the hover selector.
- Child/descendant selectors using the `hover` variant (e.g., `[a]:hover:bg-muted`) are also gated.

### Arbitrary selectors: always split `:hover` into the variant

Do NOT embed `:hover` inside arbitrary selectors — it bypasses the media query gating. Instead, split the selector and the `hover` variant so gating applies.

```tsx
// Good — hover variant is separate, gets the base.css gating
"[&>a]:hover:text-primary"
"hover:bg-primary/90"
"[a]:hover:bg-muted"

// Bad — :hover baked into arbitrary selector, bypasses gating entirely
"[&>a:hover]:text-primary"
"[&>div:hover]:bg-muted"
```

The difference: `[&>a]:hover:text-primary` composes two variants (`[&>a]` + `hover`), so Tailwind applies the `hover` override. The result is `@media ((hover: hover) and (pointer: fine)) { & > a:hover { ... } }` — same selector, but properly gated.

### Components affected by hover gating

Interactive elements with background/opacity hover changes (all automatically handled by the theme variant):

- **Button** — all variant hover backgrounds (`hover:bg-primary/90`, `hover:bg-accent`, etc.)
- **Badge** — ghost variant (`hover:bg-muted`), link variants, anchor variants (`[a]:hover:bg-*`)
- **TabsTrigger** — text color change (`hover:text-foreground`)
- **ComboboxChipRemove** — opacity change (`hover:opacity-100`)
- **CalendarDayButton** — inherits Button hover + `dark:hover:text-foreground`
- **Item** — link hover (`[a]:hover:bg-muted`)

## Motion

- **Time every transition from a token**: `duration-(--duration-fast,125ms)` and `ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))`, with the fallback equal to the token's value in `base.css`. A bare `transition-colors` runs at Tailwind's 150ms default. `motion-props.test.ts` fails on a transition utility with no duration token in its class string or `cn()` call, on a literal duration, on a fallback that disagrees with `base.css`, and on `transform` inside a `transition-[…]` list.
- **Exits are shorter than enters**, as a fraction of the same token: popups two thirds, Tooltip four fifths, Modal content three fifths.
- **Reduced motion is gentler, not zero.** The reduce block in `base.css` gives every element `transition-duration: 0s` and no delay, and plays animations once at `0.01ms`. Never a tiny transition duration: `transition-property` defaults to `all`, so it would transition every property nothing declared. A surface that appears and leaves keeps an opacity fade: add its `data-slot` to the fade rules in the reduce block (`--duration-fade`, exit at 0.8x) and keep its movement from-values behind `motion-safe:` (or a `prefers-reduced-motion: no-preference` block in `base.css`). A utility cannot give it the fade, because the unlayered `:where(*)` rule beats every utility.
- **Keyboard surfaces are instant in every mode.** A popup with `data-instant` drops its transition, in rules that sit after the reduce block. Base UI marks Menu, Popover, PreviewCard and Tooltip; Select and Combobox mark their own popup from `onOpenChange`.
- **Never wait on `transitionend` alone.** Under reduced motion a `0s` transition never fires it. Back it with a timer sized from the element's computed transition time, as SelectionBar and ColorPicker do.
- **Motion driven from script checks the preference itself**: `useReducedMotion` from `motion`, or `matchMedia` at the call (Carousel passes Embla's `jump` flag). So does a transition written as an inline style, which outranks the reduce block; prefer a transition class (SortableItem turns dnd-kit's inline `transition` off and uses one).
- **Disclosures toggled from the keyboard are instant**: Accordion and Collapsible set `data-instant` on their panel when Enter or Space pressed the trigger (a click with `detail === 0`), and the instant rule drops the height transition.
- **Sortable items transition only while sorting**: on a drop the new order renders as the transforms clear, so a transition left on would throw each item back a row and slide it home.
- **Activity indicators keep moving**: `.animate-spin`, `[data-indeterminate]` and `data-slot="message-typing-dot"` are exempt from the reduce block.

## No Radix UI

Do not use `@radix-ui` packages. Use `@base-ui/react` as the primitive library.

## Test Files

Test files are co-located as siblings: `button.test.tsx` next to `button.tsx`.

## Adding a New Component

1. Create `src/my-component.tsx` with all types, variants, contexts, and sub-components in one file
2. Add `"./my-component": "./src/my-component.tsx"` to `package.json` exports
3. Add the entry to `tsup.config.ts` entryPoints
4. Add the entry to `_registry.ts`
5. Create `apps/storybook/stories/my-component.stories.tsx` for documentation

## Assert computed style, not class names

`toHaveClass` is the right assertion for "this component wires this prop to
this class". It is the wrong assertion for "this rule wins", because a
class-name test passes while the rule it names is being out-specified by
another one.

That is not hypothetical. `Card`'s `--card-spacing` API first shipped with the
scale as `data-[size=sm]:[--card-spacing:…]` on the base class. A consumer's
`className="[--card-spacing:0px]"` then lost at `sm` and `xs`: tailwind-merge
leaves a *modified* declaration in place, and the survivor compiles to a
class+attribute selector that beats the consumer's class-only one. Every
class-name assertion still passed.

**Where each kind of test goes:**

| Assertion | Project | Why |
|---|---|---|
| Behaviour, ARIA, roles, `data-slot`, events | `packages/ui` (jsdom) | Fast, and CSS is irrelevant to it |
| Resolved `getComputedStyle` values | `apps/storybook` (`play:`) | **`packages/ui`'s jsdom setup loads no CSS at all**, so Tailwind classes are completely inert there and `getComputedStyle` returns nothing meaningful |

The second row is the part that is easy to get wrong: adding a computed-style
assertion to a jsdom test does not fail, it silently measures nothing.

`apps/storybook` already runs real Chromium with real Tailwind through
`@storybook/addon-vitest`, and CI runs it. Put the assertion in a story's
`play:` function.

Reach for it when a later rule could plausibly win: a consumer override that
has to beat a variant, a token that a `dark:` rule could override, two variants
that must share geometry, or anything whose correctness is a resolved value
rather than a class.
