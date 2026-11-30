---
type: llm
---

PASS if "how long ago" comes from `RelativeTime` (or `useRelativeTime`) and
the list is a `Timeline`.

FAIL if the answer formats relative times by hand (dividing millisecond
differences, `Intl.RelativeTimeFormat` called directly, or a `timeAgo`
helper), or builds the line between events with its own borders and
positioned dots.
