---
"@keystoneui/react": minor
---

`CommandList` works from the keyboard without a search box

CommandList: a Command without a CommandInput is now usable from the keyboard. The list joins the tab order, so Tab reaches it, the arrow keys move through the items and Enter picks one; screen readers follow the highlighted item through the list's `aria-activedescendant`. Name the list with its `label` prop. With a CommandInput, nothing changes: focus stays in the input.
