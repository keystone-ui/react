# AGENTS.md

This file provides guidance to AI coding agents working with this repository.

## Repository Overview

Keystone UI is a React component library built as a pnpm monorepo managed by Turborepo.

### Key Technical Stack

- **Node.js**: v26 in CI (`engines` floor stays `>=22` for consumers)
- **pnpm**: v10 (pinned via `packageManager`; CI's `pnpm/action-setup` reads it)
- **React**: v19+
- **Tailwind CSS**: v4.3
- **Base UI**: `@base-ui/react` v1.9 (primitive library — NOT Radix UI). Pinned to an exact version, deliberately: Base UI has shipped breaking changes in minor releases twice (1.3.0 un-previewed Drawer, 1.6.0 renamed `OTPFieldPreview` → `OTPField`), so upgrades must be explicit commits and never arrive via a lockfile refresh.
- **CVA**: `class-variance-authority` for variant management
- **TypeScript**: v7.0 — except `packages/ui`, which aliases `typescript` to `@typescript/typescript6` because tsup's dts build needs the TypeScript JS API that 7.0 doesn't ship (returns in 7.1). Don't "fix" the alias until tsup or its replacement supports TS 7.
- **Storybook**: v10.6 (documentation and component development)
- **Biome**: Code formatting and linting (via `ultracite`)
- **Changesets**: Version management

## Development Commands

### Core Commands

```bash
pnpm install          # Install all dependencies
pnpm dev              # Start Storybook dev server (port 6006)
pnpm build            # Build all packages (via Turborepo)
pnpm check            # Run Biome linting/formatting checks
pnpm fix              # Auto-fix Biome issues
pnpm clean            # Remove build artifacts and node_modules
```

### Testing

```bash
pnpm test --filter=@keystoneui/react    # Run component unit tests (Vitest)
pnpm test --filter=@keystoneui/storybook       # Run Storybook interaction tests
pnpm smoke:docs <url>                   # Post-deploy check that the docs Worker serves dynamic routes
```

The docs e2e suite runs against `next start`, not the Workers runtime, so a crash that only happens inside workerd cannot fail CI. `deploy-docs.yml` runs `scripts/smoke-docs.mjs` against production and every PR preview Worker after deploying; it asserts a dynamic route returns 200 and an unknown path returns 404, both of which must reach the Next server.

### Release & Versioning

Create a changeset for any user-visible change to `@keystoneui/react` or `@keystoneui/mcp` (new component, API change, behavior change, breaking change). `pnpm changeset` is interactive and prompts for the bump type and summary. Skip changesets for docs-only, internal-tooling, story-only, or test-only changes.

```bash
pnpm changeset           # Create a changeset (interactive)
pnpm sync-unreleased     # Manually regenerate apps/docs Unreleased entry from changesets
pnpm version-packages    # Bump versions + sync + rotate apps/docs changelog (run from repo root)
pnpm release             # Build and publish — CI runs this; you don't normally invoke it locally
pnpm preview-storybook   # Preview built Storybook
```

The docs site `Unreleased` section (`apps/docs/content/changelog/unreleased.mdx`) is **auto-generated** from `.changeset/*.md` by `scripts/sync-unreleased.mjs`:
- The pre-commit hook regenerates and re-stages it whenever a changeset .md is committed.
- `pnpm version-packages` regenerates it before rotation, so the dated mdx inherits real content.
- Hand-editing is allowed only when staged alongside the changeset (the hook detects this and skips auto-sync).

Changes outside the two packages reach the same page:
- A changeset that bumps only `@keystoneui/mcp` is listed under "MCP server".
- A user-visible change to a block or a registry item (a theme, a font, a kit) gets a note in `.changelog/<name>.md`: a bold one-line summary, a blank line, then what changed for someone who installed it. It is listed under "Blocks and registry". Blocks are copied into apps, so the note is how people learn to add one again. Rotation moves shipped notes to `.changelog/released/`. See `.changelog/README.md`.
- Neither counts toward a release: they ship with the next `@keystoneui/react` release.

Full release flow (the `/release` skill wraps all of this): see [CONTRIBUTING.md → Release Workflow](CONTRIBUTING.md#release-workflow).

### Package-Specific Commands

Use `--filter` with the package name to target a specific workspace:

```bash
pnpm build --filter=@keystoneui/react      # Build only the UI package
pnpm build --filter=@keystoneui/storybook         # Build only the Storybook docs
pnpm dev --filter=@keystoneui/react        # Watch-build the UI package
```

Main packages: `@keystoneui/react`, `@keystoneui/storybook`, `@keystoneui/docs`

## Monorepo Structure

```
├── apps/
│   ├── storybook/               # Storybook documentation app
│   │   └── stories/             # Story files (one per component)
│   └── docs/                    # Fumadocs documentation site
│       ├── demos/               # Live demo files (one dir per component)
│       ├── content/docs/        # MDX documentation pages
│       └── app/                 # Next.js routes + LLMs.txt endpoints
├── packages/
│   ├── ui/                      # @keystoneui/react — main component library
│   │   └── src/                 # Flat directory: one .tsx file per component
│   │       └── base.css         # Required component CSS (animations, transitions, hover gating)
│   │   └── registry/            # shadcn registry items (style + theme JSONs)
│   └── typescript-config/       # Shared TypeScript config
├── scripts/
│   └── add-component.mjs        # Component scaffolding script
├── turbo.json
└── pnpm-workspace.yaml
```

## Component Architecture (Summary)

For full conventions, see `.cursor/rules/component-architecture.mdc`.

- **Flat single-file components**: Every component is one `.tsx` file in `packages/ui/src/` — no nested folders, no barrel files
- **Base UI primitives**: Use `@base-ui/react`, never `@radix-ui`
- **CVA variants**: Styling via `class-variance-authority` + `clsx` + `tailwind-merge`
- **Subpath exports**: Consumers import via `@keystoneui/react/button`, not `@keystoneui/react`
- **`data-slot` attributes**: Every exported component part gets a `data-slot` for stable targeting
- **Named exports**: Compound component parts exported individually at the bottom of the file
- **Internal imports**: Relative sibling imports only (`./utils`, `./button`) — no barrel imports
- **Phrasing roots for inline values**: a component that can sit inside a sentence (a number, a countdown, a badge-like value) renders a `<span>` root with phrasing content only, because a block root inside a `<p>` breaks server rendering

## Styling Conventions (Summary)

For full conventions, see `.cursor/rules/design-tokens.mdc`.

- **Tailwind CSS v4** with OKLCH color space
- **Semantic tokens**: `primary`, `secondary`, `destructive`, `success`, `warning`, `info`, `muted`, `accent`, `card`, `popover`, plus `sidebar-*` aliases for an imported shadcn sidebar. `bg-background` is the page only; every floating surface — popups, Modal, AlertDialog, Drawer — paints `bg-popover`, which sits one step above the page in dark mode. Tooltip is the exception: it inverts (`bg-foreground text-background`). Status tones are tokenized — never `text-emerald-600` / `text-amber-500`, and never a `dark:` override on them. Status *text* or an icon on a surface paints `--success-text` / `--warning-text`, never `text-success` / `text-warning` (the fills measure 3.22:1 and 2.15:1 as text on white); in `packages/ui/src` write it with the inline fallback, `text-(--success-text,var(--success))`, so registry-installed source survives an older `base.css`. `--info` and `--destructive` serve as both; `status-tokens.test.ts` fails on any chromatic palette class outside Badge. `--warning-foreground` is deliberately dark (near-white on amber-500 fails WCAG).
- **Hover gating**: `base.css` overrides `hover:` variant with `@media ((hover: hover) and (pointer: fine))` (the fine pointer catches Android phones that claim hover; the extra parentheses keep `not-hover:` valid) — never embed `:hover` in arbitrary selectors
- **Touch press**: a phone never hovers, so every `hover:` tone gets an `active:` twin on the same line, and a tap control takes `touch-manipulation` (plus `select-none` when it is a control, not content). Turn the browser's tap flash off (`[-webkit-tap-highlight-color:transparent]`) only where the element draws its own press. A part that renders Button and replaces its hover colours replaces its `active:` colours too, or the press flashes Button's page accent. A vertical scroller takes `overscroll-*-contain` unless it is inline and usually short (`contain` traps the swipe even when the box does not overflow). `touch-press.test.ts` enforces the twins, the raw-`:hover` ban, no `vh`, the scroller rule and that a tap flash turned off has an `active:` in the same scope. Popup items get no `active:` fill and leave the tap flash alone (whether one shows is the browser's call): iOS paints `:active` on touchstart, so an active fill would flash rows as a finger scrolls the list
- **Focus styles**: Two patterns — outline-based (buttons, checkboxes) and ring-based (inputs, selects). Never mix.
- **Disabled states**: style the selector the element actually sets — `disabled:` on native elements, `data-disabled:` on Base UI parts — and always include `cursor-not-allowed`. Most parts fade with `opacity-50`; Button instead halves each variant's colours (`disabled:bg-primary/50 disabled:text-primary-foreground/50`), so don't add `opacity-50` there
- **Print**: the `dark` variant is scoped to `@media screen`, so paper always gets the light tokens — printing a dark page would otherwise render filled surfaces as solid black rectangles. Pair every `sticky` with `print:static`. No print rules ship in `base.css`; hiding chrome is consumer policy, and `!important` in library CSS cannot be undone by a consumer's class.
- **Chart colors**: `--chart-1` … `--chart-5`. Five slots, separated by lightness so they survive color-vision deficiency; `apps/docs/tests/palette.test.ts` measures every pair under simulated protanopia/deuteranopia/tritanopia and pins the floor.
- **Heading font**: titles and typeset headings read `var(--font-heading, inherit)`; with the token unset they keep whatever font they inherit. The title parts shadcn marks `cn-font-heading` (CardTitle, ModalTitle, DrawerTitle, AlertDialogTitle, EmptyTitle, QuestionnaireTitle) carry `font-(family-name:--font-heading,inherit)`, and the `ks-typeset` `h1` to `h4` rule in `base.css` declares the same. Never fall back to `var(--font-sans)`: next/font's `className` sets `font-family` without `--font-sans`, so every title in those apps would drop to Tailwind's default stack. `--font-heading` is the shadcn preset name and Keystone declares no default, so an app's `:root` value wins; never register it in `@theme` (`--font-heading: var(--font-heading)` is a cycle), and keep the `family-name:` hint, because `font-(--font-heading,…)` compiles to `font-weight`. `heading-font.test.ts` pins all of it.
- **Control heights — one tier per row**: at Default density controls share a ladder (`xs` 24px, `sm` 32px, `default` 40px, `lg` 48px). Button, Input, InputGroup, SelectTrigger, NativeSelect, Toggle/ToggleGroup, SegmentedControl and Table rows (header and body cells alike) all resolve to it, so a toolbar left at its defaults lines up. The bug is mixing *tiers* between neighbours — a `size="sm"` button beside a default `InputGroup` is an 8px gap. Pick the tier by screen: auth and standalone forms stay on `default`, dense app screens (toolbars, filter rows, pagination) use `size="sm"` throughout the card — never a literal `h-8`. Compact keeps both `sm` and regular controls at 32px. Replace any legacy seven-unit `--ks-control-sm` with eight spacing units. Popup rows are 32px by default (the `sm` rung, `POPUP_ITEM_HEIGHT`), so menus match a dense screen without a prop; `size="compact"` (28px) is only for a long list in a dense popup, not a default for dense screens. `lg` is available on Button, Toggle, ToggleGroup, SegmentedControl and Table rows, so a 48px row cannot contain an input. Nothing declares 36px (`h-9`), the old popup tier; `control-ladder.test.tsx` fails if anything does. Filter chips sit one rung below by design: FilterChips `sm` / `default` / `lg` read the `xs` / `sm` / `default` rungs (24 / 32 / 40px), because a chip row is a secondary row of its own under a toolbar or tabs list, not a neighbour of a button or an input.
- **Component-scoped spacing**: `Card` drives all padding/gap from `--card-spacing`, resolved via CVA (never via `data-[size=…]` variants, which defeat a consumer's `className` override). A table normally goes in `CardContent`, sharing the card's padding with the title; `<Card className="[--card-spacing:0px]">` is only for a card that is *nothing but* a table. A sticky table header and pinned table cells paint `--ks-table-surface` (falling back to `--background`); a filled `Card` sets it to `--card`, Modal, Drawer, AlertDialog and Popover set it to `--popover`, and any other painted surface that holds a sticky table sets it too.
- **Footer action order**: `ModalFooter` / `AlertDialogFooter` right-align from `sm:` up, so the primary action is the *last* child and the dismissive one comes before it (`Cancel` then `Confirm`, `AlertDialogCancel` then `AlertDialogAction`, `Back` then `Continue`). Below `sm:` they stack `flex-col-reverse`, and `DrawerFooter` always does, so that same order puts the primary on top. A form's own action row keeps the order even though `<Field orientation="horizontal">` is left-aligned: `Cancel` then `Submit`, so the primary is the rightmost button everywhere. Full rule in `skills/keystoneui-react/rules/composition.md`.
- **Motion & layering tokens** (in `packages/ui/src/base.css`): use `--duration-fast|base|slow|drawer`, `--ease-ks-out|ks-in-out|drawer`, and the `--z-sticky|drawer|modal|dropdown|popover|tooltip|toast` scale instead of hard-coded durations or z-index values — as utilities, `duration-(--duration-base)`, `ease-(--ease-ks-out)`, `z-(--z-drawer)`. The easings are namespaced `ks` because a `--ease-out` theme entry would replace Tailwind's own `ease-out` utility in every consumer app; never use the bare `ease-out` / `ease-in-out` utilities in `packages/ui/src`. Popups (dropdown/select/popover/combobox) sit at `z=60`, above modal/drawer (`50`/`40`), below tooltip (`70`) and toast (`80`). The z utility goes on the Base UI `Positioner` (the positioned element), never on the `Popup` inside it and never as `isolate z-50`: a Popup's z-index only orders it inside the positioner's own stacking context, so the scale was dead CSS until `popup-layering.test.ts` pinned it. Every transition time in `base.css` derives from a `--duration-*` token so the reduced-motion rule can stop them all by setting the tokens to `0.01ms`; that rule is deliberately unlayered and `!important`-free (in `@layer base` it would lose to every utility), and exempts `.animate-spin`, `[data-indeterminate]` and the typing dots. Every transition utility reads a duration token too (a bare `transition-colors` runs at Tailwind's 150ms default; `motion-props.test.ts` fails on it, and on a token fallback that differs from the token).
- **Reduced motion is gentler, not zero**: the reduce block gives every element `transition-duration: 0s` and no delay, never a tiny duration (`transition-property` defaults to `all`, so 0.01ms transitioned every property nothing declared, which is what flaked `leads-01-keyboard.spec.ts`), and plays animations once at `0.01ms`. Hover and press colours change at once. A surface that appears and leaves (popups, Modal, AlertDialog, Drawer, Toast, SelectionBar, the MessageScroller jump button, FieldError) keeps an opacity fade over `--duration-fade`, which the block leaves running: its `data-slot` is listed in the block's fade rules, and its movement from-values sit behind `motion-safe:` or a `prefers-reduced-motion: no-preference` block. A utility cannot give it the fade, because the unlayered `:where(*)` rule beats every utility. Keyboard surfaces stay instant in every mode: the `[data-instant]` and command palette rules sit after the reduce block, Select and Combobox set `data-instant` themselves, and so do Accordion and Collapsible panels toggled with Enter or Space. The rule reaches transitions declared in CSS or a class only; motion run from script or a transition written as an inline style checks `useReducedMotion` itself. Never wait on `transitionend` alone; back it with a timer sized from the computed transition time. `base-css.test.ts` pins all of it.
- **Scrollbar skin is opt-in**: `base.css` no longer restyles every scrollbar. Add `ks-scrollbar` to `<html>` for the thin, token-coloured skin everywhere, or to a single scroll container.
- **CSS utilities are `ks-`-namespaced**: `ks-typeset`, `ks-scroll-fade(-x)`, `ks-shimmer`, `ks-scrollbar`. shadcn's `shadcn/tailwind.css` (in every `shadcn init` project) defines `scroll-fade` and `shimmer`, and Tailwind applies both rules when two `@utility` blocks share a name. `base-css.test.ts` reads the installed shadcn stylesheet and fails on any overlapping `@utility`, `@keyframes`, `@property` or `@custom-variant`.
- **A row of controls that can overflow goes in `Reel`**: a single row wider than its container (category links, a FilterChips row) goes in `Reel`, never `Carousel`, which is for content cards that snap. Reel takes exactly one child and adds no roles. A FilterChips row inside a Reel stays on one line by itself; don't add `w-max flex-nowrap`. To align the arrows' sides and paging (computed direction) with the `ks-scroll-fade-x` fade and chevrons (the nearest explicit `dir="ltr"` or `dir="rtl"` on the Reel or an ancestor), put the explicit direction on an ancestor of the whole Reel and let the scroller and arrows inherit it. When the Reel gains room or a different item becomes current, Reel reveals the current item (`aria-current`, `aria-selected="true"` or FilterChips' `data-selected`) if the Reel's last measured content width and the item's bounding-box width are both positive, without moving focus or scrolling the page. Giving the item width later does not trigger a reveal. Reel's `arrowVariant="plain"` is a bare chevron with the row hidden beneath it; scrollable Tabs uses it. Set the fade's depth with `--ks-reel-fade-size` on the Reel or an ancestor, never `--ks-scroll-fade-size`, which Reel owns on its viewport. Don't wrap a `scrollable` TabsList in a Reel. To change when the arrows show or how they look, drop `scrollable` and wrap the `TabsList` in your own Reel.
- A number that changes while the user watches (a balance, a live KPI) is a `RollingNumber`, inside `StatValue` in a stat tile; never animate digits by hand.
- The time left until a deadline (an offer, a session expiry) is a `Countdown`, or `useCountdown` for a custom layout; never tick a timer by hand.
- A time in the past shown relative to now (last active, an activity feed) is a `RelativeTime`; never format "ago" strings by hand.
- A list people reorder (pipeline stages, sidebar pages) is a `SortableList` with a `SortableHandle` on each `SortableItem`; never hand-roll drag or arrow-key moves. Pass `getItemLabel` so moves are announced by name.
- The color of a label, tag or status is a `ColorPicker`, usually in a `Popover` opened from the color dot it changes; never a native `<input type="color">`.
- A row of short options for one persistent setting uses `SegmentedControl` with `SegmentedControlItem`. Give the group an accessible name and use `aria-describedby` for a separate description. Use Tabs when each option opens a panel.
- A row of toggles that each turn something on (sources an agent can read, channels to notify) is `Toggle` with `indicator="check"`, or `indicator="checkbox"` for a long or wrapping row; in a `multiple` `ToggleGroup`, set `indicator` once on the group.
- A turn in a conversation is a `Message` holding one or more `Bubble`s, with `align="end"` on the current user's own; never hand-roll a chat bubble. The conversation scrolls in a `MessageScroller` (a `MessageScrollerItem` with a stable `messageId` per turn, `autoScroll` while replies stream); never hand-roll stick-to-bottom or jump-to-latest. Someone writing is a `MessageTyping`.
- The field a person messages an agent from is a `PromptInput`, never a hand-wired `InputGroupTextarea` with its own Enter handler (it misses the IME Enter); a day divider or event in the thread is a `Marker`, a file is an `Attachment`, and suggested prompts above the field are `Suggestions`.
- A select inside a table row is `SelectTrigger variant="ghost"`, so the row reads as data, not a form; everywhere else keep the default trigger.

## Icon Library

Use `lucide-react` for all icons. Do not use `@iconify/react`, `@remixicon/react` in component source, or other icon libraries.

Note: `@remixicon/react` appears in some story files for social/brand icons — this is acceptable for stories only, not component source.

## Git Commit Convention

All commits must follow Conventional Commits:

```
<type>(<scope>): <subject>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`

Example: `feat(ui): add tag-group component`

## Adding a New Component

Run the scaffolding command:

```bash
pnpm add:component MyComponent
```

The scaffold creates the component, story, default demo and MDX page. It updates the package exports, tsup entry, `_registry.ts` and docs navigation. It regenerates `apps/docs/demos/manifest.json` and `apps/docs/demos/loader.tsx`. The new docs page and standalone preview return 404 until `pnpm gen:static-paths` refreshes `apps/docs/lib/static-paths.json`. Then follow the **Storybook-first** workflow:

1. Implement the component in `packages/ui/src/`
2. Write Storybook stories (primary development surface)
3. Create simplified Fumadocs demos (3-6 per component)
4. Run `pnpm gen:demos`, then `pnpm gen:static-paths`. These commands regenerate `apps/docs/demos/manifest.json`, `apps/docs/demos/loader.tsx` and `apps/docs/lib/static-paths.json`. Never hand-edit these files.
5. Write MDX documentation with `<ComponentPreview>` tags
6. LLMs.txt endpoints update automatically (no manual step)

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow, including when to update Fumadocs after component changes.

## Documentation & LLMs.txt

The docs site (Fumadocs) serves both interactive documentation and LLMs.txt endpoints:

- **Demo files** in `apps/docs/demos/` render as live previews on the docs site AND get injected as code blocks in LLMs.txt output
- **MDX files** in `apps/docs/content/docs/components/` use `<ComponentPreview name="X" />` tags to reference demos
- **LLMs.txt routes**: `/llms.txt`, `/llms-full.txt`, `/llms-components.txt`, `/docs/components/{name}.mdx`

### Stories vs demos

`apps/storybook/stories/*.stories.tsx` and `apps/docs/demos/<comp>/<variant>.tsx` are intentionally separate surfaces, not duplicates. Stories are the dev sandbox + interaction test bed (CSF 3 with `play()` tests); demos are the docs render + registry-installable source (flat `"use client"; export default function() { ... }` files consumed by `<ComponentPreview>`, MCP `get_examples`, and `npx shadcn add`). The two surfaces enumerate variants differently — stories typically expose one variant per export (`Secondary`, `Destructive`), while demos consolidate (`variants.tsx`).

The lint at `pnpm lint:stories-demos` flags variant-name drift. Legitimate divergences are tracked in `scripts/stories-demos-allowlist.json` with rationale. The lint is also wired into `pnpm lint:docs` so CI catches new drift.

## Component docs convention

Every `apps/docs/content/docs/components/<name>.mdx` follows the canonical structure documented in `apps/docs/content/docs/components/_template.mdx`. The required section order is:

1. Frontmatter (`title`, `description`)
2. `<ComponentPreview name="<component>-default" />` — first non-heading content
3. `## Installation` — `<CodeBlockTabs items={["CLI", "Manual"]}>` with the shadcn add command and a `<Steps>`/`<Step>` manual flow
4. `## Usage` — import line, then a minimal usage snippet only where the default demo is a bare `return` of one element built from that import (no `## Import` section)
5. `## Composition` — required for compound components (any component exporting more than one named symbol)
6. `## Examples` — variants as `### `-level subheaders, each with a 1-sentence description and a `<ComponentPreview>`
7. `## RTL` — optional, only for components with non-trivial RTL behavior
8. `## API reference` — one Props table per part

Mechanical migration: `node scripts/migrate-component-mdx.mjs`. Validation: `pnpm lint:docs`.

## Docs writing

Every page under `apps/docs/content/docs/` follows `apps/docs/WRITING.md`, which combines [Diátaxis](https://diataxis.fr) with the Vercel writing guidelines:

- **One job per page**, declared as frontmatter `contentType`: `Tutorial` (`/docs/tutorials/`), `How-to` and `Troubleshooting` (`/docs/guides/`), `Conceptual` (`/docs/concepts/`), `Reference` (`/docs/reference/`, components, blocks) or `Landing`. A long recipe on a component page becomes a guide; rationale becomes a concept page; the component page links to both.
- **Voice**: active, `you`, imperative steps, sentence-case headings, no `easy`/`simple`/`quick`/`just`/`very`/`really`, no em dashes or `...`, no rhetorical questions.
- **Templates**: `_tutorial-template.mdx`, `_how-to-template.mdx` and `_concept-template.mdx` in `apps/docs/content/docs/`.
- **Moved pages** are not redirected. Update every link to the old URL in the same change (content, READMEs, skills, MCP source) and run `pnpm gen:static-paths`; `apps/docs/tests/docs-links.test.ts` fails on any link to a page that does not exist.
- **Lint**: `scripts/lint-docs-prose.mjs` (in `pnpm lint:docs`) fails on new violations. Existing ones are in a baseline that can only shrink.

## Block Authoring

Blocks are full-page or feature-level compositions registered as `registry:block` items in `registry.json` (hand-maintained — *not* generated from sources). Each original block has source under `apps/docs/demos/blocks/<name>{.tsx,/}` and an MDX page under `apps/docs/content/docs/blocks/<name>.mdx`; a package flavour such as `npm/users-01` shares its parent's demo and a section of its parent's page.

**Block items in `registry.json` must declare:**

- `name`, `type: "registry:block"`, `title`, `description`
- `dependencies` (npm) and `registryDependencies` (other registry items it pulls)
- Give each `files[]` entry a type. Use `registry:component` for components. For a page, use `registry:page` with a `target` such as `app/<slug>/page.tsx`.
- **`categories: [...]`** — at least one. Mirrors shadcn's taxonomy where it overlaps; current categories in use:
  - `authentication`, `login`, `signup` — sign-in / sign-up flows (mirrors shadcn)
  - `navigation` — user menus, dropdowns, sidebars
  - `data` — tables, CRM-style data management
  - `dashboard` — analytics dashboards, KPI + chart pages (mirrors shadcn)
  - `admin` — admin panels and app shells
  - `settings` — account settings pages
  - `betting` — betting/wager UI (keystone-specific)
  - `ai` — agent and chat UI built on Trace, Code Block, Message, Bubble, HoverCard and PromptInput: reasoning, plans, tasks, tool calls, terminal output, sources, citations, context usage (shadcn's AI Elements, shipped as blocks), and the full chat and agent screens (chat-01, agent-01)
  - When inventing a new category, prefer single-word lowercase that mirrors shadcn naming where possible
- `pnpm registry:sync` warns if any block is missing `categories`
- The installable copy under `registry/default/blocks/<name>/components/` is **generated** by `pnpm sync:blocks` from the demo — never hand-edit it. `pnpm lint:docs` runs `--check` and fails on drift. Single-file blocks (`apps/docs/demos/blocks/<name>.tsx`: sign-in, sign-up, profile-dropdown, betting-panel) are generated too: the demo's default-exported preview shell is dropped, the component it renders is exported by name, and the result is written to the block's one `registry:component` path in `registry.json`. So a single-file demo must end in `export default function …` rendering a component declared in the same file.

**Discoverability via categories**: `keystoneui blocks --category authentication` (CLI) and `search_components({ type: "block", category: "authentication" })` (MCP) both filter by category. Kits (`registry:component` items taken from a block, such as `sidebar` and `filter-pills`) are not blocks: `keystoneui list --type kit` and `list_components({ type: "kit" })` list them, and their `meta.keystoneui` in `registry.json` (`docs`, `partOf`, and for a package flavour `flavourOf` plus an optional documented `minPackageVersion`) is what the MCP server reads to describe them. Categories also participate in fuzzy-match — searching `"authentication"` finds the auth blocks even if the word isn't in their description.

1. Write the demo at `apps/docs/demos/blocks/<name>.tsx` or `apps/docs/demos/blocks/<name>/index.tsx`.
2. Run `pnpm gen:demos`. Both layouts use the key `block-<name>`.
3. Add a `registry:block` item named `<name>` to `registry.json`.
   - List component files as `registry:component`. A single-file block needs exactly one component `path`.
   - For a directory block's generated components, use `registry/default/blocks/<name>/components/` and the original sibling filenames. `index.tsx` is the preview entry.
   - If the block installs a page, declare a `registry:page` file with a source `path` and a `target` such as `app/<slug>/page.tsx`.
4. For each `registry:page` entry, write the page by hand at its `path`, such as `registry/default/blocks/<name>/page.tsx`. The entry's `target` is the install location in the consumer's app. Have the page import and render the installed component.
5. Run `pnpm sync:blocks` to generate the installable components.
6. Write `apps/docs/content/docs/blocks/<name>.mdx` using `apps/docs/content/docs/blocks/_block-template.mdx`. Include the install command in a bash fence, `<BlockPreview name="block-<name>" />` and links to the primitives under `## Components used`.
7. Run `pnpm gen:static-paths`. In `apps/docs/lib/static-paths.json`, the MDX filename supplies `/docs/blocks/<name>` in `docs`. The demo manifest supplies `block-<name>` in `preview`. The docs entry can exist before the preview key. `<BlockPreview>` embeds `/preview/block-<name>` in an iframe.
8. Run `pnpm docs:backlinks` to update `## Related blocks` on the linked component pages.

**Hooks in blocks.** Import hooks from `@keystoneui/react/hooks`, never a local copy. `pnpm sync:blocks` rewrites each hook to `@/hooks/<name>` in the installable copy, and the block lists that hook's registry item (`use-media-query`, `use-reduced-motion`) in `registryDependencies`. `registry-integrity.test.ts` fails on an undeclared hook and on a copy that still imports the package path. Exception until the next package release: admin-01 and dashboard-01 keep their identical `use-reduced-motion.ts`, because admin-01's copy ships in the npm flavours, which are checked against a published version that has no `useReducedMotion`.

Run `pnpm registry:build` to refresh the installable items in `apps/docs/public/r/`.

## Important Constraints

- **No Radix UI** — use `@base-ui/react` for all primitives
- **No barrel files** — each component file is its own entry point
- **No `transition-all`** — always specify exact transition properties. Button uses `transition-[scale,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-fast) ease-(--ease-ks-out)`; use that as a template for other interactive primitives. Tailwind v4's `scale-*` / `translate-*` / `rotate-*` set the standalone `scale` / `translate` / `rotate` properties, so name those (or use `transition-transform`, which expands to all four) — a `transition-[transform,…]` list leaves them snapping. Durations come from the `--duration-*` tokens, never `duration-150`. `apps/docs/tests/no-transition-all.test.ts` bans `transition-all`, and `motion-props.test.ts` fails on `transform` in a transition list and on literal durations.
- **No raw color values** in component base styles — always use semantic tokens (exception: Badge color variants)
- **Explicit `cursor-pointer`** on all interactive elements — Tailwind v4 changed the default
- **Update `_registry.ts`**, `package.json` exports, and `tsup.config.ts` entryPoints when adding new components
- **`mergeClassName`, not `cn`, for a Base UI part's `className`** — `className={mergeClassName("…", className)}`. Base UI lets `className` be a function of state, and `cn()` silently drops a function. `function-classname-guard.test.ts` fails on `cn(…, className)` where `className` can be a function or the target accepts one.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
