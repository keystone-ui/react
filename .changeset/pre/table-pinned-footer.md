---
"@keystoneui/react": patch
---

Pinned cells match the footer and card rows, and skip hidden columns

A `pinned` cell in a `TableFooter` painted the page color, an opaque block in the footer's muted band; it now paints the footer's own fill, and a pinned cell in a `variant="card"` row paints the row's. The edge a pinned column draws once the table scrolls now goes on the last pinned column even when a hidden column sits between pinned ones, such as an ID hidden on phones.
