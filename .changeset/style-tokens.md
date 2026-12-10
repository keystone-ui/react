---
"@keystoneui/react": patch
---

Style tokens: corners, card spacing and card shadow read CSS variables

Controls, `Card`, `Switch` and `Slider` now read their corners from `--ks-control-radius`, `--ks-card-radius` and `--ks-pill-radius`. `Card` also reads its padding from `--ks-card-spacing-md` and `--ks-card-spacing-sm`, and its shadow from `--ks-card-shadow`. None of these is defined by default, and each fallback is the value the component used before, so nothing changes unless a theme sets them. The theme builder's Soft and Sharp styles set them. `base.css` documents the full list.
