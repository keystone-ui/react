---
"@keystoneui/mcp": minor
---

List and search font items with a `font` type filter

`list_components` and `search_components` take `type: "font"`, and the CLI takes `--type font`, to select the registry's `registry:font` items: a body item (`font-inter`) and a heading item (`font-heading-inter`) for each of the theme builder's seven fonts.

```bash
npx @keystoneui/mcp list --type font
```
