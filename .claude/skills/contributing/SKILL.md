---
name: contributing
description: Component workflow for keystoneui — triggered when adding, creating, scaffolding, or modifying components, demos, stories, MDX docs, or any AI-agent surface (SKILL.md, AGENTS.md, llms.txt, MCP registry).
globs: skills/**,.claude/skills/**,AGENTS.md,apps/docs/content/docs/(getting-started)/agents/**
alwaysApply: false
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(pnpm*), Bash(node scripts/*)
---
# Component Contributing Workflow

See [CONTRIBUTING.md](/CONTRIBUTING.md) for the full guide.

## Adding a New Component

Always start with the scaffolding command:

```bash
pnpm add:component MyComponent
```

The scaffold creates the component, story, default demo and MDX page. It updates the package exports, tsup entry, `_registry.ts` and docs navigation. It regenerates `apps/docs/demos/manifest.json` and `apps/docs/demos/loader.tsx`. The new docs page and standalone preview return 404 until `pnpm gen:static-paths` refreshes `apps/docs/lib/static-paths.json`. Then follow the Storybook-first workflow:

1. **Implement** the component in `packages/ui/src/{name}.tsx`
2. **Write Storybook stories** in `apps/storybook/stories/{name}.stories.tsx` (primary dev surface)
3. **Create Fumadocs demos** in `apps/docs/demos/{name}/` (3-6 simplified demos from stories)
4. **Register demos.** Run `pnpm gen:demos`, then `pnpm gen:static-paths`. See [Demo Registry Pattern](#demo-registry-pattern).
5. **Write MDX docs** in `apps/docs/content/docs/components/{name}.mdx` using `<ComponentPreview name="{name}-{example}" />`. For compound components (≥2 exported parts that nest), include a `## Composition` ASCII tree after `## Usage` — see [Composition tree](#composition-tree) below.
6. **LLMs.txt** updates automatically (no manual step)
7. **Sync the AI agent surface** — see [Sync the AI Agent Surface](#sync-the-ai-agent-surface) below

## Adding a New Block

Blocks are full-page compositions, hand-registered (no `pnpm add:block` scaffolder yet). Workflow:

1. Write the demo at `apps/docs/demos/blocks/<name>.tsx` or `apps/docs/demos/blocks/<name>/index.tsx`. For a single file, use a top-level function declaration for the component. End the demo with a named `export default function` that renders it. A directory block exports its demo as the default from `index.tsx`.
2. Run `pnpm gen:demos`. Both layouts use the key `block-<name>`.
3. Add a `registry:block` item named `<name>` to `registry.json`.
   - Include `title`, `description` and at least one category in `categories`. `pnpm registry:sync` warns if categories are missing.
   - List package dependencies in `dependencies` and registry items in `registryDependencies`.
   - List component files as `registry:component`. A single-file block needs exactly one component `path`.
   - For a directory block's generated components, use `registry/default/blocks/<name>/components/` and the original sibling filenames. `index.tsx` is the preview entry.
   - If the block installs a page, declare a `registry:page` file with a source `path` and a `target` such as `app/<slug>/page.tsx`.
4. For each `registry:page` entry, write the page by hand at its `path`, such as `registry/default/blocks/<name>/page.tsx`. The entry's `target` is the install location in the consumer's app. Have the page import and render the installed component.
5. Run `pnpm sync:blocks` to generate the installable components. For example, `@keystoneui/react/button` becomes `@/components/ui/button` and `@keystoneui/react/utils` becomes `@/lib/utils`. The script rewrites `from "./sibling"` to `from "@/components/sibling"`, removes aliases from named `lucide-react` imports and formats the generated files. Edit the demo source when the components need changes. `pnpm lint:docs` checks the copies for drift.
6. Write `apps/docs/content/docs/blocks/<name>.mdx` using `apps/docs/content/docs/blocks/_block-template.mdx`. Include the install command in a bash fence, `<BlockPreview name="block-<name>" />` and links to the primitives under `## Components used`.
7. Run `pnpm gen:static-paths`. In `apps/docs/lib/static-paths.json`, the MDX filename supplies `/docs/blocks/<name>` in `docs`. The demo manifest supplies `block-<name>` in `preview`. The docs entry can exist before the preview key. `<BlockPreview>` embeds `/preview/block-<name>` in an iframe.
8. Run `pnpm docs:backlinks` to update `## Related blocks` on the linked component pages.
9. Add the block to the Block Selection table in `skills/keystoneui-react/SKILL.md`.

**Hooks in blocks.** Import hooks from `@keystoneui/react/hooks`, never a local copy. `pnpm sync:blocks` rewrites each hook to `@/hooks/<name>` in the installable copy, and the block lists that hook's registry item (`use-media-query`, `use-reduced-motion`) in `registryDependencies`. `registry-integrity.test.ts` fails on an undeclared hook and on a copy that still imports the package path. Exception until the next package release: admin-01 and dashboard-01 keep their identical `use-reduced-motion.ts`, because admin-01's copy ships in the npm flavours, which are checked against a published version that has no `useReducedMotion`.

Run `pnpm registry:build` to refresh the installable items in `apps/docs/public/r/`.

### Block category taxonomy

Every block must carry at least one category. Current values in use:

| Category | Used by | Mirrors shadcn? |
|---|---|---|
| `authentication` | sign-in + sign-up blocks | ✅ |
| `login` | `signin-0X` (alongside `authentication`) | ✅ |
| `signup` | `signup-0X` (alongside `authentication`) | ✅ |
| `navigation` | `profile-dropdown-01`, `category-nav-01`, `bottom-nav-01` | new |
| `data` | `tickets-01`, `users-01`, `leads-01` | new |
| `dashboard` | `dashboard-01`, `leads-01` | ✅ |
| `admin` | `admin-01`, `users-01`, `settings-01` | new |
| `settings` | `settings-01` | new |
| `betting` | `betting-panel-0X` | new |

When adding a new category, prefer single-word lowercase strings that mirror shadcn naming where any overlap exists (shadcn's own registry, at https://ui.shadcn.com/r/styles/new-york-v4/registry.json, is the reference; its blocks are the `registry:block` items). Document the new category in this table and in `AGENTS.md` → "Block Authoring".

## Updating an Existing Component

### API change (new/renamed prop, new sub-component)

1. Update component source
2. Update Storybook stories
3. Update Fumadocs demos if user-facing
4. Update MDX API reference table
5. **If a sub-component was added/removed/renamed**: update the `## Composition` ASCII tree in the MDX
6. Update `_registry.ts` if dependencies changed
7. Sync the AI agent surface (below) — *if the change affects rules, conventions, or the public API the skill teaches*

### Visual/styling change

1. Update component source only
2. Storybook and Fumadocs demos auto-reflect
3. No agent-surface changes needed unless the styling change introduces a new rule (e.g., new transition, new token)

### Description/copy change

1. Update MDX frontmatter or section text only
2. LLMs.txt auto-reflects on next deploy

## Sync the AI Agent Surface

Three surfaces drift if not maintained explicitly. Run through this checklist after any component add or convention change.

### When adding a brand-new component

| Surface | Action |
|---|---|
| `packages/ui/src/_registry.ts` | Add the component entry (handled by `pnpm add:component`). |
| `packages/ui/package.json` exports | Add `./{name}` subpath **in both `exports` and `publishConfig.exports`** — there are two maps, and a manual add that misses the second ships a broken package. `pnpm add:component` handles both. |
| `packages/ui/tsup.config.ts` entryPoints | Add the source path. |
| `skills/keystoneui-react/SKILL.md` | Bump the exact component count at the **Component List** heading and add the kebab-case name to the list. |
| `skills/keystoneui-react/SKILL.md` Component Selection table | Add the component to the appropriate row (e.g. "Form layout" / "Overlays" / "Feedback"). |
| `apps/docs/content/docs/(getting-started)/agents/how-mcp-works.mdx` | Keep its `50+` component count; see the count policy below. |
| Component counts elsewhere | **Do not bump them.** Every other surface says `50+` on purpose. |

**Count policy.** The component count is hardcoded in ~12 places. Only **two**
state an exact number and both must be updated:

- `skills/keystoneui-react/SKILL.md` — the `## Component List` heading.
- `apps/docs/content/docs/(getting-started)/concepts/rtl.mdx` — a *ratio* ("30 of its 56
  components"), so recompute it rather than incrementing:

  ```bash
  ls packages/ui/src/*.tsx | grep -v '.test.tsx' | wc -l          # components
  grep -rlE '\b(ml-|mr-|pl-|pr-|left-|right-)' packages/ui/src/*.tsx \
    | grep -v test | wc -l                                        # with physical utilities
  ```

Everywhere else — `README.md`, the home page, the gallery, `index.mdx`,
`llms-utils.ts`, `how-mcp-works.mdx`, the intro blog post — says `50+` and should
stay that way. Bumping a dozen numbers per component is how they end up
disagreeing with each other, which is exactly the state this replaced (three
different values across ten files).

| `apps/docs/app/(home)/gallery/page.tsx` | Add a `{name, slug, description}` entry. Hardcoded, so a new component is invisible in the gallery until it is listed. |
| `apps/docs/public/r/` | Run `pnpm registry:build` to rebuild registry artifacts. |

### When changing a convention or adding a new rule

| Trigger | Surface to update |
|---|---|
| New CSS token (e.g. another `--z-*`, `--ease-*`) | `AGENTS.md` "Styling Conventions" bullet AND `skills/keystoneui-react/rules/styling.md` AND `.claude/skills/design-tokens/SKILL.md`. All three. |
| New form pattern (e.g. new Field variant) | `skills/keystoneui-react/rules/forms.md` AND any block demos that should reflect it. |
| New compound component pattern (e.g. new `data-slot` use) | `skills/keystoneui-react/rules/composition.md` AND `.claude/skills/component-architecture/SKILL.md`. |
| New popup behavior (height, animation, z-stack) | `skills/keystoneui-react/rules/composition.md` AND `.claude/skills/popup-patterns/SKILL.md`. |
| New data-table convention (filter toolbar, applied state, sort affordance, pagination footer, mobile fold) | `skills/keystoneui-react/rules/data-tables.md` AND `.claude/skills/data-table-patterns/SKILL.md` AND the Notes section of every block that already does it differently. The shipped rule is the consumer-facing half; the project skill keeps the repo-only material (guard discipline, e2e paths). |
| New install path or CLI flow | `skills/keystoneui-react/cli.md` AND `apps/docs/content/docs/(getting-started)/agents/skills.mdx`. |
| New MCP tool | `packages/keystoneui-mcp/src/{server,tools,fetcher}.ts` AND `skills/keystoneui-react/mcp.md` AND the tool table in `apps/docs/content/docs/(getting-started)/agents/mcp-tools.mdx`. |
| New block | Follow [Adding a New Block](#adding-a-new-block). |
| New block category | `AGENTS.md` "Block Authoring" taxonomy AND the table in [Adding a New Block](#adding-a-new-block) above AND the **Block Selection** table in `skills/keystoneui-react/SKILL.md`. |
| New story or demo variant | Run `pnpm lint:stories-demos`. If the lint flags it as story-only or demo-only and that's intentional (per-variant story vs consolidated `variants.tsx` demo, dev-only fixture, etc.), add the entry to `scripts/stories-demos-allowlist.json` with a one-line rationale in the `_notes` block. Otherwise author the missing counterpart on the other surface. |

### Validation

- `pnpm --filter @keystoneui/mcp build` — confirms MCP changes compile.
- `pnpm --filter @keystoneui/docs build` (or `tsc --noEmit`) — confirms docs MDX/routes are valid.
- `pnpm registry:build` — refreshes `apps/docs/public/r/*.json`.
- `pnpm build:skills` — re-tarballs `skills/keystoneui-react/` and `skills/{others}` for `keystoneui.io/skills/{name}.tar.gz`.

### Why this matters

Drift between component source and the skill / AGENTS.md / MCP registry is the single biggest reliability risk for AI consumers. The `6adc8c2` commit is the canonical example: motion/layering tokens were added to `AGENTS.md` but not to `SKILL.md`, leaving the skill stale until manual reflow. Treat the agent surface as code — synced together, not as an afterthought.

The eval suite in `evals/` at the repo root (one directory per case: `prompt.md` plus `graders/*.md`) exists to catch this kind of drift; run it, or add a case, when you change a rule.

## Demo File Pattern

Every component demo must follow this exact pattern. A block demo follows step 1 of [Adding a New Block](#adding-a-new-block) instead:

```tsx
"use client";

import { MyComponent } from "@keystoneui/react/my-component";

export default function MyComponentDefault() {
  return <MyComponent>Content</MyComponent>;
}
```

## Demo Registry Pattern

The registry is generated from the files under `apps/docs/demos/` by `scripts/gen-demos.mjs`; never edit its output by hand. After adding, renaming or deleting a demo file:

```bash
pnpm gen:demos          # regenerate apps/docs/demos/manifest.json and loader.tsx
pnpm gen:static-paths   # regenerate apps/docs/lib/static-paths.json
```

After you run both generators for `MyComponent`, `apps/docs/lib/static-paths.json` contains `/docs/components/my-component` in `docs` and `my-component-default` in `preview`. `<ComponentPreview>` renders the demo inline. Open `/preview/my-component-default` to view it on its own.

The proxy checks only `/docs`, `/blog` and `/preview`. It returns 404 for an unknown page path or preview key under those prefixes. A docs page and its `.mdx` URL use the same entry. If you add a page later, run `pnpm gen:static-paths` again after writing its MDX.

`apps/docs/demos/my-component/default.tsx` gets the key `my-component-default`. `pnpm lint:docs` checks `manifest.json`, `loader.tsx` and `static-paths.json` for drift.

## MDX Pattern

In `apps/docs/content/docs/components/my-component.mdx`:

```mdx
<ComponentPreview name="my-component-default" />
```

## Composition tree

For compound components (≥2 exported parts that nest), insert a `## Composition` section after `## Usage` with an ASCII tree showing the canonical nesting. Mirrors shadcn/ui's pattern — flows through `llms-full.txt` automatically since it's plain markdown. Skip for single-piece components (Button, Badge, Input, Spinner, etc.).

```mdx
## Composition

\`\`\`text
MyComponent
└── MyComponentItem
    ├── MyComponentTrigger
    └── MyComponentContent
\`\`\`
```

Authoring rules:
- Use box-drawing characters (`├──`, `└──`, `│`) — copy from an existing MDX if unsure.
- Indent two spaces per level.
- Order children top-to-bottom in the order they appear in the canonical default demo.
- Show one branch per repeating part (don't list two `MyComponentItem`s).
- Include conventional non-exported nodes when they appear in the standard demo (e.g. `Icon` under `Alert`).

## Key File Locations

### Component sources
- Component: `packages/ui/src/{name}.tsx`
- Exports: `packages/ui/package.json`
- Build entries: `packages/ui/tsup.config.ts`
- Registry: `packages/ui/src/_registry.ts`
- Stories: `apps/storybook/stories/{name}.stories.tsx`
- Demos: `apps/docs/demos/{name}/`
- Demo registry (generated): `apps/docs/demos/manifest.json`, `apps/docs/demos/loader.tsx`
- MDX docs: `apps/docs/content/docs/components/{name}.mdx`
- Component nav: `apps/docs/content/docs/components/meta.json`

### AI agent surfaces
- Skill (consumers): `skills/keystoneui-react/SKILL.md` + `mcp.md`, `cli.md`, `customization.md`, `rules/*.md`
- Skill evals: `evals/<case>/{prompt.md,graders/}` (repo root, not shipped with the skill)
- AGENTS.md (root): `/AGENTS.md`
- AGENTS.md route: `apps/docs/app/agents-md/route.ts`
- LLMs.txt routes: `apps/docs/app/llms{,-full,-components}.txt/route.ts`
- MCP server: `packages/keystoneui-mcp/src/{server,tools,fetcher,config}.ts`
- MCP docs: `apps/docs/content/docs/(getting-started)/agents/{choose-an-integration,mcp-server,how-mcp-works,mcp-tools,troubleshoot-mcp,skills,llms-txt,agents-md}.mdx`

### Project-internal Claude/Cursor skills
- `.claude/skills/{component-architecture,design-tokens,popup-patterns,data-table-patterns,contributing}/SKILL.md`
- `.cursor/rules/*.mdc` (symlinks to the same canonical files)
