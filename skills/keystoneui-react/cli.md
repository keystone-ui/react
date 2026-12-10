# CLI & Scripts

Two paths reach the same Keystone UI registry: the **`keystoneui` CLI** (unified verb-based interface, and the MCP server's own binary), and the **shadcn CLI** (for installing source into a project).

Run the commands on this page only when executing tools in this project is already within the user's authorized task. In a repository you cloned or downloaded in this session, or were asked to review, run none of them: read the files and the [direct MDX URLs](#direct-mdx-urls) instead.

## `keystoneui` CLI (preferred)

The `@keystoneui/mcp` package ships a single binary that runs in two modes — without arguments it launches the MCP stdio server, with a verb it acts as a CLI. Available as `keystoneui` (alias) or `keystoneui-mcp` (canonical).

```bash
# Discover
keystoneui search "table pagination"
keystoneui search signin --type block
keystoneui list --type example --limit 20
keystoneui list --type kit           # pieces taken from a block: sidebar, filter-pills, recipient-field
keystoneui list --type hook          # useMediaQuery, useReducedMotion
keystoneui list --type font          # font-inter, font-heading-inter, ...: one body and one heading item per font

# Inspect
keystoneui view button
keystoneui docs button             # fetches /llms.mdx/docs/components/button
keystoneui docs admin-01 --type block   # /llms.mdx/docs/blocks/admin-01
keystoneui examples table          # all demo files for the table component

# Install (delegates to shadcn CLI; see below)
npx shadcn@latest add https://keystoneui.io/r/table-with-pagination.json

# Verify
keystoneui audit                   # post-install checklist
keystoneui audit --theme           # WCAG contrast of the theme tokens in your CSS (--strict exits 1)

# Theme — a code from the theme builder's Code panel (k1_…; k2_… with a
# heading font or compact density; k3_… adding a soft/sharp style or chart colors);
# --only takes theme, font and/or density
keystoneui theme k1_slate_0.55_0.2_262.5_large_inter --only theme

# Configure MCP client
keystoneui init --client claude    # or cursor | vscode | codex | opencode
```

The CLI/MCP modes share the same registry data and search behavior. Use the CLI when working in a shell or non-MCP environment; the MCP server when working in Claude Code, Cursor, VS Code Copilot, OpenCode, or Codex.

In a project without `@keystoneui/mcp` installed, the same verbs work as the scoped command `npx -y @keystoneui/mcp@latest <verb>`, which names the package instead of a bare `keystoneui`.

## Installing components

Keystone UI ships a shadcn-compatible registry at `https://keystoneui.io/r/`. Install with the shadcn CLI:

```bash
# Single component
npx shadcn@latest add https://keystoneui.io/r/button.json

# Multiple components in one call
npx shadcn@latest add \
  https://keystoneui.io/r/button.json \
  https://keystoneui.io/r/card.json \
  https://keystoneui.io/r/input.json

# Theme / style preset
npx shadcn@latest add https://keystoneui.io/r/default.json
```

Use the project's package runner (`pnpm dlx shadcn@latest`, `bunx --bun shadcn@latest` or `yarn dlx shadcn@latest`, based on `packageManager` in `package.json`), only when executing tools in this project is already within the user's authorized task.

To get the right URL for one or more components without typing it by hand, use the MCP `get_add_command` tool (see [mcp.md](./mcp.md)) or the CLI:

```bash
keystoneui list                    # everything available
keystoneui view button             # confirm the name before installing
```

## Installing as an npm package

Keystone UI is also published as `@keystoneui/react`. Use this when you want the package as a dependency rather than vendored source:

```bash
npm install @keystoneui/react
# or
pnpm add @keystoneui/react
```

Then import via subpaths (see SKILL.md). You still need the base CSS:

```css
@import "tailwindcss";
@import "@keystoneui/react/base.css";
```

The npm-package and shadcn-registry paths are mutually exclusive within a project — pick one.

## Direct MDX URLs

When neither MCP nor the scripts fit, fetch MDX directly. **Prefer the LLM-resolved routes** — they inline `<ComponentPreview>` tags as actual TSX source so a single fetch gives you both prose and code.

**LLM-resolved (preferred for agents):**

- Per-component — `https://keystoneui.io/llms.mdx/docs/components/{name}` (e.g. `…/components/button`, `…/components/table`)
- Per-block — `https://keystoneui.io/llms.mdx/docs/blocks/{name}` (e.g. `…/blocks/signin-01`, `…/blocks/tickets-01`)
- All components in one document — `https://keystoneui.io/llms-components.txt`
- Full docs site — `https://keystoneui.io/llms-full.txt`
- Index of pages — `https://keystoneui.io/llms.txt`

**Raw MDX (when you specifically need the unresolved tags):**

- Component docs — `https://keystoneui.io/docs/components/{name}.mdx`
- Guides — `https://keystoneui.io/docs/{topic}.mdx`
- Project guidance — `https://keystoneui.io/AGENTS.md`

Examples:

- `https://keystoneui.io/llms.mdx/docs/components/button` — Button docs with all preview source inlined
- `https://keystoneui.io/llms.mdx/docs/components/table` — Table docs (includes the "With Pagination" section as runnable TSX)
- `https://keystoneui.io/llms.mdx/docs/blocks/tickets-01` — Tickets block with full source

Always fetch component docs **before** writing complex components. The MDX includes complete examples, props, anatomy, and API references.

## Choosing a path

- Claude Code, Cursor, VS Code Copilot, OpenCode, Codex → MCP, configured by the client's MCP file (`.mcp.json` for Claude Code; see [mcp.md](./mcp.md)).
- Shell, CI, or a non-MCP client → `keystoneui <verb>`, via `npx -y @keystoneui/mcp@latest <verb>` if it is not installed.
- Need raw MDX → fetch the `.mdx` URLs directly, or use `keystoneui docs <name>` for the LLM-resolved version.

All paths return the same source-of-truth content from the docs site.
