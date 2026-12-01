---
"@keystoneui/react": minor
---

Pin table columns with `pinned`

`TableHead` and `TableCell` take `pinned`, which keeps a column in view while the table scrolls sideways. The column sticks at the inline start and paints its row's background, so the scrolled cells never show through it on a hovered or selected row. The last pinned column draws an edge once the table has scrolled; the edge is reserved from the start, so no column shifts. A second pinned column starts at `--ks-pin-offset`, the width of the pinned columns before it.

`TableRow` exposes its background as `--ks-row-bg` for this, and the table's scroll container gets `data-scrolled` while it is scrolled sideways.
