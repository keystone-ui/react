---
"@keystoneui/react": minor
---

### New `HoverCard` and `Trace` components

- `HoverCard` (`@keystoneui/react/hover-card`) previews what a link points to, such as a profile or a page, when the link is hovered or focused by keyboard. It opens after 600ms and closes 300ms after the pointer leaves; set `delay` and `closeDelay` on `HoverCardTrigger` to change that. The card paints the popover surface and sits on the popover layer, above an open Modal or Drawer.
- `Trace` (`@keystoneui/react/trace`) shows the steps an agent takes while it works: tool calls, searches, file edits, subagents and sources. `TraceLine` takes `status="running" | "error" | "pending"`; a running title shimmers (frozen under reduced motion), a failed row turns destructive, and a pending row fades. `TraceCollapsible`, `TraceCollapsibleTrigger` and `TraceCollapsibleContent` make a row expand, and a link or a Modal, Drawer or Popover trigger wrapped around a line makes it a row too.
