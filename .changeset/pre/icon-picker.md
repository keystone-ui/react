---
"@keystoneui/react": minor
---

New `IconPicker` component

IconPicker: a new component for the icon a page, project or saved view carries, as Notion and Linear pick one. An Emoji tab (the EmojiPicker) and an Icons tab with a filter, Shuffle and a color button on one 32px row, six colors from theme tokens in a small popover, recently used icons, and a grid of 28px lucide icons, edge to edge, that the arrow keys move through. The value is one string, the emoji or `"rocket blue"`, or `null` from Remove; `IconPickerValue` draws it and `parseIconPickerValue` reads it. `onValueChange` also says what changed the value, so a picker in a popover can close on a pick and stay open while a color or Shuffle changes the icon. Pass `icons` for your own set.
