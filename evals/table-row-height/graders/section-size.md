---
type: llm
---

PASS if the row-height setting drives `Table`'s `size` prop (`sm`,
`default`, `lg`) and both `TableHeader` and `TableFooter` take
`size="default"`, so the header and totals keep 40px while only the rows
change.

FAIL if the rows' height is set with height classes on rows or cells
(`h-8`, `h-12`, `py-*`) instead of `size`, or if the header and footer
change height with the setting.
