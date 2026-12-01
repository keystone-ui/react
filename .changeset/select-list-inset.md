---
"@keystoneui/react": patch
---

Select options sit inside the popup

`SelectContent` now pads its list on every side (`p-1`), as `DropdownMenuContent` and `ComboboxList` already did. A highlighted option no longer runs edge to edge in the popup, and an option's text now sits 12px in, lined up with the trigger's text.
