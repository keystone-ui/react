---
"@keystoneui/react": minor
---

Badge: quieter neutral text, soft status tones by default, and a new `BadgeDot`

Behavior change for consumers: a status Badge (`success`, `warning`, `info`, `error`) with no `appearance` now draws the soft tint instead of the solid fill. Set `appearance="solid"` to keep a solid Badge, for a count or an alert that has to stand out.

- **Neutral text is quieter.** `secondary`, `outline` and `ghost` painted their text at the full foreground, about 16:1 on the secondary fill, so a label read as loud as a heading. They now paint `text-foreground/70`: a secondary Badge measures 7.26:1 in light mode and 8.18:1 in dark mode on the page, and at least 6.10:1 on a selected table row.
- **Secondary keeps its fill on a selected row.** `--secondary` and `--muted` are the same color, so a secondary Badge in a selected or hovered table row lost its fill. Its fill is now a translucent foreground tint, 6% in light mode and 10% in dark mode, which always stands a step away from the row under it. A theme's own `--secondary` and `--secondary-foreground` therefore no longer reach Badge.
- **Borderless soft tints.** The soft appearance drops its border, since a table's row lines already frame each cell. The fill is 10% of the tone in light mode, down from 15%, and stays at 15% for amber and in dark mode. The text colors are unchanged except dark-mode info, lifted from 72.1% to 74% OKLCH lightness: on the slate and gray registry themes it measured 4.50:1 on a selected row, with no margin. Every tone now measures at least 4.61:1 on every table row, card and popover in all five registry themes and in both modes.
- **`BadgeDot`.** A status dot that works like any icon: put it in as a child, `<Badge variant="success"><BadgeDot />Active</Badge>`. In a soft status tone it paints the tone's 500 step, brighter than the label; in a neutral or solid Badge it takes the label's color. It takes `data-icon`, `inline-start` by default, and a `fill-*` class to recolor it.
- **Regular weight for quiet Badges.** `secondary`, `outline`, `ghost`, `link` and soft tones are `font-normal` (400) at the default 12px, so a label reads quieter than the controls around it. The `default` variant, solid tones and `size="sm"` keep `font-medium` (500): light text on a strong fill, and 10px text, need the weight to stay legible.
- **Hover only where it can be clicked.** Every variant's hover style, including `link`'s underline, now applies only when the Badge renders as a link or a button, which also get `cursor-pointer`. A static label no longer reacts to the pointer. `outline` and `ghost` hover with the same tint as `secondary`, which stays visible on a selected row.

To restore the old look on one Badge: `secondary` takes `className="bg-secondary text-secondary-foreground font-medium"`; `outline` and `ghost` take `className="text-foreground font-medium"`; a soft tone's old border is `className="border-current/30"`.
