---
"@keystoneui/react": minor
---

Hooks install from the registry, and a new `useReducedMotion` hook

`useMediaQuery` and the new `useReducedMotion` are registry items (`use-media-query`, `use-reduced-motion`), so a copied block can depend on them instead of carrying its own media-query hook. `npx shadcn@latest add https://keystoneui.io/r/use-media-query.json` writes the hook to your hooks directory.

`useReducedMotion` reports whether the viewer has asked for reduced motion. Use it for motion that CSS cannot reach, such as the Web Animations API or a chart library that animates from script; `base.css` already stops CSS transitions under that preference. It is exported from `@keystoneui/react/hooks`.
