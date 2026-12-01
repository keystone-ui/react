---
"@keystoneui/react": patch
---

Pickers keep a popover's rounded corners

`IconPicker` and `EmojiPicker` take their container's corner radius. Inside a `Popover`, their square background used to paint over the popover's rounded corners and its ring. To round a picker on its own, pass a radius in `className` (for example `rounded-lg`).
