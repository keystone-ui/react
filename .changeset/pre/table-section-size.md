---
"@keystoneui/react": minor
---

`TableHeader` and `TableFooter` take their own `size`

Table: `TableHeader` and `TableFooter` take a `size` of their own, so a row-height setting can change the rows while the header and footer keep the 40px rung (`<Table size={rowHeight}>` with `size="default"` on both). Inline padding stays with the `Table`, so labels and totals keep lining up with their cells. Row heights are now inherited custom properties declared by the `Table` and its sections, which also lets a cell's own height class (`className="h-14"`) replace the rung at every size; it used to lose at `sm` and `lg`.
