---
"@keystoneui/react": minor
---

FilterChips are soft by default, and never primary

The selected chip is now a faint foreground fill with full-strength text, and the other chips are an edge and muted text, so a filter row no longer competes with the primary button or tab above it. `appearance="solid"` fills the selected chip instead, with the foreground rather than `--primary`. Breaking: a row that relied on the solid primary pill now renders soft; add `appearance="solid"` to keep a filled pill. The root's `className` and `render` state gains `appearance`, and the row carries `data-appearance`.
