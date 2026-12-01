---
"@keystoneui/react": patch
---

A pressed toggle reads as pressed

Toggle and ToggleGroup fill a pressed item with the foreground at 8% (10% in dark), with full-strength text, the selected filter chip's recipe. In dark mode the outline variant's own resting fill used to outrank the pressed fill, so a pressed outline toggle looked identical to an unpressed one but for its text color. `secondary` keeps its solid fill, and a consumer's `active:` or `dark:active:` classes still win as before.
