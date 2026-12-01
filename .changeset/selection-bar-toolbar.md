---
"@keystoneui/react": minor
---

SelectionBar: the bar is now a Base UI Toolbar (one tab stop, arrow keys move between actions) named by its `SelectionBarLabel`. It keeps showing its last contents while it slides out, so a label written from the live count no longer flashes "0 selected", and it ignores clicks during the exit. New `onClear` makes Escape clear the selection and lets `SelectionBarClose` work without an `onClick`. New `position="sticky"` centres the bar on its content column beside a sidebar. Focus returns to where it came from when an action closes the bar, and a persistent live region announces the count. The surface now paints `bg-foreground text-background`, so custom themes reach it, and it sits on `--z-sticky` (30, below drawers) instead of a literal `z-40`. `SelectionBarButton` gains `shortcut`, `confirmLabel`, `doneLabel` and `disabledReason`; disabled buttons stay focusable and set `aria-disabled` instead of `disabled`.
