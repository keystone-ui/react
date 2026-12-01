---
"@keystoneui/react": minor
---

Add `Timeline` for activity feeds, record histories and audit logs

`@keystoneui/react/timeline` is an ordered list of events with a line joining each event's marker to the next:

- **`Timeline`** renders an `ol`; `size="sm"` gives 32px rows instead of 40px, on the control ladder.
- **`TimelineGroup`** puts a run of events under a heading ("September") and labels its list with it. The line stops at a group's last event, so it never crosses a heading.
- **`TimelineItem`** lays out a **`TimelineMarker`** (an avatar, an icon, or empty for a dot), the **`TimelineContent`** sentence with the verb in a muted **`TimelineAction`**, and a **`TimelineTime`** that renders a `time` element at 12px. Pass `render={<RelativeTime date={…} />}` to let RelativeTime write and update the time while the row keeps its column.

The marker and the line are decorative and hidden from assistive tech, so name who or what in the sentence.
