---
"@keystoneui/mcp": minor
---

List and search hooks with `type: "hook"`

`list_components` and `search_components` take `type: "hook"`, and the CLI takes `--type hook`, to find the registry's React hooks (`use-media-query`, `use-reduced-motion`). Before, no type selected them, so they appeared only in an unfiltered list.
