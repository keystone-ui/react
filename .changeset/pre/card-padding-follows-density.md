---
"@keystoneui/react": minor
---

Card padding follows the density, and a `density/cozy` registry item

A `Card` now takes its padding from the default control height, `--ks-control-md`: 16px less for `size="md"` and 24px less for `size="sm"`, never under 12px. On the default ladder that is exactly the old 24px and 16px, so nothing changes unless a density is set. With `density/compact` (32px controls), cards tighten to 16px and 12px. Before, compact controls sat in cards with default padding. `--ks-card-spacing-md` and `--ks-card-spacing-sm` still override it.

`density/cozy` puts the default control at 36px, shadcn's button height (xs 24 · sm 32 · default 36 · lg 44). Its cards get 20px and 12px.

```bash
npx shadcn@latest add https://keystoneui.io/r/density/cozy.json
```
