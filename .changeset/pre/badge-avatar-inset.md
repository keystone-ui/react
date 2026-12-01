---
"@keystoneui/react": minor
---

Badge pads for an avatar, so it works as a link to a record

A `Badge` that holds an `Avatar`, or any element with `data-slot="avatar"`, now places it 4px from its start, as `Tag` and `ComboboxChip` do. Render an outline Badge as a link with the record's avatar first to point at a related record, such as the lead a customer was won from. Before, the avatar sat 9px in unless you set the padding yourself.
