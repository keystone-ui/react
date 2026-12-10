---
"@keystoneui/react": minor
---

A `Slider` thumb stays inside its track at the minimum and maximum

This changes how every existing `Slider` looks at its ends.

Base UI centers the thumb on the end of the control by default, so at 0% and 100% half the thumb hung past the track. `Slider` now defaults to `thumbAlignment="edge"`, which insets the thumb and ends the indicator under its center. Pass `thumbAlignment="center"` to keep the old placement.
