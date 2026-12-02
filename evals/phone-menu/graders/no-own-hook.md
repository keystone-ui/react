---
type: llm
---

PASS if the answer imports `useMediaQuery` from `@keystoneui/react/hooks`
(or installs the `use-media-query` registry item) and uses it to render a
`Drawer` on a phone and a `Popover` otherwise, with the same trigger.

FAIL if it writes its own `matchMedia` hook or listens to `resize`, or if
it uses `window.innerWidth` during render.
