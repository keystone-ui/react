---
"@keystoneui/react": minor
---

Popup rows are 32px, and 28px when compact

Menu, select, combobox and command rows drop from 36px to 32px, the `sm` rung of the control ladder, so a menu opened from a `size="sm"` toolbar has rows the height of the buttons beside it without a prop. `size="compact"` on `DropdownMenuContent`, `SelectContent` or `ComboboxContent` now gives 28px rows, for a long list in a dense popup. Breaking: a popup that set `size="compact"` to get 32px rows now gets 28px; remove the prop to keep 32px.
