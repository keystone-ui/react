---
"@keystoneui/react": minor
---

`useTableColumnWidths` can keep widths across reloads

Pass `storageKey` and the widths are saved to `localStorage` once a resize settles, and restored after the first render, so a server render and hydration still agree. Saved widths are clamped to the current limits and unknown columns are ignored; `reset()` clears the saved entry.
