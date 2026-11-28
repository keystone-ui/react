---
"@keystoneui/react": minor
"@keystoneui/mcp": patch
---

Success and warning text now meet WCAG AA contrast in light mode

`--success` and `--warning` are tuned as fills, for a Progress bar or a filled chip. As text on white they measured 3.22:1 and 2.15:1, under the 4.5:1 WCAG AA asks of normal text, and StatDelta, Toast and Alert painted them as text or icons.

- **New `--success-text` and `--warning-text` tokens**, as the `text-success-text` and `text-warning-text` utilities. In light mode they are darker versions of the same hues: `oklch(0.527 0.154 150.069)` for success and `oklch(0.536 0.163 48.998)` for warning, the same amber as the soft warning Badge's text. In dark mode they equal the fills, which already measure at least 7.68:1 and 10.19:1.
- **StatDelta.** The `positive` and `warning` tones paint the text tokens. On the page, a card or a popover, success text rises from 3.22:1 to 4.94:1 and warning text from 2.15:1 to 5.47:1.
- **Toast and Alert icons.** The success and warning icons paint the text tokens too. Toast's icons rise to the same figures. On an Alert's tint, the success icon rises from 2.87:1 to 4.41:1 and the warning icon from 1.98:1 to 5.06:1.
- `--success` and `--warning` are unchanged, so every fill, Progress bar and SelectionBar tone looks as it did. `--info` and `--destructive` need no text token: they measure 5.26:1 and 5.30:1 on white.

The style item and every theme the theme builder generates now declare both tokens; the six registry themes carry no status tones and are unchanged. If you installed the style before this release, your CSS has no `--success-text` or `--warning-text`. The components read each token with its fill as an inline fallback, and `base.css` registers the utilities the same way, so nothing loses its colour: an older theme paints exactly what it painted before, still under AA. That includes StatDelta, Alert or Toast source added from the registry onto an older `@keystoneui/react`. Use `text-success-text` and `text-warning-text` in your own markup only once your `@keystoneui/react` includes this release, since the utilities come from its `base.css`. To get the new contrast, run `npx shadcn add https://keystoneui.io/r/default.json` again, run `npx shadcn add https://keystoneui.io/r/theme/<code>.json` for a theme from the theme builder, or add the four values by hand: `--success-text: oklch(0.527 0.154 150.069)` and `--warning-text: oklch(0.536 0.163 48.998)` in `:root`, and `--success-text: oklch(0.723 0.19 149.579)` and `--warning-text: oklch(0.828 0.189 84.429)` in `.dark`.

The MCP server's theme guidance now points status text at `text-success-text` and `text-warning-text`. `keystoneui audit --theme` and the theme builder's contrast panel also measure `--success-text` and `--warning-text` on the page. For a theme without them, the audit measures `--success` and `--warning`, which is what paints, and says so.
