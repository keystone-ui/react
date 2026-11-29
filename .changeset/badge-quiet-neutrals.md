---
"@keystoneui/react": minor
---

Badge: quieter neutral text, soft status tones by default, and a new `BadgeDot`

Behavior change for consumers: a status Badge (`success`, `warning`, `info`, `error`) with no `appearance` now draws the soft tint instead of the solid fill. Set `appearance="solid"` to keep a solid Badge, for a count or an alert that has to stand out.

- **Neutral text is quieter.** `secondary` and `outline` painted their text at the full foreground, about 16:1 on the secondary fill, so a label read as loud as a heading. They now paint `text-foreground/70`: 7.37:1 in light mode and 7.74:1 in dark mode on the secondary fill, and at least 4.5:1 on every table row.
- **Secondary keeps its fill on a selected row.** `--secondary` and `--muted` are the same color, so a secondary Badge in a selected or hovered table row lost its fill. Its fill is now a translucent `bg-foreground/6`, which is always a step darker than the row under it.
- **Borderless soft tints.** The soft appearance drops its border, since a table's row lines already frame each cell. The fill is 10% of the tone in light mode, down from 15%, and stays at 15% for amber and in dark mode. The text colors are unchanged, and every tone stays at 4.5:1 or better on every table row.
- **`BadgeDot`.** A status dot that works like any icon: put it in as a child, `<Badge variant="success"><BadgeDot />Active</Badge>`. It fills with the label's color and takes `data-icon`, `inline-start` by default.
- **Regular weight at the default size.** Badge text is `font-normal` (400) at the default 12px, so a label reads quieter than the controls around it. `size="sm"` keeps `font-medium` (500), because 10px text needs the weight to stay legible.
- **Ghost hover only where it can be clicked.** A `ghost` Badge highlights on hover only when it renders as a link or a button, and no longer changes its text color. A static ghost label no longer looks clickable.

To restore the old neutral look on one Badge, pass `className="bg-secondary text-secondary-foreground"`. To restore the old weight, pass `className="font-medium"`.
