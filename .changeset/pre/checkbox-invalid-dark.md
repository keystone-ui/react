---
"@keystoneui/react": patch
---

Checkbox: an invalid, checked checkbox is red in dark mode too

In dark mode a checked `Checkbox` with `aria-invalid` painted the primary fill instead of the destructive one, so the error state disappeared once the box was ticked. A redundant `dark:data-checked:bg-primary` class outranked `aria-invalid:data-checked:bg-destructive`; it is removed, and the checked fill is unchanged everywhere else. Radio was not affected.
