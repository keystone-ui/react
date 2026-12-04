---
"@keystoneui/react": patch
---

Surfaces, overlays and values hold up under worst-case data

Long unbreakable text (an email, a file name, a URL), 200% text, RTL, huge counts and a 320px phone no longer push text out of its box or under its controls.

- Card, Item, Alert, Empty and DescriptionList text wraps inside its surface. `ItemContent` keeps a minimum width, so `ItemActions` wrap below the text instead of squeezing it. `ItemTitle` no longer carries a `line-clamp-1` that never applied; add `truncate` or `line-clamp-1` with `className` for one line. `AlertAction` takes its own row when the alert is narrower than 16rem. DescriptionList puts details at the end of the row in RTL.
- `ModalTitle` leaves room for the corner close button, which sits at the inline end in RTL. AlertDialog keeps a margin from the viewport and scrolls when it is taller than the screen. Modal, AlertDialog and Drawer titles and descriptions wrap.
- Toast aligns its icon and close button with the first line, wraps its title, and moves its actions to a row of their own when it is narrower than 22rem.
- `StatValue` wraps its `StatDelta` under a long figure instead of past the tile's edge, and a delta with a unit stays on one line.
- A labelled `Countdown` wraps between units when it is wider than its container.
- `AvatarGroupCount` grows into a pill for a count wider than its circle.
- `ProgressLabel` wraps beside a `ProgressValue` that stays on one line, with enough line height that wrapped lines don't overlap.
- `CircularProgressLabel` wraps inside the ring instead of painting over it. A `CircularProgress` whose `min` equals `max` reads full at that value instead of drawing a broken ring.
- `AccordionTrigger` wraps a long title, keeps its chevron on the first line and aligns the title to the start in RTL.
- Timeline moves the time under the event when the timeline is narrower than 16rem, and its content wraps. Timeline is now `w-full`, so in a flex row or another parent that sizes it from its content it takes the full width; set a width with `className` to size it otherwise.
- The default `BreadcrumbSeparator` chevron points the reading direction in RTL.
- `CarouselDots` wrap onto a second row instead of squeezing every dot when there are many slides.
